import { expect, test, type Page } from "@playwright/test";

/**
 * A first visit on a slow connection: the page is already there, the fonts are not.
 * When they arrive, text must take the same space as before.
 */
test.skip(({ browserName }) => browserName !== "chromium", "Only Chromium reports layout shifts");

async function shiftOnFirstVisit(page: Page, path: string) {
  await page.route(/\.woff2/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.continue();
  });
  await page.goto(path);
  return page.evaluate(async () => {
    let total = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) total += (entry as PerformanceEntry & { value: number }).value;
    }).observe({ type: "layout-shift", buffered: true });
    await document.fonts.ready;
    await new Promise((resolve) => setTimeout(resolve, 300));
    return total;
  });
}

for (const width of [1440, 768, 390]) {
  test(`nothing jumps when the fonts arrive, ${width} px`, async ({ browser, baseURL }) => {
    const signedIn = await browser.newContext({ baseURL });
    const first = await signedIn.newPage();
    await first.goto("/login");
    await first.getByRole("button", { name: "Try the demo account" }).click();
    await expect(first).toHaveURL(/\/forms$/);
    const storageState = await signedIn.storageState();
    await signedIn.close();

    for (const path of ["/", "/login", "/f/demoorderfeedback", "/forms", "/forms/new"]) {
      // A new context has an empty cache, like a first visit.
      const context = await browser.newContext({ baseURL, storageState, viewport: { width, height: 900 } });
      expect(await shiftOnFirstVisit(await context.newPage(), path), path).toBeLessThan(0.02);
      await context.close();
    }
  });
}
