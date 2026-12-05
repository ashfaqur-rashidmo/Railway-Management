import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { mongoClient, db } from "@/lib/db";
import { DEFAULT_USER_ROLE } from "@/lib/roles";

const client = mongoClient;

export const auth = betterAuth({
  emailAndPassword: {
    enabled: true,
  },
  database: mongodbAdapter(db, {
    client,
  }),
  user: {
    additionalFields: {
      role: {
        type: ["passenger", "admin", "operator"],
        required: true,
        defaultValue: DEFAULT_USER_ROLE,
        input: false,
        returned: true,
      },
    },
  },
});
