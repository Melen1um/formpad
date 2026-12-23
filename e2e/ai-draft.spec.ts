import { expect, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./helpers";

test("a description becomes an editable form", async ({ page }) => {
  await signUp(page, "Ada Draft", uniqueEmail("draft"));
  const description = page.getByRole("textbox", { name: "Describe the form" });
  const write = page.getByRole("button", { name: "Write a draft" });

  await write.click();
  await expect(page.getByText("Describe the form first")).toBeVisible();
  await description.fill("nonsense");
  await write.click();
  await expect(page.getByText("That does not sound like a form yet")).toBeVisible();
  await description.fill("broken");
  await write.click();
  await expect(page.getByText("could not be written right now")).toBeVisible();
  // The text is still there, and other ways to start work again.
  await expect(description).toHaveValue("broken");
  await expect(page.getByRole("button", { name: "Create your first form" })).toBeEnabled();

  await page.getByRole("button", { name: /^Sign-up for a two-day marketing workshop/ }).click();
  await write.click();
  await expect(page).toHaveURL(/\/edit$/);
  await expect(page.getByLabel("Form title")).toHaveValue("Marketing workshop");
  await expect(page.locator("article [data-cover=arcs]")).toBeVisible();

  // It can be published as it is, and the condition works.
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page).toHaveURL(/\/share$/);
  await page.goto(await page.getByLabel("Public link").inputValue());
  await page.getByLabel(/Your name/).fill("Ravi");
  await page.getByLabel(/^Email/).fill("ravi@example.com");
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByLabel("Dietary needs")).toBeHidden();
  await page.getByText("Yes", { exact: true }).click();
  await expect(page.getByLabel("Dietary needs")).toBeVisible();
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByRole("heading", { name: "Your seat is saved" })).toBeVisible();
});

test("each person has a daily limit", async ({ page }) => {
  await signUp(page, "Lena Limit", uniqueEmail("limit"));
  const description = page.getByRole("textbox", { name: "Describe the form" });
  const write = page.getByRole("button", { name: "Write a draft" });
  await description.fill("nonsense");
  for (let i = 0; i < 15; i++) {
    await write.click();
    await expect(write).toBeEnabled();
  }
  await write.click();
  await expect(page.getByText("You have used today's AI drafts")).toBeVisible();
});
