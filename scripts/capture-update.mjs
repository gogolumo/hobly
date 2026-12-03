import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const phase = process.argv[2];
if (!["before", "after"].includes(phase))
  throw new Error("Use before or after");
const base = process.env.HOBLY_BASE_URL || "http://localhost:3000";
const browser = await chromium.launch();
await mkdir(`docs/update/${phase}`, { recursive: true });
try {
  for (const [device, width, height] of [
    ["desktop", 1440, 900],
    ["mobile", 390, 844],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: 1,
    });
    for (const [name, path] of [
      ["builder", "/bundles/build"],
      ["discover", "/discover"],
      ["login", "/login"],
      ["register", "/register"],
    ]) {
      await page.goto(base + path, { waitUntil: "load" });
      await page.locator(".header .wordmark img:visible").first().waitFor();
      await page.screenshot({
        path: `docs/update/${phase}/${device}-${name}.png`,
        animations: "disabled",
        fullPage: false,
      });
    }
    await page.close();
  }
} finally {
  await browser.close();
}
