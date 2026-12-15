import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { admin } from "better-auth/plugins";
import { mongoClient, db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { ac, authRoles } from "@/lib/auth-roles";

const client = mongoClient;

export const auth = betterAuth({
  emailAndPassword: {
    enabled: true,
    // Users must verify their email before they can sign in.
    requireEmailVerification: true,
  },
  emailVerification: {
    // Sent automatically after sign-up (and re-sent on unverified sign-in
    // attempts, which Better Auth also handles when requireEmailVerification
    // is on). Production failures surface as errors — never faked.
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      try {
        await sendEmail({
          to: user.email,
          subject: "Verify your RailBondhu email",
          text: `Welcome to RailBondhu, ${user.name || "traveller"}!\n\nPlease verify your email address to activate your account:\n${url}\n\nIf you did not create this account, you can ignore this email.`,
        });
      } catch (err) {
        if (process.env.NODE_ENV === "production") throw err;
        console.info(
          `[dev] Verification email for ${user.email} (Resend not configured): ${url}`,
        );
      }
    },
  },
  database: mongodbAdapter(db, {
    client,
  }),
  plugins: [
    // Built-in role management: public sign-ups always get the default
    // PASSENGER role; only admins can change roles (setRole endpoint
    // enforces this server-side). Our guard helpers use the same
    // `role` field ("passenger" | "operator" | "admin").
    admin({
      ac,
      roles: authRoles,
      defaultRole: "passenger",
      adminRoles: ["admin"],
    }),
  ],
});
