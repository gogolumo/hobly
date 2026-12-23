import { test, expect } from "@playwright/test";

test("the 3D torus keeps its pose across desktop and mobile without hiding the hero actions", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, height] of [
    [1440, 900],
    [1280, 800],
    [768, 1024],
    [430, 932],
    [390, 844],
    [360, 800],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const torus = page.locator("[data-hobly-torus]");
    await expect(torus).toHaveAttribute("data-renderer", /webgl|fallback/);
    await expect(torus.locator("img")).toHaveJSProperty("naturalWidth", 900);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    const actions = await page.locator(".hero-ctas").boundingBox();
    expect(actions!.y + actions!.height).toBeLessThan(height);
  }
  await page
    .locator(".hero-ctas")
    .getByRole("link", { name: "Try 3 hobbies" })
    .click();
  await expect(page).toHaveURL(/bundles\/build/);
});

test("floating pauses for reduced motion and when the torus leaves the screen", async ({
  page,
}) => {
  await page.goto("/");
  const torus = page.locator("[data-hobly-torus]");
  await expect(torus).toHaveAttribute("data-renderer", /webgl|fallback/);
  test.skip(
    (await torus.getAttribute("data-renderer")) === "fallback",
    "This environment has no WebGL; the static fallback is verified separately.",
  );
  await expect(torus).toHaveAttribute("data-ready", "true");
  const first = Number(await torus.getAttribute("data-frames"));
  await expect
    .poll(async () => Number(await torus.getAttribute("data-frames")))
    .toBeGreaterThan(first + 2);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(torus).toHaveAttribute("data-motion", "reduced");
  await page.waitForTimeout(100);
  const still = await torus.getAttribute("data-frames");
  await page.mouse.move(1100, 200);
  await page.waitForTimeout(300);
  expect(await torus.getAttribute("data-frames")).toBe(still);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.evaluate(() => scrollTo({ top: 1400, behavior: "instant" }));
  await page.waitForTimeout(150);
  const hidden = await torus.getAttribute("data-frames");
  await page.waitForTimeout(300);
  expect(await torus.getAttribute("data-frames")).toBe(hidden);
});

test("the matching transparent still remains usable without WebGL", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      if (type === "webgl2") return null;
      return Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.goto("/");
  const torus = page.locator("[data-hobly-torus]");
  await expect(torus).toHaveAttribute("data-renderer", "fallback");
  await expect(torus.locator("img")).toHaveJSProperty("naturalWidth", 900);
  await expect(torus.locator("img")).toBeVisible();
  await page
    .locator(".hero-ctas")
    .getByRole("link", { name: "Explore hobbies" })
    .click();
  await expect(page).toHaveURL(/discover/);
});
