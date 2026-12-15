/**
 * One-time initial-admin creation (authorized setup process only).
 *
 * There is deliberately NO public admin registration: this script is the
 * only way to create the first ADMIN. It refuses to run when an admin
 * already exists or when the email already has an account, so it can
 * never be used to take over or overwrite an existing user.
 *
 * Usage (from client/):
 *   INITIAL_ADMIN_EMAIL=you@example.com \
 *   INITIAL_ADMIN_NAME="Your Name" \
 *   INITIAL_ADMIN_PASSWORD="a-strong-password" \
 *   npm run auth:create-admin
 *
 * Requires MONGODB_URI + BETTER_AUTH_SECRET in client/.env (or the shell).
 * Uses Better Auth itself (signUpEmail + Admin plugin) — no custom
 * password handling.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { MongoClient, ObjectId } from "mongodb";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { admin } from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";
import {
  defaultRoles,
  defaultStatements,
} from "better-auth/plugins/admin/access";

const clientDir = join(dirname(fileURLToPath(import.meta.url)), "..");

// Minimal .env loader (only fills values that are not already set).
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

const email = (process.env.INITIAL_ADMIN_EMAIL ?? "").trim().toLowerCase();
const name = (process.env.INITIAL_ADMIN_NAME ?? "").trim();
const password = process.env.INITIAL_ADMIN_PASSWORD ?? "";
const mongoUri = process.env.MONGODB_URI;

function fail(message) {
  console.error(`create-initial-admin: ${message}`);
  process.exit(1);
}

if (!mongoUri) fail("MONGODB_URI is not set (client/.env or shell env).");
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  fail("INITIAL_ADMIN_EMAIL must be a valid email address.");
}
if (name.length < 2) fail("INITIAL_ADMIN_NAME is required (min 2 characters).");
if (password.length < 8) {
  fail("INITIAL_ADMIN_PASSWORD must be at least 8 characters.");
}

const mongoClient = new MongoClient(mongoUri);
const db = mongoClient.db("railway-express-tickets");

try {
  const existingAdmin = await db
    .collection("user")
    .findOne({ role: "admin" }, { projection: { _id: 1, email: 1 } });
  if (existingAdmin) {
    fail(
      `An admin account already exists (${existingAdmin.email}). ` +
        "Initial-admin creation is one-time and has already been done; " +
        "use Users & roles in the admin dashboard to manage admins.",
    );
  }

  const existingUser = await db
    .collection("user")
    .findOne({ email }, { projection: { _id: 1, role: 1 } });
  if (existingUser) {
    fail(
      `An account already exists for ${email} (role: ${existingUser.role ?? "passenger"}). ` +
        "Refusing to overwrite it. Use a different email, or promote the " +
        "existing account from the database if you own it.",
    );
  }

  // Same Better Auth shape as lib/auth.ts for roles, minus email
  // verification (the operator of this script is the authorized setup
  // process and proves ownership by running it).
  const auth = betterAuth({
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
    emailAndPassword: { enabled: true },
    database: mongodbAdapter(db, { client: mongoClient }),
    plugins: [
      admin({
        ac: createAccessControl(defaultStatements),
        roles: {
          passenger: defaultRoles.user,
          operator: defaultRoles.user,
          admin: defaultRoles.admin,
        },
        defaultRole: "passenger",
        adminRoles: ["admin"],
      }),
    ],
  });

  const result = await auth.api.signUpEmail({
    body: { name, email, password },
    asResponse: false,
  });
  const userId = result.user?.id;
  if (!userId) fail("Better Auth sign-up did not return a user.");

  const filters = ObjectId.isValid(userId)
    ? [{ _id: new ObjectId(userId) }, { _id: userId }]
    : [{ _id: userId }];
  let updated = false;
  for (const filter of filters) {
    const res = await db.collection("user").updateOne(filter, {
      $set: { role: "admin", emailVerified: true, updatedAt: new Date() },
    });
    if (res.matchedCount > 0) {
      updated = true;
      break;
    }
  }
  if (!updated) fail(`Created user ${userId} but could not promote it to admin.`);

  console.log(`Initial admin created: ${email} (role: admin, emailVerified: true)`);
  console.log("Sign in at /signin — this script will refuse to run again.");
} finally {
  await mongoClient.close().catch(() => undefined);
}
