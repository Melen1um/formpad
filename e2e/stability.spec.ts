import { expect, test, type Page } from "@playwright/test";
import { addBlock, signUp, uniqueEmail, waitForSaved } from "./helpers";

/** Nothing jumps and nothing goes back in time. */

async function newForm(page: Page, title: string) {
  await signUp(page, "Stella Stable", uniqueEmail("stable"));
  await page.getByRole("button", { name: "Create your first form" }).click();
  await expect(page).toHaveURL(/\/edit$/);
  await page.getByLabel("Form title").fill(title);
}

const topOf = async (page: Page, selector: string, index = 0) =>
  Math.round((await page.locator(selector).nth(index).boundingBox())?.y ?? -1);

test("a form reopened from the list or with Back shows the latest edits", async ({ page }) => {
  await newForm(page, "Version 1");
  await addBlock(page, "First question");
  await waitForSaved(page);
  await page.goto("/forms");

  const title = page.getByLabel("Form title");
  const toList = () => page.locator("header a[href='/forms']").first().click();

  await page.getByRole("link", { name: "Version 1" }).click();
  await expect(title).toHaveValue("Version 1");
  await title.fill("Version 2");
  await waitForSaved(page);
  await toList();
  await page.getByRole("link", { name: "Version 2" }).click();
  await expect(title).toHaveValue("Version 2");

  // Leave at once, before the autosave had its turn, and come back with the Back button.
  await title.fill("Version 3");
  await toList();
  await expect(page.getByRole("heading", { name: "Your forms" })).toBeVisible();
  await page.goBack();
  await expect(title).toHaveValue("Version 3");
  await waitForSaved(page);
  await page.reload();
  await expect(title).toHaveValue("Version 3");
});

test("pages keep their layout when scripts take over", async ({ page, browser, baseURL }) => {
  await newForm(page, "A long title that needs more than one line on a phone and maybe on a laptop as well");
  await addBlock(page, "A question long enough to wrap onto a second line on every phone we care about");
  await addBlock(page, "Rate it", "rating");
  await waitForSaved(page);
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page).toHaveURL(/\/share$/);
  const base = page.url().replace(/\/share$/, "");

  // The same page without JavaScript is what people see until the scripts arrive.
  const still = await browser.newContext({
    baseURL,
    javaScriptEnabled: false,
    storageState: await page.context().storageState(),
    viewport: page.viewportSize(),
  });
  const plain = await still.newPage();
  const boxes = (target: Page) =>
    target.locator("main h2, main button:visible, main textarea").evaluateAll((elements) =>
      elements.map((element) => {
        const { top, height } = element.getBoundingClientRect();
        return [Math.round(top + window.scrollY), Math.round(height)];
      }),
    );
  for (const tab of ["edit", "share", "settings"]) {
    await plain.goto(`${base}/${tab}`);
    await page.goto(`${base}/${tab}`, { waitUntil: "networkidle" });
    expect(await boxes(page), tab).toEqual(await boxes(plain));
  }
  await still.close();
});

test("editing does not push the header buttons or the next question", async ({ page }) => {
  await newForm(page, "Steady");
  for (const label of ["One", "Two", "Three"]) await addBlock(page, label);
  await waitForSaved(page);
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page).toHaveURL(/\/share$/);
  await page.getByRole("link", { name: "Edit", exact: true }).click();
  await expect(page).toHaveURL(/\/edit$/);

  const preview = page.getByRole("button", { name: "Preview" });
  const previewBefore = await preview.boundingBox();
  const secondBefore = await topOf(page, "[data-block]", 1);
  await page.locator("[data-block]").first().getByLabel("Question").click();
  await expect(page.locator("[data-block]").first().getByRole("switch")).toBeVisible();
  expect(await topOf(page, "[data-block]", 1)).toBe(secondBefore);

  await page.keyboard.type(" more");
  await expect(page.getByRole("button", { name: "Publish changes" })).toBeEnabled();
  expect(await preview.boundingBox()).toEqual(previewBefore);
});
