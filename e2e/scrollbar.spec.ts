import { expect, test } from "@playwright/test";

// Playwright hides scrollbars; Windows and Linux show them and they take up space.
test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

test("a scrollbar that comes and goes does not move the page", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "The option above is specific to Chromium");
  await page.goto("/login");
  await page.getByRole("button", { name: "Try the demo account" }).click();
  await expect(page).toHaveURL(/\/forms$/);

  // The header is as wide as the page without the scrollbar.
  const width = async () => (await page.locator("header").first().boundingBox())?.width;
  const steady = await width();
  // macOS draws scrollbars over the page, so there the space is zero.
  if (process.platform === "linux") expect(steady).toBeLessThan(page.viewportSize()?.width ?? 0);

  await page.getByRole("button", { name: "Actions for How was your order?" }).click();
  await expect(page.getByRole("menu")).toBeVisible();
  expect(await width()).toBe(steady);
  await page.keyboard.press("Escape");

  await page.getByRole("link", { name: "How was your order?" }).click();
  await expect(page).toHaveURL(/\/edit$/);
  for (const tab of ["Share", "Results", "Settings"]) {
    await page.getByRole("link", { name: tab, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/${tab.toLowerCase()}$`));
    expect(await width(), tab).toBe(steady);
  }
});
