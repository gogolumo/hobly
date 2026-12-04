import { chromium } from "playwright";
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const baseURL = process.env.HOBLY_BASE_URL || "http://localhost:3001";
const output = new URL("../docs/seasons/screenshots/", import.meta.url);
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
try {
  for (const id of [
    "default",
    "christmas",
    "new-year",
    "better-together",
    "spring",
    "summer",
  ]) {
    for (const width of [390, 1440]) {
      const page = await browser.newPage({
        viewport: { width, height: width === 390 ? 844 : 900 },
        reducedMotion: "reduce",
      });
      try {
        const response = await page.goto(`${baseURL}/?seasonPreview=${id}`, {
          waitUntil: "networkidle",
        });
        if (!response?.ok())
          throw new Error(`Preview ${id}: HTTP ${response?.status()}`);
        await page.locator(".home").waitFor();
        if ((await page.locator(".home").getAttribute("data-season")) !== id)
          throw new Error(`Preview ${id} did not resolve`);
        await page.evaluate(() => document.fonts.ready);
        const filename = `${id === "default" ? "classic-after" : id}-${width}.webp`;
        await sharp(await page.screenshot({ animations: "disabled" }))
          .webp({ quality: 86 })
          .toFile(new URL(filename, output).pathname);
        console.log(filename);
      } finally {
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}
