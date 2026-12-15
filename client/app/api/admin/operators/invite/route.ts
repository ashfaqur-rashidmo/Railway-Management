import { z } from "zod";
import { getSession } from "@/lib/auth-guards";
import { getUserRole } from "@/lib/roles";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import {
  createInvitation,
  deleteInvitationByToken,
} from "@/lib/operator-invitations";

const inviteSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  email: z.string().trim().email("A valid email is required"),
});

function errorResponse(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

/**
 * POST /api/admin/operators/invite — admins invite an operator by email.
 * Existing accounts are never silently re-roled: an existing ADMIN is
 * refused outright, a PASSENGER must be updated manually by an admin,
 * and an existing OPERATOR doesn't need a new invitation.
 */
export async function POST(request: Request) {
  const session = await getSession();
  const role = getUserRole((session?.user as { role?: unknown } | undefined)?.role);
  if (!session) return errorResponse(401, "UNAUTHENTICATED", "You must be signed in.");
  if (role !== "admin") return errorResponse(403, "FORBIDDEN", "Only admins can invite operators.");

  const parsed = inviteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return errorResponse(400, "VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid input.");
  }

  const { name } = parsed.data;
  const email = parsed.data.email.trim().toLowerCase();

  const existing = await db.collection("user").findOne({ email });
  if (existing) {
    const existingRole = getUserRole(existing.role);
    if (existingRole === "admin") {
      return errorResponse(409, "ALREADY_ADMIN", "This email already belongs to an admin account.");
    }
    if (existingRole === "operator") {
      return errorResponse(409, "ALREADY_OPERATOR", "This email already has an operator account — they can just log in.");
    }
    return errorResponse(
      409,
      "ALREADY_PASSENGER",
      "This email already has a passenger account. Roles are never changed by invitation — update it manually in Users & roles if appropriate.",
    );
  }

  const { token, expiresAt } = await createInvitation({
    name,
    email,
    createdBy: session.user.id,
  });

  const baseUrl = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
  const acceptUrl = `${baseUrl}/invite/operator?token=${token}`;
  try {
    await sendEmail({
      to: email,
      subject: "You're invited to operate on RailBondhu",
      text: `Hi ${name},\n\nAn admin invited you to create an OPERATOR account on RailBondhu.\n\nAccept the invitation and set your password here:\n${acceptUrl}\n\nThis link is single-use and expires on ${expiresAt.toISOString()}.\n\nIf you didn't expect this, you can ignore this email.`,
    });
  } catch (err) {
    await deleteInvitationByToken(token);
    console.error("Operator invitation email failed:", err);
    return errorResponse(
      502,
      "EMAIL_FAILED",
      "The invitation could not be sent (email delivery failed). Please check the email service configuration and try again.",
    );
  }

  return Response.json({ ok: true, email, expiresAt: expiresAt.toISOString() });
}
