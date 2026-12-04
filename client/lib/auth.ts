import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { DEFAULT_USER_ROLE } from "@/lib/roles";

const client = new MongoClient(process.env.MONGODB_URI as string);
const db = client.db("railway-express-tickets");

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
