import { expect, test, type Page } from "@playwright/test";
import { signUp, uniqueEmail, waitForSaved } from "./helpers";

/** The first minutes: a blank form, a template, and making it look like your own. */

const colorOf = (page: Page, name: string) =>
  page.getByRole("button", { name }).evaluate((element) => getComputedStyle(element).backgroundColor);

test("a blank form offers every block type as a button", async ({ page }) => {
  await signUp(page, "Bianca Blank", uniqueEmail("blank"));
  await page.getByRole("button", { name: "Create your first form" }).click();
  await expect(page).toHaveURL(/\/edit$/);
  const buttons = page.getByRole("group", { name: "Add your first block" });
  await expect(buttons.getByRole("button")).toHaveCount(12);

  await buttons.getByRole("button", { name: "Dropdown" }).click();
  await expect(page.getByLabel("Question")).toBeFocused();
  await page.keyboard.type("Your role");
  await expect(buttons).toBeHidden();

  // Later on, the same menu that "/" opens is one click away, and keeps the typed text.
  const composer = page.getByRole("combobox", { name: "Add a block" });
  await composer.fill("Work email");
  await page.getByRole("button", { name: "All blocks" }).click();
  await page.getByRole("option", { name: /^Email/ }).click();
  await expect(page.locator("[data-block]")).toHaveCount(2);
  await expect(page.getByLabel("Question").nth(1)).toHaveValue("Work email");
  await waitForSaved(page);
  await page.reload();
  await expect(page.getByLabel("Question").first()).toHaveValue("Your role");
});

test("a template is ready to publish and takes a new design", async ({ page, browser, baseURL }) => {
  await signUp(page, "Tessa Template", uniqueEmail("template"));
  await page.getByRole("button", { name: /^Coaching application/ }).click();
  await expect(page).toHaveURL(/\/edit$/);
  await expect(page.getByLabel("Form title")).toHaveValue("Apply for coaching");
  // The first row is not hidden under the sticky header.
  await expect(page.getByRole("button", { name: "Design" })).toBeInViewport({ ratio: 1 });

  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page).toHaveURL(/\/share$/);
  const link = await page.getByLabel("Public link").inputValue();
  const visitor = await browser.newContext({ baseURL });
  const form = await visitor.newPage();
  await form.goto(link);
  await expect(form.locator("[data-cover=hills]")).toBeVisible();
  await expect(form.getByText("Step 1 of 2")).toBeVisible();
  expect(await colorOf(form, "Next")).toBe("rgb(123, 48, 105)");

  await page.getByRole("link", { name: "Edit", exact: true }).click();
  await page.getByRole("button", { name: "Design" }).click();
  const panel = page.getByRole("dialog", { name: "Form design" });
  await panel.getByTitle("Blue").click();
  await expect(panel.getByRole("radio", { name: "Blue" })).toBeChecked();
  // Covers with the keyboard: Hills is chosen, Tiles comes next.
  await panel.getByRole("radio", { name: "Hills" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(panel.getByRole("radio", { name: "Tiles" })).toBeChecked();
  await expect(page.locator("article [data-cover=tiles]")).toBeVisible();
  await page.keyboard.press("Escape");
  await waitForSaved(page);
  await page.reload();
  await expect(page.locator("article [data-cover=tiles]")).toBeVisible();

  // Visitors keep the published look until the change is published.
  await form.reload();
  await expect(form.locator("[data-cover=hills]")).toBeVisible();
  await page.getByRole("button", { name: "Publish changes" }).click();
  await expect(page.getByRole("button", { name: "Published" })).toBeDisabled();
  await form.reload();
  await expect(form.locator("[data-cover=tiles]")).toBeVisible();
  expect(await colorOf(form, "Next")).toBe("rgb(36, 88, 179)");
  await visitor.close();
});

test("New form offers a blank page and six templates", async ({ page }) => {
  await signUp(page, "Nora New", uniqueEmail("new"));
  await page.goto("/forms/new");
  await expect(page.getByRole("list", { name: "Templates" }).getByRole("listitem")).toHaveCount(6);
  await page.getByRole("button", { name: "Create a blank form" }).click();
  await expect(page).toHaveURL(/\/edit$/);
  await expect(page.getByLabel("Form title")).toBeFocused();
});
