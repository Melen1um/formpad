import { expect, type Page } from "@playwright/test";

export function uniqueEmail(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@formpad.test`;
}

export async function signUp(page: Page, name: string, email: string, password = "e2e-password-1") {
  await page.goto("/signup");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/forms$/);
}

/** Type into the "add a block" line and pick a type from the / menu. */
export async function addBlock(page: Page, text: string, typeQuery?: string) {
  const composer = page.getByRole("combobox", { name: "Add a block" });
  await composer.click();
  // A command needs a space before the slash: "Work email /email".
  await composer.fill(typeQuery ? `${text ? `${text} ` : ""}/${typeQuery}` : text);
  if (typeQuery) await expect(page.getByRole("listbox", { name: "Block types" })).toBeVisible();
  await composer.press("Enter");
}

export async function waitForSaved(page: Page) {
  await expect(page.getByRole("status").filter({ hasText: /^Saved$/ })).toBeVisible({ timeout: 10_000 });
}
