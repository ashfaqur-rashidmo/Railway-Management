import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';
import path from 'path';
import { stations, trains } from './data/reference-data.ts';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const MONGODB_URI = process.env.MONGODB_URI as string;
if (!MONGODB_URI) {
  throw new Error('MONGODB_URI is not defined in .env');
}

const client = new MongoClient(MONGODB_URI);

async function seed() {
  try {
    await client.connect();
    console.log('Connected to MongoDB');

    const db = client.db('railway-express-tickets');

    // Clear existing reference data. Bookings are left untouched so seeded
    // availability can be layered on top of real booking records.
    await db.collection('stations').deleteMany({});
    await db.collection('trains').deleteMany({});

    const now = new Date();

    const stationResult = await db.collection('stations').insertMany(
      stations.map((station) => ({ ...station, createdAt: now, updatedAt: now })),
    );
    console.log(`Seeded ${stationResult.insertedCount} stations`);

    const trainResult = await db.collection('trains').insertMany(
      trains.map((train) => ({
        ...train,
        amenities: train.amenities ?? [],
        createdAt: now,
        updatedAt: now,
      })),
    );
    console.log(`Seeded ${trainResult.insertedCount} trains`);

    const stationCount = await db.collection('stations').countDocuments();
    const trainCount = await db.collection('trains').countDocuments();
    console.log(`Verification: ${stationCount} stations, ${trainCount} trains in database`);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  } finally {
    await client.close();
  }
}

seed();
