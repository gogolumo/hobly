import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const base = process.env.HOBLY_BASE_URL || "http://localhost:3000";
const out = "docs/inner-pages";
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
try {
  for (const [device, width, height] of [
    ["desktop", 1440, 900],
    ["mobile", 390, 844],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    await page.request.post(base + "/api/action", {
      data: { action: "demoLogin", input: { id: "customer" } },
    });
    await page.goto(base + "/profile");
    await page.getByRole("heading", { name: "Hello, Alex." }).waitFor();
    await page.screenshot({
      path: `${out}/${device}-profile.png`,
      animations: "disabled",
    });
    await page.screenshot({
      path: `${out}/${device}-profile-full.png`,
      animations: "disabled",
      fullPage: true,
    });

    await page.goto(base + "/about");
    await page.getByRole("heading", { name: /More doing/ }).waitFor();
    await page.screenshot({
      path: `${out}/${device}-about.png`,
      animations: "disabled",
    });
    await page.screenshot({
      path: `${out}/${device}-about-full.png`,
      animations: "disabled",
      fullPage: true,
    });

    await page.goto(base + "/");
    await page.locator(".how-card").first().waitFor();
    await page.evaluate(() => {
      document.documentElement.style.scrollBehavior = "auto";
    });
    await page.locator(".crew-section").evaluate((element) => {
      window.scrollTo({
        top: element.getBoundingClientRect().top + window.scrollY - 30,
        behavior: "instant",
      });
    });
    await page.screenshot({
      path: `${out}/${device}-home-community.png`,
      animations: "disabled",
    });
    await page.locator(".how-section").evaluate((element) => {
      window.scrollTo({
        top: element.getBoundingClientRect().top + window.scrollY - 30,
        behavior: "instant",
      });
    });
    await page.screenshot({
      path: `${out}/${device}-home-lower.png`,
      animations: "disabled",
    });
    await context.close();
  }
} finally {
  await browser.close();
}
