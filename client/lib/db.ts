import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI as string;
const dbName = "railway-express-tickets";

declare global {
  var __mongoClient: MongoClient | undefined;
}

/**
 * Shared Mongo client.
 * Cached on `globalThis` so Next.js dev hot-reloads do not open a new
 * connection pool on every reload. Server-only: never import from a
 * client component.
 */
export const mongoClient: MongoClient =
  globalThis.__mongoClient ?? new MongoClient(uri);

if (!globalThis.__mongoClient) {
  globalThis.__mongoClient = mongoClient;
}

export const db = mongoClient.db(dbName);
