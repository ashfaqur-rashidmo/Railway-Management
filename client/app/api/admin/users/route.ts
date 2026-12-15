import { getUserRole } from "@/lib/roles";
import { getSession } from "@/lib/auth-guards";
import { listUsers } from "@/lib/admin-users";

function errorResponse(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

// Admin only — the user list contains names/emails of every account.
export async function GET() {
  const session = await getSession();

  if (!session) {
    return errorResponse(401, "UNAUTHENTICATED", "You must be signed in.");
  }
  if (getUserRole((session.user as { role?: unknown }).role) !== "admin") {
    return errorResponse(403, "FORBIDDEN", "Only admins can list users.");
  }

  try {
    const users = await listUsers();
    return Response.json({ users });
  } catch (error) {
    console.error("Failed to list users:", error);
    return errorResponse(500, "INTERNAL_ERROR", "Could not load users.");
  }
}
