import { expect, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers";

test("a user cannot open or export another user's form", async ({ browser }) => {
  const ownerContext = await browser.newContext();
  const owner = await ownerContext.newPage();
  await signUp(owner, "Olga Owner", uniqueEmail("owner"));
  await owner.getByRole("button", { name: "Create your first form" }).click();
  await expect(owner).toHaveURL(/\/edit$/);
  const editUrl = new URL(owner.url()).pathname;
  const formBase = editUrl.replace(/\/edit$/, "");

  const otherContext = await browser.newContext();
  const other = await otherContext.newPage();
  await signUp(other, "Ivan Intruder", uniqueEmail("intruder"));
  for (const path of [editUrl, `${formBase}/results`, `${formBase}/settings`, editUrl.replace("/forms/", "/preview/").replace(/\/edit$/, "")]) {
    const response = await other.goto(path);
    expect(response?.status(), path).toBe(404);
  }
  const csv = await other.request.get(`${formBase}/results/export`);
  expect(csv.status()).toBe(404);

  // Signed out: creator pages redirect to sign in and come back afterwards.
  const anonymous = await browser.newPage();
  await anonymous.goto(`${formBase}/results`);
  await expect(anonymous).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(`${formBase}/results`).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));

  await ownerContext.close();
  await otherContext.close();
  await anonymous.close();
});
