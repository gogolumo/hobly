import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const phase = process.argv[2];
if (phase !== "before" && phase !== "after")
  throw new Error("Use: node scripts/capture-polish.mjs before|after");
const base = process.env.HOBLY_BASE_URL || "http://localhost:3000";
await mkdir("docs/polish", { recursive: true });
const browser = await chromium.launch();
try {
  for (const [screen, viewport] of [
    ["desktop", { width: 1440, height: 900 }],
    ["mobile", { width: 390, height: 844 }],
  ]) {
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
    for (const [name, path] of [
      ["home", "/"],
      ["builder", "/bundles/build"],
      ["login", "/login"],
    ]) {
      await page.goto(base + path, { waitUntil: "load" });
      await page.locator(".header .wordmark img:visible").first().waitFor();
      if (name === "home")
        await page.locator("[data-hobly-torus][data-ready='true']").waitFor();
      await page.screenshot({
        path: `docs/polish/${phase}-${screen}-${name}.png`,
        animations: "disabled",
        fullPage: name === "builder",
      });
    }
    await page.close();
  }
} finally {
  await browser.close();
}
