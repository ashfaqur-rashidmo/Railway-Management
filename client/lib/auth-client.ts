import { createAuthClient } from "better-auth/react";

// The Better Auth route in this Next.js app is mounted at `/api/auth`.
// `NEXT_PUBLIC_BETTER_AUTH_URL` is optional; omit it to use the same origin.
export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_BETTER_AUTH_URL,
  basePath: "/api/auth",
});

export const { signIn, signUp, useSession } = authClient;
