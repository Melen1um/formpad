/**
 * Demo account with example forms and responses (see src/server/demo.ts).
 *
 *   pnpm db:seed            (uses DATABASE_URL, DEMO_EMAIL, DEMO_PASSWORD)
 */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/server/db/schema";
import { seedDemo } from "../src/server/demo";

const url = process.env.DATABASE_URL;
const email = process.env.DEMO_EMAIL;
const password = process.env.DEMO_PASSWORD;
if (!url || !email || !password) {
  console.error("Set DATABASE_URL, DEMO_EMAIL and DEMO_PASSWORD");
  process.exit(1);
}

const client = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
const db = drizzle(client, { schema, casing: "snake_case" });

seedDemo(db, email, password)
  .then(() => console.log(`Demo account ready: ${email}`))
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => client.end());
