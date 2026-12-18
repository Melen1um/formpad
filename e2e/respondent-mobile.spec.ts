import { expect, test } from "@playwright/test";

test("demo feedback form works on a phone, including conditional logic", async ({ page }) => {
  await page.goto("/f/demoorderfeedback");
  await expect(page.getByRole("heading", { name: "How was your order?" })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  // The follow-up question appears only when the answer is not "Yes".
  await expect(page.getByLabel(/What should we do better/)).toHaveCount(0);
  await page.getByRole("radio", { name: "3 of 5" }).click();
  await page.getByText("No", { exact: true }).click();
  await expect(page.getByLabel(/What should we do better/)).toBeVisible();
  await page.getByText("Yes", { exact: true }).click();
  await expect(page.getByLabel(/What should we do better/)).toHaveCount(0);

  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByRole("heading", { name: "Thank you, this helps a lot" })).toBeVisible();
});
