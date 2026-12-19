import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { db } from "./db";
import { account, rateLimit, session, user, verification } from "./db/schema";

// On Vercel the production address is known even when BETTER_AUTH_URL is not set.
const productionUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : undefined;
const baseURL = process.env.BETTER_AUTH_URL || productionUrl;

function trustedOrigins(): string[] {
  const origins = [baseURL, productionUrl];
  if (process.env.VERCEL_URL) origins.push(`https://${process.env.VERCEL_URL}`);
  if (process.env.VERCEL_BRANCH_URL) origins.push(`https://${process.env.VERCEL_BRANCH_URL}`);
  return [...new Set(origins.filter((origin): origin is string => Boolean(origin)))];
}

/**
 * The demo account is shared by everyone who presses "Try the demo account", so nobody
 * may change its password, email or profile, delete it or sign the others out.
 */
const DEMO_LOCKED_PATHS = new Set([
  "/change-password",
  "/set-password",
  "/change-email",
  "/update-user",
  "/delete-user",
  "/revoke-session",
  "/revoke-sessions",
  "/revoke-other-sessions",
]);

const protectDemoAccount = createAuthMiddleware(async (ctx) => {
  const demoEmail = process.env.DEMO_EMAIL;
  if (!demoEmail || !DEMO_LOCKED_PATHS.has(ctx.path)) return;
  const session = await getSessionFromCtx(ctx);
  if (session?.user.email === demoEmail) {
    throw new APIError("FORBIDDEN", { message: "The demo account cannot be changed." });
  }
});

export const auth = betterAuth({
  appName: "Formpad",
  baseURL,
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
  hooks: { before: protectDemoAccount },
  plugins: [nextCookies()],
});
