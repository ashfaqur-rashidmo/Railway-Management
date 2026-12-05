import { ObjectId } from "mongodb";
import { db } from "@/lib/db";
import { getUserRole } from "@/lib/auth-guards";
import type { UserRole } from "@/lib/roles";

/**
 * Server-only helpers for the admin "Users & roles" screen.
 * Users live in the Better Auth `user` collection; the `role` field is
 * the lowercase USER_ROLES value from `lib/roles.ts`
 * ("passenger" | "operator" | "admin").
 */

export type ManagedUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: UserRole;
  createdAt: string | null;
  updatedAt: string | null;
};

function toIsoString(value: unknown): string | null {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string" && value.length > 0) return value;
  return null;
}

function toManagedUser(doc: Record<string, unknown>): ManagedUser {
  return {
    id: String(doc._id ?? ""),
    name: typeof doc.name === "string" ? doc.name : "",
    email: typeof doc.email === "string" ? doc.email : "",
    image: typeof doc.image === "string" && doc.image.length > 0 ? doc.image : null,
    role: getUserRole(doc.role),
    createdAt: toIsoString(doc.createdAt),
    updatedAt: toIsoString(doc.updatedAt),
  };
}

export async function listUsers(): Promise<ManagedUser[]> {
  const docs = await db
    .collection("user")
    .find({})
    .sort({ createdAt: -1 })
    .toArray();

  return docs.map((doc) => toManagedUser(doc as Record<string, unknown>));
}

export async function updateUserRole(
  userId: string,
  role: UserRole
): Promise<ManagedUser | null> {
  const users = db.collection("user");
  const update = {
    $set: { role, updatedAt: new Date() },
  };
  const options = { returnDocument: "after" as const };

  // Better Auth stores `_id` as an ObjectId; fall back to the raw string
  // id so rows created any other way can still be updated.
  const filters: Record<string, unknown>[] = ObjectId.isValid(userId)
    ? [{ _id: new ObjectId(userId) }, { _id: userId }]
    : [{ _id: userId }];

  for (const filter of filters) {
    const updated = await users.findOneAndUpdate(filter, update, options);
    if (updated) {
      return toManagedUser(updated as Record<string, unknown>);
    }
  }

  return null;
}
