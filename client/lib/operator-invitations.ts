import { createHash, randomBytes } from "crypto";
import { db } from "@/lib/db";

/**
 * Operator invitations (custom, minimal).
 *
 * Better Auth's Organization plugin invitations are scoped to
 * organization membership, which this platform doesn't model — operators
 * are platform-level roles. So invitations live in their own collection
 * as single-use, expiring, hashed tokens; Better Auth still owns users,
 * passwords and sessions (acceptance creates the account through
 * `auth.api.signUpEmail`, then the role is set server-side).
 */

export type OperatorInvitation = {
  _id?: unknown;
  name: string;
  email: string;
  tokenHash: string;
  expiresAt: Date;
  createdBy: string;
  usedAt: Date | null;
  createdAt: Date;
};

export type PendingInvitation = {
  id: string;
  name: string;
  email: string;
  expiresAt: string;
  createdAt: string;
};

const COLLECTION = "operatorInvitations";
const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Creates (replacing any pending one for the email) and returns the raw token once. */
export async function createInvitation(input: {
  name: string;
  email: string;
  createdBy: string;
}): Promise<{ token: string; expiresAt: Date }> {
  const email = input.email.trim().toLowerCase();
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + INVITATION_TTL_MS);

  await db.collection<OperatorInvitation>(COLLECTION).deleteMany({
    email,
    usedAt: null,
  });
  await db.collection<OperatorInvitation>(COLLECTION).insertOne({
    name: input.name.trim(),
    email,
    tokenHash: hashToken(token),
    expiresAt,
    createdBy: input.createdBy,
    usedAt: null,
    createdAt: new Date(),
  });

  return { token, expiresAt };
}

export async function getInvitationByToken(
  token: string,
): Promise<OperatorInvitation | null> {
  if (!token) return null;
  return db
    .collection<OperatorInvitation>(COLLECTION)
    .findOne({ tokenHash: hashToken(token) });
}

export function isInvitationUsable(invitation: OperatorInvitation | null): boolean {
  return Boolean(
    invitation && !invitation.usedAt && invitation.expiresAt > new Date(),
  );
}

/** Atomically claims the invitation (single-use), or returns null. */
export async function claimInvitation(
  token: string,
): Promise<OperatorInvitation | null> {
  return db.collection<OperatorInvitation>(COLLECTION).findOneAndUpdate(
    {
      tokenHash: hashToken(token),
      usedAt: null,
      expiresAt: { $gt: new Date() },
    },
    { $set: { usedAt: new Date() } },
    { returnDocument: "after" },
  );
}

/** Releases a claimed invitation (used when acceptance fails afterwards). */
export async function releaseInvitation(token: string): Promise<void> {
  await db
    .collection<OperatorInvitation>(COLLECTION)
    .updateOne({ tokenHash: hashToken(token) }, { $set: { usedAt: null } });
}

export async function deleteInvitationByToken(token: string): Promise<void> {
  await db
    .collection<OperatorInvitation>(COLLECTION)
    .deleteOne({ tokenHash: hashToken(token) });
}

export async function listPendingInvitations(): Promise<PendingInvitation[]> {
  const docs = await db
    .collection<OperatorInvitation>(COLLECTION)
    .find({ usedAt: null, expiresAt: { $gt: new Date() } })
    .sort({ createdAt: -1 })
    .limit(50)
    .toArray();

  return docs.map((doc) => ({
    id: String(doc._id),
    name: doc.name,
    email: doc.email,
    expiresAt: doc.expiresAt.toISOString(),
    createdAt: doc.createdAt.toISOString(),
  }));
}
