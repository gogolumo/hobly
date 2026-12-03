import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { writeFile } from "node:fs/promises";

const base = process.env.HOBLY_BASE_URL || "http://localhost:3000";
const browser = await chromium.launch();
const results = [];
try {
  for (const [screen, width] of [["desktop", 1440], ["mobile", 390]]) {
    for (const path of [
      "/",
      "/discover",
      "/activities/pottery",
      "/bundles",
      "/crews",
      "/login",
      "/register",
      "/checkout",
      "/profile",
      "/about",
    ]) {
      const context = await browser.newContext({ viewport: { width, height: 900 } });
      const page = await context.newPage();
      await page.goto(`${base}${path}`);
      await page.locator(".header .wordmark img:visible").first().waitFor({ state: "visible" });
      const report = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      results.push({
        screen,
        path,
        violations: report.violations.map((item) => ({
          id: item.id,
          impact: item.impact,
          targets: item.nodes.map((node) => ({
            target: node.target,
            summary: node.failureSummary,
            data: node.any.map((check) => check.data),
          })),
        })),
      });
      await context.close();
    }
  }
} finally {
  await browser.close();
}
await writeFile("docs/brand/a11y.json", JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
if (results.some((result) => result.violations.length)) process.exitCode = 1;
