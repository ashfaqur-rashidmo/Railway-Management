import { getSession } from "@/lib/auth-guards";
import { listUsers } from "@/lib/admin-users";

function errorResponse(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

// TODO: Restrict to admins only (see docs/api-design.md §2.4) before
// production. For now any signed-in user may list users so the
// Users & roles screen can be built and tested; unauthenticated
// requests are still rejected.
export async function GET() {
  const session = await getSession();

  if (!session) {
    return errorResponse(401, "UNAUTHENTICATED", "You must be signed in.");
  }

  try {
    const users = await listUsers();
    return Response.json({ users });
  } catch (error) {
    console.error("Failed to list users:", error);
    return errorResponse(500, "INTERNAL_ERROR", "Could not load users.");
  }
}
