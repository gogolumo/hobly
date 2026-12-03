import { chromium, webkit } from "playwright";
import { writeFile, mkdir } from "node:fs/promises";
const out = "docs/business-plan";
await mkdir(out, { recursive: true });
await mkdir(out + "/figures", { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  reducedMotion: "reduce",
});
const errors = [];let offlinePhase=false;const expectedOfflineErrors=[];
const failed = [];
page.on("pageerror", (e) => errors.push(e.message));page.on("console",m=>{if(m.type()==="error")(offlinePhase?expectedOfflineErrors:errors).push("console: "+m.text())});
page.on("requestfailed", (r) => {
  if (!r.failure()?.errorText.includes("ABORTED"))
    (offlinePhase?expectedOfflineErrors:failed).push({ url: r.url(), error: r.failure()?.errorText });
});
const screenshots = [
  ["home-desktop", "/", 1440, 900],
  ["home-mobile", "/", 390, 844],
  ["discover", "/discover", 1440, 900],
  ["first-try-card", "/activities/pottery", 1440, 900],
  ["bundle-builder", "/bundles/build", 1440, 900],
  ["crews", "/crews", 1440, 900],
];
for (const [name, url, width, height] of screenshots) {
  await page.setViewportSize({ width, height });
  await page.goto("http://localhost:3000" + url);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
  await page.screenshot({
    path: `${out}/figures/${name}.png`,
    fullPage: false,
  });
  console.log("Captured", name);
}
const viewports = [];
for (const [width, height] of [
  [1440, 900],
  [1280, 800],
  [768, 1024],
  [430, 932],
  [390, 844],
  [360, 800],
]) {
  await page.setViewportSize({ width, height });
  await page.goto("http://localhost:3000");
  await page.waitForLoadState("networkidle");
  const result = await page.evaluate(() => ({
    width: innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    brokenImages: [...document.images]
      .filter((i) => !i.complete || !i.naturalWidth)
      .map((i) => i.src),
    sectionOrder: [...document.querySelector(".home-sections").children].map(
      (n) => n.className,
    ),
    ctaCount: [...document.querySelectorAll(".hero-ctas a")].filter(
      (e) => e.getBoundingClientRect().bottom < innerHeight,
    ).length,
  }));
  viewports.push({ viewport: `${width} × ${height}`, ...result });
}
await page.setViewportSize({width:360,height:800});await page.goto("http://localhost:3000");await page.waitForLoadState("networkidle");await page.addStyleTag({content:".hero-copy h1{font-size:86px}.hero-copy p{font-size:20px}.hero-ctas .button{font-size:22px;min-height:64px}"});const largeText=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,textWithinHero:document.querySelector(".hero-ctas").getBoundingClientRect().bottom<=document.querySelector(".hero").getBoundingClientRect().bottom}));await page.screenshot({path:`${out}/home-mobile-large-text.png`,fullPage:true});
const routes = [
  "/",
  "/discover",
  "/discover/art",
  "/search?q=pasta",
  "/activities/pottery",
  "/bundles",
  "/bundles/build",
  "/crews",
  "/crews/creative",
  "/crews/create",
  "/checkout",
  "/bookings",
  "/favorites",
  "/login",
  "/register",
  "/profile",
  "/providers",
  "/provider/dashboard",
  "/admin",
  "/about",
  "/help",
  "/privacy",
  "/terms",
  "/contact",
];
const routeResults = [];
for (const url of routes) {
  const response = await page.goto("http://localhost:3000" + url);
  await page.waitForLoadState("networkidle");
  routeResults.push({
    route: url,
    status: response.status(),
    h1: await page.locator("h1,h2").first().innerText(),
  });
}
await page.goto("http://localhost:3000");
await page.waitForFunction(() => navigator.serviceWorker.controller);
offlinePhase=true;await page.context().setOffline(true);
await page.goto("http://localhost:3000/discover");
const offline = await page.locator("h1").innerText();
await page.context().setOffline(false);
await browser.close();
const wb = await webkit.launch();
const wp = await wb.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  deviceScaleFactor: 2,
  reducedMotion: "reduce",
});
await wp.goto("http://localhost:3000");
await wp.waitForLoadState("networkidle");
await wp.screenshot({ path: `${out}/home-webkit-mobile.png`, fullPage: true });
const webkitOverflow = await wp.evaluate(
  () => document.documentElement.scrollWidth > innerWidth,
);
await wb.close();
const report = {
  capturedAt: new Date().toISOString(),
  viewports,
  routes: routeResults,
  pageErrors: errors,expectedOfflineErrors,
  failedRequests: failed,
  offlineFallback: offline,
  webkitMobileOverflow: webkitOverflow,largeTextAt360:largeText,
};
await writeFile(`${out}/browser-checks.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (
  errors.length ||
  viewports.some((v) => v.scrollWidth > v.width || v.brokenImages.length)
)
  process.exitCode = 1;
