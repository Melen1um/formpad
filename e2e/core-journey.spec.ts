import { expect, test } from "@playwright/test";
import { addBlock, signUp, uniqueEmail, waitForSaved } from "./helpers";

test("creator builds and publishes a form, a respondent answers, the creator sees it", async ({ page, browser }) => {
  // 1. Sign up and land on an empty dashboard.
  await signUp(page, "Erin Creator", uniqueEmail("creator"));
  await expect(page.getByRole("heading", { name: "Start with a blank page" })).toBeVisible();

  // 2. Create a form and write it like a document.
  await page.getByRole("button", { name: "Create your first form" }).click();
  await expect(page).toHaveURL(/\/forms\/[0-9a-f-]+\/edit$/);
  const formUrl = page.url();
  await page.getByLabel("Form title").fill("Conference signup");

  await addBlock(page, "Your name");
  await addBlock(page, "Work email", "email");
  await addBlock(page, "Favourite track", "single");
  const option = (n: number) => page.getByRole("textbox", { name: `Option ${n}`, exact: true });
  await option(1).fill("Design");
  await option(1).press("Enter");
  await expect(option(2)).toBeFocused();
  await option(2).fill("Engineering");
  await addBlock(page, "", "new page");
  await addBlock(page, "Rate the venue", "rating");

  // Make the first question required.
  const nameBlock = page.locator("[data-block]").first();
  await nameBlock.getByLabel("Question").click();
  await nameBlock.getByRole("switch").click();
  await expect(nameBlock.getByRole("switch")).toHaveAttribute("aria-checked", "true");

  await waitForSaved(page);
  await page.reload();
  await expect(page.getByLabel("Form title")).toHaveValue("Conference signup");
  await expect(page.locator("[data-block]")).toHaveCount(5);

  // 3. Publish and read the public link.
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page).toHaveURL(/\/share$/);
  const publicUrl = await page.getByLabel("Public link").inputValue();
  expect(publicUrl).toMatch(/\/f\/[0-9a-z]{10}$/);

  // 4. An anonymous respondent fills the form, with mistakes first.
  const respondentContext = await browser.newContext();
  const respondent = await respondentContext.newPage();
  await respondent.goto(publicUrl);
  await expect(respondent.getByRole("heading", { name: "Conference signup" })).toBeVisible();
  await expect(respondent.getByText("Step 1 of 2")).toBeVisible();

  await respondent.getByRole("button", { name: "Next" }).click();
  await expect(respondent.getByText("This question is required")).toBeVisible();
  // The form moves focus to the first problem; type only after that.
  await expect(respondent.getByLabel(/Your name/)).toBeFocused();

  await respondent.getByLabel(/Your name/).fill("Ravi Respondent");
  await respondent.getByLabel("Work email").fill("not-an-email");
  await respondent.getByRole("button", { name: "Next" }).click();
  await expect(respondent.getByText("Enter a valid email address")).toBeVisible();

  await respondent.getByLabel("Work email").fill("ravi@example.com");
  await respondent.getByText("Engineering").click();
  await respondent.getByRole("button", { name: "Next" }).click();
  await expect(respondent.getByText("Step 2 of 2")).toBeVisible();
  await respondent.getByRole("radio", { name: "4 of 5" }).click();
  await respondent.getByRole("button", { name: "Submit" }).click();
  await expect(respondent.getByRole("heading", { name: "Thanks for your answers" })).toBeVisible();
  await respondentContext.close();

  // 5. The creator sees the response and can export it.
  const resultsUrl = formUrl.replace(/\/edit$/, "/results");
  await page.goto(resultsUrl);
  await expect(page.getByText("1 of 1 answered").first()).toBeVisible();
  await page.getByRole("link", { name: "Responses (1)" }).click();
  const table = page.getByRole("table");
  await expect(table.getByText("Ravi Respondent")).toBeVisible();
  await expect(table.getByText("Engineering")).toBeVisible();

  const csv = await page.request.get(resultsUrl + "/export");
  expect(csv.status()).toBe(200);
  const body = await csv.text();
  expect(body).toContain("Submitted at,Your name,Work email,Favourite track,Rate the venue");
  expect(body).toContain("Ravi Respondent,ravi@example.com,Engineering,4");

  // 6. Closing the form stops new responses.
  await page.goto(formUrl.replace(/\/edit$/, "/settings"));
  await page.getByRole("switch").click();
  await expect(page.getByText(/^Closed\./)).toBeVisible();
  const late = await browser.newPage();
  await late.goto(publicUrl);
  await expect(late.getByText("This form is closed and no longer accepts responses.")).toBeVisible();
  await late.close();
});

test("the demo account opens with example forms", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Try the demo account" }).click();
  await expect(page).toHaveURL(/\/forms$/);
  await expect(page.getByRole("link", { name: "How was your order?" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Job application: Frontend Developer" })).toBeVisible();

  // Everyone shares this account, so its password cannot be changed.
  const origin = new URL(page.url()).origin;
  const change = await page.request.post("/api/auth/change-password", {
    headers: { Origin: origin },
    data: { currentPassword: process.env.DEMO_PASSWORD ?? "demo-password-for-tests", newPassword: "taken-over-123" },
  });
  expect(change.status()).toBe(403);
  expect(await change.text()).toContain("demo account cannot be changed");
});
