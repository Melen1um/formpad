import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "./db";
import { account, rateLimit, session, user, verification } from "./db/schema";

function trustedOrigins(): string[] {
  const origins = [process.env.BETTER_AUTH_URL];
  if (process.env.VERCEL_URL) origins.push(`https://${process.env.VERCEL_URL}`);
  if (process.env.VERCEL_BRANCH_URL) origins.push(`https://${process.env.VERCEL_BRANCH_URL}`);
  return origins.filter((origin): origin is string => Boolean(origin));
}

export const auth = betterAuth({
  appName: "Formpad",
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user, session, account, verification, rateLimit },
  }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  rateLimit: {
    // Off in development and in the end-to-end run, which signs in many times in a row.
    enabled: process.env.NODE_ENV === "production" && process.env.DISABLE_RATE_LIMIT !== "1",
    storage: "database",
    modelName: "rateLimit",
  },
  trustedOrigins: trustedOrigins(),
  plugins: [nextCookies()],
});
