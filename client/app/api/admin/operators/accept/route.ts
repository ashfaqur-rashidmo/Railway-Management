import { ObjectId } from "mongodb";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { updateUserRole } from "@/lib/admin-users";
import { getUserRole } from "@/lib/roles";
import {
  claimInvitation,
  getInvitationByToken,
  isInvitationUsable,
  releaseInvitation,
  type OperatorInvitation,
} from "@/lib/operator-invitations";

const acceptSchema = z.object({
  token: z.string().trim().min(1),
  name: z.string().trim().min(2, "Name is required").max(120),
  password: z.string().min(8, "Password must be at least 8 characters.").max(128),
});

function errorResponse(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

function usableOrError(invitation: OperatorInvitation | null) {
  if (!invitation) {
    return errorResponse(404, "NOT_FOUND", "This invitation link is invalid.");
  }
  if (!isInvitationUsable(invitation)) {
    return errorResponse(410, "GONE", "This invitation has expired or already been used.");
  }
  return null;
}

/** GET ?token=... -> public details for the acceptance form. */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const invitation = await getInvitationByToken(token);
  const error = usableOrError(invitation);
  if (error) return error;
  return Response.json({
    name: invitation!.name,
    email: invitation!.email,
    expiresAt: invitation!.expiresAt.toISOString(),
  });
}

/**
 * POST { token, name, password } -> creates the OPERATOR account through
 * Better Auth, then sets the role server-side. The invitation is claimed
 * atomically first (single-use); on failure it is released for a retry.
 * Existing accounts are never re-roled silently.
 */
export async function POST(request: Request) {
  const parsed = acceptSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return errorResponse(400, "VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid input.");
  }
  const { token, name, password } = parsed.data;

  const invitation = await claimInvitation(token);
  if (!invitation) {
    const existing = await getInvitationByToken(token);
    return usableOrError(existing) ?? errorResponse(410, "GONE", "This invitation has already been used.");
  }

  try {
    const existing = await db.collection("user").findOne({ email: invitation.email });
    if (existing) {
      const existingRole = getUserRole(existing.role);
      await releaseInvitation(token);
      return errorResponse(
        409,
        "ACCOUNT_EXISTS",
        existingRole === "admin"
          ? "This email already belongs to an admin account."
          : existingRole === "operator"
            ? "An operator account already exists for this email — log in instead."
            : "This email already has a passenger account. Ask an admin to update the role in Users & roles if appropriate.",
      );
    }

    const result = await auth.api.signUpEmail({
      body: { name, email: invitation.email, password },
      asResponse: false,
    });
    const userId = result.user?.id;
    if (!userId) throw new Error("Account creation did not return a user.");

    await updateUserRole(userId, "operator");
    // Accepting via an emailed link proves ownership of the address.
    // Better Auth stores `_id` as an ObjectId; try both forms.
    const filters = ObjectId.isValid(userId)
      ? [{ _id: new ObjectId(userId) }, { _id: userId }]
      : [{ _id: userId }];
    for (const filter of filters) {
      const res = await db
        .collection("user")
        .updateOne(filter as never, { $set: { emailVerified: true } })
        .catch(() => null);
      if (res?.matchedCount) break;
    }

    return Response.json({ ok: true, email: invitation.email });
  } catch (err) {
    await releaseInvitation(token).catch(() => undefined);
    console.error("Operator invitation acceptance failed:", err);
    const message =
      (err as { message?: string })?.message ??
      "Could not create your operator account. Please try again.";
    return errorResponse(400, "SIGNUP_FAILED", message);
  }
}
