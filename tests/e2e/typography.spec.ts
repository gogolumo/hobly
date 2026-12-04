import { expect, test } from "@playwright/test";

test("approved local fonts render in headings and interface text", async ({ page }) => {
  await page.goto("/");
  const heading = page.getByRole("heading", { name: "Turn curiosity into a hobby." });
  await expect(heading).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await expect(heading).toHaveCSS("font-family", /Bricolage Grotesque/);
  await expect(page.locator("body")).toHaveCSS("font-family", /DM Sans/);
  await expect(page.locator(".hero-ctas .button").first()).toHaveCSS("font-family", /DM Sans/);
  expect(await page.evaluate(() => document.fonts.check('700 24px "Bricolage Grotesque"'))).toBe(true);
  expect(await page.evaluate(() => document.fonts.check('400 14px "DM Sans"'))).toBe(true);
  for (const font of ["bricolage-grotesque-latin.woff2", "dm-sans-latin.woff2"]) {
    const response = await page.request.get(`/fonts/${font}`);
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toContain("font/woff2");
  }
});

test("headings fit at mobile, tablet and desktop widths", async ({ page }) => {
  for (const width of [360, 390, 430, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ["/", "/bundles/build", "/about"]) {
      await page.goto(route);
      await expect(page.locator("h1").first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${route} at ${width}px`).toBe(true);
      await expect(page.locator("h1").first()).toHaveCSS("font-family", /Bricolage Grotesque/);
    }
  }
});
