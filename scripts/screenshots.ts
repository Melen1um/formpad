/**
 * Real screenshots of the running app for the landing page and the README.
 *
 * Run it against a production build with a seeded demo account (the dev server draws its own badge):
 *   tsx --env-file=.env scripts/screenshots.ts http://localhost:3100
 */
import { chromium, devices, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:3200";
const email = process.env.DEMO_EMAIL;
const password = process.env.DEMO_PASSWORD;
if (!email || !password) throw new Error("Set DEMO_EMAIL and DEMO_PASSWORD");

const out = "public/shots";
mkdirSync(out, { recursive: true });

async function signIn(page: Page) {
  await page.goto(`${base}/login`);
  await page.getByLabel("Email").fill(email!);
  await page.getByLabel("Password").fill(password!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/forms$/);
}

async function formId(page: Page, title: string) {
  const href = await page.getByRole("link", { name: title }).getAttribute("href");
  return href!.split("/")[2]!;
}

async function main() {
  const browser = await chromium.launch();

  const desktop = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 });
  const page = await desktop.newPage();
  await signIn(page);
  await page.getByRole("link", { name: "How was your order?" }).waitFor();
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await page.screenshot({ path: `${out}/dashboard.png` });

  const feedback = await formId(page, "How was your order?");
  const meetup = await formId(page, "Product meetup registration");

  // Editor with the slash menu open.
  await page.goto(`${base}/forms/${meetup}/edit`);
  await page.getByLabel("Form title").waitFor();
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  const composer = page.getByRole("combobox", { name: "Add a block" });
  await composer.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${out}/editor.png` });
  await composer.click();
  await composer.pressSequentially("How did you hear about us? /");
  await page.getByRole("listbox", { name: "Block types" }).waitFor();
  const menu = page.getByRole("listbox", { name: "Block types" });
  const box = await menu.boundingBox();
  await page.screenshot({
    path: `${out}/slash-menu.png`,
    clip: { x: 0, y: Math.max(0, box!.y - 250), width: 1280, height: 640 },
  });
  await composer.fill("");

  // The design panel next to the form, then the templates.
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole("button", { name: "Design" }).click();
  await page.getByRole("dialog", { name: "Form design" }).waitFor();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}/design.png`, clip: { x: 320, y: 100, width: 1120, height: 640 } });
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto(`${base}/forms/new`);
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  const heading = page.getByRole("heading", { name: "Or start from a template" });
  const top = (await heading.boundingBox())!.y - 28;
  const list = (await page.getByRole("list").filter({ has: page.getByText("Job application") }).boundingBox())!;
  await page.screenshot({
    path: `${out}/templates.png`,
    clip: { x: 160, y: top, width: 960, height: list.y + list.height + 28 - top },
    fullPage: true,
  });

  // Results.
  await page.goto(`${base}/forms/${feedback}/results`);
  await page.getByText("34 of 34 answered").first().waitFor();
  await page.waitForLoadState("networkidle");
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await page.screenshot({ path: `${out}/results.png` });
  await desktop.close();

  // Respondent on a phone.
  const phone = await browser.newContext({ ...devices["iPhone 13"] });
  const mobile = await phone.newPage();
  await mobile.goto(`${base}/f/demoorderfeedback`);
  await mobile.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await mobile.getByRole("radio", { name: "4 of 5" }).click();
  await mobile.getByText("Not sure", { exact: true }).click();
  await mobile.getByLabel(/What should we do better/).fill("Sizes run small. A size chart would help.");
  await mobile.evaluate(() => window.scrollTo(0, 0));
  await mobile.waitForTimeout(400); // colours fade in
  await mobile.screenshot({ path: `${out}/respondent-phone.png` });
  await phone.close();

  // Link preview for the landing page: the headline next to the editor.
  const card = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await card.goto(base, { waitUntil: "networkidle" });
  await card.evaluate(() => {
    const logo = document.querySelector("header a")!.outerHTML;
    document.body.innerHTML = `
      <div style="position:fixed;inset:0;background:#fff;overflow:hidden">
        <div style="position:absolute;left:43px;top:40px;zoom:1.5">${logo}</div>
        <h1 style="position:absolute;left:64px;top:196px;width:480px;font-size:64px;line-height:1.05;font-weight:600;letter-spacing:-0.03em">Forms that feel like writing a document</h1>
        <img src="/shots/editor.png" alt="" style="position:absolute;left:592px;top:72px;width:980px;max-width:none;border:1px solid #d9dce1;border-radius:18px">
      </div>`;
  });
  await card.waitForFunction(() => [...document.images].every((image) => image.complete && image.naturalWidth > 0));
  await card.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await card.screenshot({ path: `${out}/og.png` });

  await browser.close();
  console.log(`Screenshots saved to ${out}/`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
