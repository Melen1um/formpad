import { expect, test } from "@playwright/test";
import { addBlock, signUp, uniqueEmail, waitForSaved } from "./helpers";

test("a deleted question comes back, with the keyboard and from the message", async ({ page }) => {
  await signUp(page, "Uma Undo", uniqueEmail("undo"));
  await page.getByRole("button", { name: "Create your first form" }).click();
  await expect(page).toHaveURL(/\/edit$/);
  await addBlock(page, "First");
  await addBlock(page, "Second");
  const questions = page.getByLabel("Question");
  await expect(questions).toHaveCount(2);

  const remove = async () => {
    await questions.first().click();
    await page.getByRole("button", { name: "Short answer block actions" }).first().click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await expect(questions).toHaveCount(1);
  };
  await remove();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(questions).toHaveCount(2);
  await expect(questions.first()).toHaveValue("First");
  await page.getByRole("button", { name: "Redo" }).click();
  await expect(questions).toHaveCount(1);
  await page.getByRole("button", { name: "Undo", exact: true }).first().click();
  await expect(questions).toHaveCount(2);

  await remove();
  await page.locator("[data-sonner-toast]").getByRole("button", { name: "Undo" }).first().click();
  await expect(questions).toHaveCount(2);
  await waitForSaved(page);
  await page.reload();
  await expect(questions.first()).toHaveValue("First");
});

test("the All blocks menu closes without leaving a slash behind", async ({ page }) => {
  await signUp(page, "Mia Menu", uniqueEmail("menu"));
  await page.getByRole("button", { name: "Create your first form" }).click();
  await expect(page).toHaveURL(/\/edit$/);
  await addBlock(page, "First");
  const line = page.getByRole("combobox", { name: "Add a block" });
  const toggle = page.getByRole("button", { name: "All blocks" });
  const menu = page.getByRole("listbox", { name: "Block types" });
  for (let i = 0; i < 2; i++) {
    await toggle.click();
    await expect(menu).toBeVisible();
    await toggle.click();
    await expect(menu).toBeHidden();
    await expect(line).toHaveValue("");
  }
  await toggle.click();
  await expect(menu).toBeVisible();
  await page.getByLabel("Form title").click();
  await expect(menu).toBeHidden();
  await expect(line).toHaveValue("");
});
