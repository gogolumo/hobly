import { chromium, webkit } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const base = process.env.HOBLY_BASE_URL || "http://localhost:3000";
const output = "docs/brand";
await mkdir(output, { recursive: true });

const manifest = await fetch(`${base}/manifest.webmanifest`).then((r) => r.json());
if (manifest.theme_color !== "#FF5A00" || manifest.background_color !== "#FFF7E9")
  throw new Error("Manifest colors do not match Variant 01");
const expectedIcons = [
  ["/icons/icon-192.png", 192, "any"],
  ["/icons/icon-512.png", 512, "any"],
  ["/icons/maskable-192.png", 192, "maskable"],
  ["/icons/maskable-512.png", 512, "maskable"],
];
for (const [src, size, purpose] of expectedIcons) {
  const icon = manifest.icons.find((item) => item.src === src);
  if (!icon || icon.purpose !== purpose || icon.sizes !== `${size}x${size}`)
    throw new Error(`Manifest icon mismatch: ${src}`);
  const metadata = await sharp(`public${src}`).metadata();
  if (metadata.width !== size || metadata.height !== size)
    throw new Error(`Icon dimensions mismatch: ${src}`);
}
for (const src of [
  "/favicon.svg",
  "/favicon.ico",
  "/icons/icon-16.png",
  "/icons/icon-32.png",
  "/icons/apple-touch-icon.png",
  "/brand/hobly-primary.svg",
  "/brand/hobly-cream.svg",
  "/brand/hobly-on-dark.svg",
  "/brand/preview.png",
  ...expectedIcons.map(([src]) => src),
]) {
  const response = await fetch(`${base}${src}`);
  if (!response.ok) throw new Error(`Missing brand asset: ${src}`);
}
const smallIcons = await Promise.all(
  ["icon-16.png", "icon-32.png"].map((name) =>
    sharp(`public/icons/${name}`).resize(128, 128, { kernel: "nearest" }).png().toBuffer(),
  ),
);
await sharp({ create: { width: 280, height: 148, channels: 4, background: "#FFF7E9" } })
  .composite([
    { input: smallIcons[0], left: 8, top: 10 },
    { input: smallIcons[1], left: 144, top: 10 },
  ])
  .png()
  .toFile(`${output}/small-icons.png`);

const results = [];
for (const [engine, browserType] of [
  ["chromium", chromium],
  ["webkit", webkit],
]) {
  const browser = await browserType.launch({ headless: true });
  for (const [screen, viewport] of [
    ["desktop", { width: 1440, height: 900 }],
    ["mobile", { width: 390, height: 844 }],
  ]) {
    const errors = [];
    for (const path of ["/", "/discover", "/login", "/bundles", "/crews", "/about", "/brand-not-found"]) {
      const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
      page.on("pageerror", (error) => errors.push(`${path}: ${error.message}`));
      await page.goto(`${base}${path}`, { waitUntil: "load" });
      if (path === "/brand-not-found") {
        const notFound = page.locator(".not-found .wordmark img:visible");
        await notFound.waitFor({ state: "visible" });
        if ((await notFound.getAttribute("src")) !== "/brand/hobly-primary.svg")
          throw new Error(`${engine}/${screen}: 404 wordmark mismatch`);
        await page.screenshot({ path: `${output}/${engine}-${screen}-404.png`, animations: "disabled" });
        await page.close();
        continue;
      }
      await page.locator(".header .wordmark img:visible").first().waitFor({ state: "visible" });
      const logos = await page.locator(".site:visible .header .wordmark img, .site:visible .footer-top .wordmark img").evaluateAll((images) =>
        images.map((img) => ({
          src: new URL(img.src).pathname,
          loaded: img.complete && img.naturalWidth > 0,
          width: Math.round(img.getBoundingClientRect().width),
        })),
      );
      if (logos.length !== 2 || logos.some((logo, index) => !logo.loaded || logo.src !== (path === "/" && index === 0 ? "/brand/hobly-cream.svg" : "/brand/hobly-primary.svg"))) {
        throw new Error(`${engine}/${screen}${path}: incorrect header/footer logo ${JSON.stringify(logos)}`);
      }
      if (logos[0].width < 100) throw new Error(`${engine}/${screen}${path}: wordmark below 100px ${JSON.stringify(logos)}`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (overflow > 1) throw new Error(`${engine}/${screen}${path}: horizontal overflow ${overflow}px`);
      if (path === "/") {
        const heroLogo = page.locator(".site:visible .hero-brand img");
        if ((await heroLogo.getAttribute("src")) !== "/brand/hobly-cream.svg")
          throw new Error(`${engine}/${screen}: hero wordmark mismatch`);
        const links = await page.locator("head link[rel='icon'], head link[rel='apple-touch-icon']").evaluateAll((nodes) => nodes.map((node) => new URL(node.href).pathname));
        for (const required of ["/favicon.svg", "/favicon.ico", "/icons/icon-32.png", "/icons/apple-touch-icon.png"])
          if (!links.includes(required)) throw new Error(`${engine}/${screen}: missing head icon ${required}`);
        const preview = await page.locator("head meta[property='og:image']").getAttribute("content");
        if (!preview?.endsWith("/brand/preview.png"))
          throw new Error(`${engine}/${screen}: social preview mismatch`);
        await page.screenshot({ path: `${output}/${engine}-${screen}-home.png`, animations: "disabled" });
        if (engine === "chromium" && screen === "desktop") {
          const wordmark = page.locator(".site:visible .header .wordmark");
          await wordmark.evaluate((element) => { element.style.width = "100px"; });
          await wordmark.screenshot({ path: `${output}/wordmark-100.png` });
        }
      }
      if (path === "/login")
        await page.screenshot({ path: `${output}/${engine}-${screen}-login.png`, animations: "disabled" });
      await page.close();
    }
    if (errors.length) throw new Error(`${engine}/${screen}: ${errors.join("; ")}`);
    results.push({ engine, screen, routes: 7, errors, overflow: false });
  }
  await browser.close();
}

await writeFile(`${output}/checks.json`, JSON.stringify({ manifest, results }, null, 2));
console.log(JSON.stringify(results, null, 2));
