import { chromium, webkit } from "playwright";

const baseURL = process.env.HOBLY_BASE_URL || "http://localhost:3000";
for (const [name, type] of [["chromium", chromium], ["webkit", webkit]]) {
  const browser = await type.launch();
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
    await page.addInitScript(() => {
      window.__hoblyShiftScore = 0;
      try {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) window.__hoblyShiftScore += entry.value;
          }
        }).observe({ type: "layout-shift", buffered: true });
      } catch {
        window.__hoblyShiftScore = null;
      }
    });
    await page.goto(baseURL, { waitUntil: "networkidle" });
    await page.locator(".brand-loading").waitFor({ state: "detached" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    const score = await page.evaluate(() => window.__hoblyShiftScore);
    console.log(`${name} ${width}px CLS: ${score === null ? "unsupported" : score.toFixed(4)}`);
    await page.close();
  }
  await browser.close();
}
