import { createAuthClient } from "better-auth/react";
import { adminClient } from "better-auth/client/plugins";
import { ac, authRoles } from "@/lib/auth-roles";

// The Better Auth route in this Next.js app is mounted at `/api/auth`.
// `NEXT_PUBLIC_BETTER_AUTH_URL` is optional; omit it to use the same origin.
// Roles mirror the server Admin plugin (lib/auth-roles.ts) so setRole
// accepts "passenger" | "operator" | "admin" on both sides.
export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_BETTER_AUTH_URL,
  basePath: "/api/auth",
  plugins: [adminClient({ ac, roles: authRoles })],
});

export const { signIn, signUp, useSession } = authClient;
