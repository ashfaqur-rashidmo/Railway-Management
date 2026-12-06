import express, { type Request, type Response } from 'express';
import { ObjectId } from 'mongodb';
import { db } from '../../db.ts';

const router = express.Router();

// Helper: validate ObjectId
function toId(value: string): ObjectId | null {
  return ObjectId.isValid(value) ? new ObjectId(value) : null;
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

    const trains = await db.collection('trains').find(filter).sort({ code: 1 }).toArray();

    // Attach availability info per train
    const results = await Promise.all(
      trains.map(async (train) => {
        // Count confirmed bookings for this train today (mock: seats taken)
        const bookedSeats = await db.collection('bookings')?.countDocuments?.({
          trainId: train._id,
          status: { $in: ['CONFIRMED', 'AWAITING_PAYMENT'] },
        }) || 0;

        const totalSeats = 100; // default capacity per train
        const availableSeats = Math.max(0, totalSeats - bookedSeats);

        return {
          id: train._id,
          code: train.code,
          name: train.name,
          active: train.active,
          totalSeats,
          availableSeats,
          bookedSeats,
          origin: origin ?? 'All stations',
          destination: destination ?? 'All stations',
          date: date ?? 'Today',
        };
      })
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
    const train = await db.collection('trains').findOne({ _id: id });
    if (!train) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Train not found.' } });
    }

    const bookedSeats = await db.collection('bookings')?.countDocuments?.({
      trainId: id,
      status: { $in: ['CONFIRMED', 'AWAITING_PAYMENT'] },
    }) || 0;

    const totalSeats = 100;
    const availableSeats = Math.max(0, totalSeats - bookedSeats);

    res.json({
      id: train._id,
      code: train.code,
      name: train.name,
      totalSeats,
      availableSeats,
      bookedSeats,
      occupancyPercentage: Math.round((bookedSeats / totalSeats) * 100),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Could not load train availability.' } });
  }
});

export const availabiltyRouter = router;
