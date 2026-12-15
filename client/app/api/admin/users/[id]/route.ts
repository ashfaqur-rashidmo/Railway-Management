import { z } from "zod";
import { getUserRole } from "@/lib/roles";
import { getSession } from "@/lib/auth-guards";
import { updateUserRole } from "@/lib/admin-users";

const updateRoleSchema = z.object({
  role: z.enum(["passenger", "operator", "admin"]),
});

function errorResponse(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

// Admin only. (The Users & roles screen itself uses Better Auth's
// built-in admin.setRole endpoint; this route stays as a guarded
// fallback with identical semantics.)
export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/admin/users/[id]">
) {
  const session = await getSession();

  if (!session) {
    return errorResponse(401, "UNAUTHENTICATED", "You must be signed in.");
  }
  if (getUserRole((session.user as { role?: unknown }).role) !== "admin") {
    return errorResponse(403, "FORBIDDEN", "Only admins can change roles.");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse(400, "VALIDATION_ERROR", "Request body must be valid JSON.");
  }

  const parsed = updateRoleSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(
      400,
      "VALIDATION_ERROR",
      "Role must be one of: passenger, operator, admin."
    );
  }

  const { id } = await ctx.params;

  try {
    const user = await updateUserRole(id, parsed.data.role);

    if (!user) {
      return errorResponse(404, "USER_NOT_FOUND", "User not found.");
    }

    return Response.json({ user });
  } catch (error) {
    console.error("Failed to update user role:", error);
    return errorResponse(500, "INTERNAL_ERROR", "Could not update this user.");
  }
}
