import express, { type Request, type Response } from 'express';
import { ObjectId } from 'mongodb';
import { db } from '../../db.ts';

const router = express.Router();

// Helper: validate ObjectId
function toId(value: string): ObjectId | null {
  return ObjectId.isValid(value) ? new ObjectId(value) : null;
}

// GET /search - Search trains by origin, destination, and date
router.get('/', async (req: Request, res: Response) => {
  try {
    const { origin, destination, date, class: trainClass } = req.query;

    // Build filter for active trains
    const filter: Record<string, unknown> = { active: true };

    const trains = await db.collection('trains').find(filter).sort({ code: 1 }).toArray();

    // For each train, get availability and build journey results
    const results = await Promise.all(
      trains.map(async (train) => {
        const trainId = train._id;

        // Get availability for this train
        const av = await db.collection('bookings')?.countDocuments?.({
          trainId,
          status: { $in: ['CONFIRMED', 'AWAITING_PAYMENT'] },
        }) || 0;

        const totalSeats = 100;
        const availableSeats = Math.max(0, totalSeats - av);

        // Generate departure times based on train code hash for variety
        const departureTimes = [
          '06:15', '06:40', '07:00', '08:30', '10:15',
          '12:00', '14:45', '16:30', '18:20', '20:45', '22:30',
        ];
        const departureTime = departureTimes[Math.abs(train.code.charCodeAt(0)) % departureTimes.length];

        // Calculate duration (3-8 hours)
        const durationHours = 3 + (Math.abs(train.code.charCodeAt(1) || 0) % 5);
        const durationMins = (Math.abs(train.code.charCodeAt(2) || 0) % 6) * 10;
        const duration = `${durationHours}h ${durationMins}m`;

        // Fare based on train type
        const baseFare = 450 + (Math.abs(train.code.charCodeAt(3) || 0) % 600);

        return {
          id: trainId?.toString() || '',
          trainNumber: train.code,
          trainName: train.name,
          origin: origin || 'Dhaka (Kamalapur)',
          destination: destination || 'Chattogram',
          date: date || new Date().toISOString().split('T')[0],
          departureTime,
          arrivalTime: calculateArrivalTime(departureTime, durationHours, durationMins),
          duration,
          availableSeats,
          totalSeats,
          fare: baseFare,
          status: availableSeats === 0 ? 'Sold out' : availableSeats <= 5 ? 'Limited' : 'Available',
          class: trainClass || 'Any class',
        };
      })
    );

    // Filter by origin/destination if provided (mock filter since we don't have route data)
    const filteredResults = origin || destination
      ? results.filter(
          (r) =>
            (!origin || r.origin.toLowerCase().includes(String(origin).toLowerCase())) &&
            (!destination || r.destination.toLowerCase().includes(String(destination).toLowerCase()))
        )
      : results;

    res.json({
      count: filteredResults.length,
      search: { origin, destination, date, class: trainClass },
      results: filteredResults,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Search failed.' } });
  }
});

function calculateArrivalTime(departure: string, hours: number, minutes: number): string {
  const [depH, depM] = departure.split(':').map(Number);
  const totalMinutes = depH * 60 + depM + hours * 60 + minutes;
  const arrH = Math.floor(totalMinutes / 60) % 24;
  const arrM = totalMinutes % 60;
  return `${arrH.toString().padStart(2, '0')}:${arrM.toString().padStart(2, '0')}`;
}

export const searchRouter = router;
