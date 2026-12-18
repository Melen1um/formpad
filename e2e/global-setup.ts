import { execSync } from "node:child_process";
import postgres from "postgres";
import { e2eEnv } from "../playwright.config";

/** Fresh schema and data for every run: migrate, wipe, seed the demo account. */
export default async function globalSetup() {
  const env = { ...process.env, ...e2eEnv, DATABASE_URL_UNPOOLED: "" };
  execSync("pnpm db:migrate", { env, stdio: "inherit" });
  const sql = postgres(e2eEnv.DATABASE_URL, { max: 1, onnotice: () => {} });
  await sql`truncate table submissions, forms, session, account, verification, rate_limit, "user" cascade`;
  await sql.end();
  execSync("pnpm db:seed", { env, stdio: "inherit" });
}
