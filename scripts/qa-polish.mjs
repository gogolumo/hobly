import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const base = process.env.HOBLY_BASE_URL || "http://localhost:3000";
const output = "docs/polish/qa";
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
const report = [];

try {
  for (const width of [1440, 390, 360]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 1440 ? 900 : 844 },
      deviceScaleFactor: 1,
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    async function check(name) {
      await page.locator(".header .wordmark img:visible").first().waitFor();
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(80);
      const state = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        broken: [...document.images]
          .filter((img) => {
            const box = img.getBoundingClientRect();
            return (
              box.width &&
              box.height &&
              box.bottom > 0 &&
              box.top < window.innerHeight &&
              img.complete &&
              !img.naturalWidth
            );
          })
          .map((img) => img.src),
      }));
      if (state.overflow || state.broken.length)
        throw new Error(`${width}px ${name}: ${JSON.stringify(state)}`);
      await page.screenshot({
        path: `${output}/${width}-${name}.png`,
        animations: "disabled",
      });
      report.push(`${width}px ${name}: OK`);
    }
    await page.goto(base + "/", { waitUntil: "load" });
    await page.locator("[data-hobly-torus][data-ready='true']").waitFor();
    await check("home");
    await page.goto(base + "/discover", { waitUntil: "load" });
    await check("discover");
    await page.goto(base + "/activities/pasta", { waitUntil: "load" });
    await check("pasta");
    await page.goto(base + "/register", { waitUntil: "load" });
    await check("register");
    await page.goto(base + "/bundles/build", { waitUntil: "load" });
    await check("builder-0");
    for (const [index, name] of [
      "Pottery",
      "Pasta making",
      "Guitar",
    ].entries()) {
      const card = page
        .locator(".builder-card")
        .filter({ has: page.getByRole("heading", { name, exact: true }) });
      await card.getByRole("button", { name: "Add to bundle" }).click();
      const dialog = page.getByRole("dialog");
      await dialog
        .locator('input[type="radio"]:not(:disabled)')
        .first()
        .check();
      await dialog.getByRole("button", { name: "Save dates" }).click();
      if (index === 1) await check("builder-2");
    }
    await check("builder-3");
    await page
      .locator(width < 700 ? ".builder-mobile-progress" : ".bundle-progress")
      .getByRole("button", {
        name: width < 700 ? "Checkout" : "Continue to checkout",
      })
      .click();
    await page.waitForURL(/\/checkout$/);
    await page.getByRole("heading", { name: "Checkout" }).waitFor();
    await check("checkout-guest");
    await page.goto(base + "/login?next=/checkout", { waitUntil: "load" });
    await check("login");
    await page.locator(".demo-profiles summary").click();
    await page.getByRole("button", { name: "Alex Customer · 18+" }).click();
    await page.getByRole("heading", { name: "Checkout" }).waitFor();
    await check("checkout-signed-in");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Confirm demo booking" }).click();
    await page.getByRole("heading", { name: "Booking confirmed." }).waitFor();
    await check("confirmation");
    if (errors.length)
      throw new Error(`${width}px browser errors: ${errors.join(" | ")}`);
    await page.close();
  }
} finally {
  await browser.close();
}
console.log(report.join("\n"));
