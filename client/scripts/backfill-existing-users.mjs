/**
 * One-time backfill for accounts created BEFORE email verification and
 * the Admin plugin existed:
 *   - emailVerified: false/missing -> true (these accounts were created
 *     when verification was not enforced; locking them out would break
 *     the existing operator/admin/passenger accounts in use)
 *   - role missing/invalid -> "passenger" (the public default)
 *
 * New registrations are unaffected: Better Auth sends the verification
 * email on sign-up and blocks sign-in until the address is verified.
 * Idempotent — safe to re-run.
 *
 * Usage (from client/):  npm run auth:backfill-users
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { MongoClient } from "mongodb";

const clientDir = join(dirname(fileURLToPath(import.meta.url)), "..");

const envPath = join(clientDir, ".env");
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = value;
  }
}

const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) {
  console.error("backfill-existing-users: MONGODB_URI is not set (client/.env or shell env).");
  process.exit(1);
}

const ROLES = ["passenger", "operator", "admin"];
const mongoClient = new MongoClient(mongoUri);
const db = mongoClient.db("railway-express-tickets");

try {
  const users = db.collection("user");

  const verified = await users.updateMany(
    { emailVerified: { $ne: true } },
    { $set: { emailVerified: true } },
  );
  const roles = await users.updateMany(
    { role: { $nin: ROLES } },
    { $set: { role: "passenger" } },
  );

  const total = await users.countDocuments();
  console.log(
    `Backfill complete over ${total} user(s): ` +
      `${verified.modifiedCount} marked emailVerified, ` +
      `${roles.modifiedCount} given the default passenger role.`,
  );
} finally {
  await mongoClient.close().catch(() => undefined);
}
