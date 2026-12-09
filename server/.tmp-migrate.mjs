import { MongoClient } from 'mongodb';
import fs from 'node:fs';

function uriFromFile(path) {
  const line = fs.readFileSync(path, 'utf8').split(/\r?\n/).find((l) => l.startsWith('MONGODB_URI='));
  return line.slice('MONGODB_URI='.length).trim();
}

const localUri = uriFromFile(new URL('./.env', import.meta.url));
const atlasUri = uriFromFile(new URL('../client/.env', import.meta.url));
const PNR = 'CXMGQB';

const local = new MongoClient(localUri);
const atlas = new MongoClient(atlasUri);
await local.connect();
await atlas.connect();

const localDb = local.db('railway-express-tickets');
const atlasDb = atlas.db('railway-express-tickets');

const booking = await localDb.collection('bookings').findOne({ pnr: PNR });
const payments = await localDb.collection('payments').find({ pnr: PNR }).toArray();
console.log('local booking found:', Boolean(booking), '| payments:', payments.length);

if (booking) {
  await atlasDb.collection('bookings').replaceOne({ _id: booking._id }, booking, { upsert: true });
  for (const payment of payments) {
    await atlasDb.collection('payments').replaceOne({ _id: payment._id }, payment, { upsert: true });
  }
  console.log('migrated booking +', payments.length, 'payment(s) to Atlas');
}

console.log('atlas bookings:', await atlasDb.collection('bookings').countDocuments());
console.log('atlas payments:', await atlasDb.collection('payments').countDocuments());
const check = await atlasDb.collection('bookings').findOne({ pnr: PNR });
console.log('atlas PNR check:', check ? `${check.status} ${check.totalAmount}` : 'NOT FOUND');

await local.close();
await atlas.close();
