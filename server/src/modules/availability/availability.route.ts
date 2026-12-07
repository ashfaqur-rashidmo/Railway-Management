import express, { type Request, type Response } from 'express';
import { ObjectId } from 'mongodb';
import { db } from '../../db.ts';

const router = express.Router();

type RawTrainClass = {
  code?: string;
  name?: string;
  fare?: number;
  capacity?: number;
  booked?: number;
};

type RawTrain = {
  _id?: ObjectId;
  code?: string;
  name?: string;
  active?: boolean;
  classes?: RawTrainClass[];
};

const ACTIVE_BOOKING_STATUSES = ['CONFIRMED', 'AWAITING_PAYMENT'];

function toId(value: string): ObjectId | null {
  return ObjectId.isValid(value) ? new ObjectId(value) : null;
}

function getClassStatus(availableSeats: number): 'Available' | 'Limited' | 'Sold out' {
  if (availableSeats <= 0) return 'Sold out';
  if (availableSeats <= 5) return 'Limited';
  return 'Available';
}

function buildClassAvailability(train: RawTrain, extraBooked: number) {
  const classes = (train.classes ?? []).map((trainClass) => {
    const capacity = Number(trainClass.capacity ?? 0);
    const booked = Number(trainClass.booked ?? 0);
    // Booking records are counted per train; spread them across classes only
    // when a class breakdown is unavailable.
    const availableSeats = Math.max(0, capacity - booked - extraBooked);
    return {
      code: String(trainClass.code ?? ''),
      name: String(trainClass.name ?? trainClass.code ?? ''),
      fare: Number(trainClass.fare ?? 0),
      totalSeats: capacity,
      bookedSeats: booked,
      availableSeats,
      status: getClassStatus(availableSeats),
    };
  });

  const totalSeats = classes.reduce((sum, trainClass) => sum + trainClass.totalSeats, 0);
  const bookedSeats = classes.reduce((sum, trainClass) => sum + trainClass.bookedSeats, 0);
  const availableSeats = classes.reduce((sum, trainClass) => sum + trainClass.availableSeats, 0);

  return { classes, totalSeats, bookedSeats, availableSeats };
}

// GET /availability - list trains with available seat counts
router.get('/', async (req: Request, res: Response) => {
  try {
    const { trainId, origin, destination, date } = req.query;

    const filter: Record<string, unknown> = { active: true };

    if (trainId) {
      const id = toId(String(trainId));
      if (!id) {
        return res.status(400).json({ error: { code: 'INVALID_ID', message: 'Invalid train id.' } });
      }
      filter._id = id;
    }

    const trains = await db
      .collection<RawTrain>('trains')
      .find(filter)
      .sort({ code: 1 })
      .toArray();

    const results = await Promise.all(
      trains.map(async (train) => {
        const extraBooked = await db.collection('bookings').countDocuments({
          trainId: train._id,
          status: { $in: ACTIVE_BOOKING_STATUSES },
          ...(typeof date === 'string' ? { $or: [{ date }, { date: { $exists: false } }] } : {}),
        });

        const { classes, totalSeats, bookedSeats, availableSeats } = buildClassAvailability(
          train,
          extraBooked,
        );

        return {
          id: train._id,
          code: train.code,
          name: train.name,
          active: train.active,
          totalSeats,
          availableSeats,
          bookedSeats,
          classes,
          origin: origin ?? 'All stations',
          destination: destination ?? 'All stations',
          date: date ?? 'Today',
        };
      }),
    );

    res.json({ count: results.length, availability: results });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Could not load availability.' } });
  }
});

// GET /availability/:trainId - detailed availability for one train
router.get('/:trainId', async (req: Request, res: Response) => {
  const id = toId(String(req.params.trainId));
  if (!id) {
    return res.status(400).json({ error: { code: 'INVALID_ID', message: 'Invalid train id.' } });
  }

  try {
    const train = await db.collection<RawTrain>('trains').findOne({ _id: id });
    if (!train) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Train not found.' } });
    }

    const extraBooked = await db.collection('bookings').countDocuments({
      trainId: id,
      status: { $in: ACTIVE_BOOKING_STATUSES },
    });

    const { classes, totalSeats, bookedSeats, availableSeats } = buildClassAvailability(
      train,
      extraBooked,
    );

    res.json({
      id: train._id,
      code: train.code,
      name: train.name,
      totalSeats,
      availableSeats,
      bookedSeats,
      occupancyPercentage: totalSeats > 0 ? Math.round((bookedSeats / totalSeats) * 100) : 0,
      classes,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Could not load train availability.' } });
  }
});

export const availabiltyRouter = router;
