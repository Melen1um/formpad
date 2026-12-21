import { expect, test, type Locator } from "@playwright/test";
import { addBlock, signUp, uniqueEmail, waitForSaved } from "./helpers";

test.use({ viewport: { width: 390, height: 664 } });

async function expectInsideViewport(locator: Locator) {
  await expect
    .poll(async () => {
      const box = await locator.boundingBox();
      return box ? box.y >= 0 && box.y + box.height <= 664 : false;
    })
    .toBe(true);
}

test("the editor and the share tab work on a small screen", async ({ page }) => {
  await signUp(page, "Paula Phone", uniqueEmail("phone"));
  await page.getByRole("button", { name: "Create your first form" }).click();
  await expect(page).toHaveURL(/\/edit$/);

  // The add line moves to the bottom of the screen; the menu must still open in full.
  for (const label of ["One", "Two", "Three", "Four", "Five"]) await addBlock(page, label);
  const composer = page.getByRole("combobox", { name: "Add a block" });
  await composer.click();
  await composer.pressSequentially("/");
  await expectInsideViewport(page.getByRole("listbox", { name: "Block types" }));
  await expect(composer).toBeInViewport();
  // The menu opens under the resting pointer; the first type stays highlighted.
  await expect(page.getByRole("option", { name: /Short answer/ })).toHaveAttribute("aria-selected", "true");

  await composer.pressSequentially("page break");
  await expect(page.getByRole("option", { name: /New page/ })).toBeVisible();
  await composer.press("Enter");
  await expect(page.locator("[data-block]")).toHaveCount(6);
  await waitForSaved(page);

  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page).toHaveURL(/\/share$/);
  const link = await page.getByLabel("Public link").boundingBox();
  expect(link?.height).toBeGreaterThanOrEqual(44);
});
