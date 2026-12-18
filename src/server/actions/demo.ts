"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { seedDemo } from "@/server/demo";
import { requireUser } from "@/server/session";

/** Only the shared demo account can restore its example forms. */
export async function restoreDemoAction(): Promise<{ ok: boolean; error?: string }> {
  const user = await requireUser();
  const email = process.env.DEMO_EMAIL;
  const password = process.env.DEMO_PASSWORD;
  if (!email || !password || user.email !== email) return { ok: false, error: "Only the demo account can do this." };
  await seedDemo(db, email, password);
  revalidatePath("/forms");
  return { ok: true };
}
