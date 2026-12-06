import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const MONGODB_URI = process.env.MONGODB_URI as string;
if (!MONGODB_URI) {
  throw new Error('MONGODB_URI is not defined in .env');
}

const client = new MongoClient(MONGODB_URI);

const stations = [
  { code: 'DHK', name: 'Dhaka (Kamalapur)', active: true },
  { code: 'CTC', name: 'Chattogram', active: true },
  { code: 'SYL', name: 'Sylhet', active: true },
  { code: 'RAJ', name: 'Rajshahi', active: true },
  { code: 'KHL', name: 'Khulna', active: true },
  { code: 'BGR', name: 'Bogura', active: true },
  { code: 'CML', name: 'Comilla', active: true },
  { code: 'BND', name: 'Bandarban', active: false },
];

const trains = [
  { code: 'SON', name: 'Subarna Express', active: true },
  { code: 'PAR', name: 'Parabat Express', active: true },
  { code: 'UTT', name: 'Uttara Express', active: true },
  { code: 'EKB', name: 'Ekota Express', active: true },
  { code: 'RJD', name: 'Rajdhani Express', active: true },
  { code: 'MAL', name: 'Malda Express', active: true },
  { code: 'TUR', name: 'Turag Express', active: true },
  { code: 'SIL', name: 'Silk City Express', active: true },
];

async function seed() {
  try {
    await client.connect();
    console.log('Connected to MongoDB');

    const db = client.db('railway-express-tickets');

    // Clear existing data
    await db.collection('stations').deleteMany({});
    await db.collection('trains').deleteMany({});

    // Insert stations
    const stationResult = await db.collection('stations').insertMany(
      stations.map((s) => ({ ...s, createdAt: new Date(), updatedAt: new Date() }))
    );
    console.log(`Seeded ${stationResult.insertedCount} stations`);

    // Insert trains
    const trainResult = await db.collection('trains').insertMany(
      trains.map((t) => ({ ...t, createdAt: new Date(), updatedAt: new Date() }))
    );
    console.log(`Seeded ${trainResult.insertedCount} trains`);

    // Verify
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
