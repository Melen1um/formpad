"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/server/auth";
import { safeNext } from "@/lib/safe-next";

/** Signs in with the shared demo account configured on the server. */
export async function signInDemo(next?: string): Promise<{ error: string } | never> {
  const email = process.env.DEMO_EMAIL;
  const password = process.env.DEMO_PASSWORD;
  if (!email || !password) return { error: "The demo account is not set up yet." };
  try {
    await auth.api.signInEmail({ body: { email, password }, headers: await headers() });
  } catch {
    return { error: "The demo account is not available right now. Create your own account instead." };
  }
  redirect(safeNext(next));
}

export async function signOut() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/");
}
