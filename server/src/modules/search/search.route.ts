import express, { type Request, type Response } from 'express';
import { db } from '../../db.ts';

const router = express.Router();

type RawStop = {
  station?: string;
  arrival?: string;
  departure?: string;
  dayOffset?: number;
};

type RawTrainClass = {
  code?: string;
  name?: string;
  fare?: number;
  capacity?: number;
  booked?: number;
};

type RawTrain = {
  _id?: unknown;
  code?: string;
  name?: string;
  active?: boolean;
  route?: RawStop[];
  classes?: RawTrainClass[];
  amenities?: string[];
};

type RawStation = {
  code?: string;
  name?: string;
  active?: boolean;
};

type RawBooking = {
  trainId?: unknown;
  classCode?: string;
  date?: string;
  status?: string;
};

const ACTIVE_BOOKING_STATUSES = ['CONFIRMED', 'AWAITING_PAYMENT'];
const DAY_MINUTES = 24 * 60;

function normalize(value: unknown): string {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function parseTime(value: string | undefined): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(value ?? ''));
  if (!match) return 0;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours * 60 + minutes;
}

function formatTime(totalMinutes: number): string {
  const minutesInDay = ((totalMinutes % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
  const hours = Math.floor(minutesInDay / 60);
  const minutes = minutesInDay % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

function stopAbsoluteMinutes(stop: RawStop): number {
  const time = stop.departure || stop.arrival || '00:00';
  return (stop.dayOffset ?? 0) * DAY_MINUTES + parseTime(time);
}

function stopArrivalMinutes(stop: RawStop): number {
  const time = stop.arrival || stop.departure || '00:00';
  return (stop.dayOffset ?? 0) * DAY_MINUTES + parseTime(time);
}

function stopDepartureMinutes(stop: RawStop): number {
  const time = stop.departure || stop.arrival || '00:00';
  return (stop.dayOffset ?? 0) * DAY_MINUTES + parseTime(time);
}

function formatDuration(totalMinutes: number): string {
  const safeMinutes = Math.max(0, totalMinutes);
  const hours = Math.floor(safeMinutes / 60);
  const minutes = safeMinutes % 60;
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
}

function roundFare(value: number): number {
  return Math.max(50, Math.round(value / 5) * 5);
}

function resolveStation(query: unknown, list: RawStation[]): RawStation | null {
  if (query === undefined || query === null) return null;
  const normalizedQuery = normalize(query);
  if (!normalizedQuery) return null;

  const exact = list.find(
    (station) =>
      normalize(station.code) === normalizedQuery || normalize(station.name) === normalizedQuery,
  );
  if (exact) return exact;

  const partial = list
    .filter((station) => {
      const name = normalize(station.name);
      return name.includes(normalizedQuery) || normalizedQuery.includes(name);
    })
    .sort((a, b) => String(a.name).length - String(b.name).length);

  return partial[0] ?? null;
}

function classMatches(trainClass: RawTrainClass, filter: string): boolean {
  const normalizedFilter = normalize(filter);
  return (
    normalize(trainClass.code) === normalizedFilter ||
    normalize(trainClass.name) === normalizedFilter
  );
}

function getClassStatus(availableSeats: number): 'Available' | 'Limited' | 'Sold out' {
  if (availableSeats <= 0) return 'Sold out';
  if (availableSeats <= 5) return 'Limited';
  return 'Available';
}

function getTrainStatus(availableSeats: number): 'Available' | 'Limited' | 'Sold out' {
  if (availableSeats <= 0) return 'Sold out';
  if (availableSeats <= 10) return 'Limited';
  return 'Available';
}

function isValidDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

// GET /search?origin=DHK&destination=CXB&date=2026-12-18&class=SNIGDHA
router.get('/', async (req: Request, res: Response) => {
  try {
    const originQuery = req.query.origin;
    const destinationQuery = req.query.destination;
    const date = isValidDate(req.query.date)
      ? String(req.query.date)
      : new Date().toISOString().split('T')[0];
    const classFilter = typeof req.query.class === 'string' ? req.query.class.trim() : '';

    const [stations, trainDocs] = await Promise.all([
      db.collection<RawStation>('stations').find({ active: true }).toArray(),
      db.collection<RawTrain>('trains').find({ active: true }).sort({ code: 1 }).toArray(),
    ]);

    const originStation = resolveStation(originQuery, stations);
    const destinationStation = resolveStation(destinationQuery, stations);

    if (originQuery && !originStation) {
      return res.json({
        total: 0,
        count: 0,
        message: 'We could not find that departure station.',
        search: { origin: originQuery, destination: destinationQuery, date, class: classFilter },
        results: [],
      });
    }

    if (destinationQuery && !destinationStation) {
      return res.json({
        total: 0,
        count: 0,
        message: 'We could not find that arrival station.',
        search: { origin: originQuery, destination: destinationQuery, date, class: classFilter },
        results: [],
      });
    }

    const stationNames = new Map<string, string>();
    for (const station of stations) {
      if (station.code) stationNames.set(station.code, station.name ?? station.code);
    }

    const trainIds = trainDocs.map((train) => train._id);
    const bookings = trainIds.length
      ? await db
          .collection<RawBooking>('bookings')
          .find({
            trainId: { $in: trainIds },
            status: { $in: ACTIVE_BOOKING_STATUSES },
          })
          .toArray()
      : [];

    // Extra seats already claimed by real bookings, grouped by train + class.
    const extraBooked = new Map<string, number>();
    for (const booking of bookings) {
      if (booking.date && booking.date !== date) continue;
      const key = `${String(booking.trainId)}|${String(booking.classCode ?? '')}`;
      extraBooked.set(key, (extraBooked.get(key) ?? 0) + 1);
    }

    const results = trainDocs
      .map((train) => {
        const route = train.route ?? [];
        if (route.length < 2) return null;

        const originIndex = originStation
          ? route.findIndex((stop) => stop.station === originStation.code)
          : 0;
        const destinationIndex = destinationStation
          ? route.findIndex((stop) => stop.station === destinationStation.code)
          : route.length - 1;

        if (originIndex === -1 || destinationIndex === -1 || destinationIndex <= originIndex) {
          return null;
        }

        const originStop = route[originIndex];
        const destinationStop = route[destinationIndex];
        const firstStop = route[0];
        const lastStop = route[route.length - 1];

        const departureMinutes = stopDepartureMinutes(originStop);
        const arrivalMinutes = stopArrivalMinutes(destinationStop);
        const durationMinutes = Math.max(0, arrivalMinutes - departureMinutes);
        const fullRouteMinutes = Math.max(1, stopArrivalMinutes(lastStop) - stopDepartureMinutes(firstStop));
        const fareRatio = Math.min(1, durationMinutes / fullRouteMinutes);

        const originName =
          stationNames.get(originStop.station ?? '') ??
          originStop.station ??
          (originStation?.name ?? 'Origin');
        const destinationName =
          stationNames.get(destinationStop.station ?? '') ??
          destinationStop.station ??
          (destinationStation?.name ?? 'Destination');

        const classes = (train.classes ?? []).map((trainClass) => {
          const capacity = Number(trainClass.capacity ?? 0);
          const baselineBooked = Number(trainClass.booked ?? 0);
          const bookedFromRecords =
            extraBooked.get(`${String(train._id)}|${String(trainClass.code ?? '')}`) ?? 0;
          const availableSeats = Math.max(0, capacity - baselineBooked - bookedFromRecords);
          const fare = roundFare(Number(trainClass.fare ?? 0) * fareRatio);

          return {
            code: String(trainClass.code ?? ''),
            name: String(trainClass.name ?? trainClass.code ?? ''),
            fare,
            capacity,
            availableSeats,
            status: getClassStatus(availableSeats),
          };
        });

        if (classFilter && classFilter.toLowerCase() !== 'any class') {
          const matching = classes.filter((trainClass) => classMatches(trainClass, classFilter));
          if (matching.length === 0 || matching.every((trainClass) => trainClass.availableSeats <= 0)) {
            return null;
          }
        }

        const totalSeats = classes.reduce((sum, trainClass) => sum + trainClass.capacity, 0);
        const availableSeats = classes.reduce((sum, trainClass) => sum + trainClass.availableSeats, 0);
        const bookableClasses = classes.filter((trainClass) => trainClass.availableSeats > 0);
        const minFare = bookableClasses.length
          ? Math.min(...bookableClasses.map((trainClass) => trainClass.fare))
          : Math.min(...classes.map((trainClass) => trainClass.fare));

        return {
          id: String(train._id ?? ''),
          trainNumber: String(train.code ?? ''),
          trainName: String(train.name ?? train.code ?? ''),
          origin: originName,
          destination: destinationName,
          originCode: originStop.station ?? '',
          destinationCode: destinationStop.station ?? '',
          date,
          departureTime: formatTime(departureMinutes),
          arrivalTime: formatTime(arrivalMinutes),
          arrivalDayOffset: Math.max(0, (destinationStop.dayOffset ?? 0) - (originStop.dayOffset ?? 0)),
          duration: formatDuration(durationMinutes),
          durationMinutes,
          totalSeats,
          availableSeats,
          minFare,
          status: getTrainStatus(availableSeats),
          classes,
          amenities: train.amenities ?? [],
        };
      })
      .filter((train): train is NonNullable<typeof train> => train !== null)
      .sort(
        (a, b) =>
          parseTime(a.departureTime) - parseTime(b.departureTime) ||
          a.trainName.localeCompare(b.trainName),
      );

    res.json({
      total: results.length,
      count: results.length,
      search: {
        origin: originStation?.name ?? originQuery ?? null,
        destination: destinationStation?.name ?? destinationQuery ?? null,
        originCode: originStation?.code ?? null,
        destinationCode: destinationStation?.code ?? null,
        date,
        class: classFilter || 'Any class',
      },
      results,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Search failed.' } });
  }
});

export const searchRouter = router;
