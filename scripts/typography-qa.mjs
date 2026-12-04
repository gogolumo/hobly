import { chromium, webkit } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";

const phase = process.argv[2];
if (!["before", "after"].includes(phase)) {
  throw new Error("Use: node scripts/typography-qa.mjs before|after");
}
const baseURL = process.env.HOBLY_BASE_URL || "http://localhost:3000";
const output = `artifacts/typography/${phase}`;
await mkdir(output, { recursive: true });
const routes = [
  "/", "/discover", "/discover/art", "/search", "/activities/pottery",
  "/bundles", "/bundles/build", "/crews", "/crews/creative",
  "/crews/create", "/checkout", "/bookings", "/favorites", "/login",
  "/register", "/profile", "/providers", "/provider/dashboard",
  "/admin", "/about", "/help", "/privacy", "/terms", "/contact",
];
const widths = phase === "before" ? [390, 1440] : [360, 390, 430, 768, 1024, 1440, 1920];
const screenshots = new Map([
  ["/", "home"], ["/discover", "discover"], ["/bundles/build", "builder"],
  ["/profile", "profile"], ["/about", "about"], ["/login", "auth"],
]);
const reports = [];
for (const [browserName, browserType] of [["chromium", chromium], ["webkit", webkit]]) {
  if (phase === "before" && browserName === "webkit") continue;
  const browser = await browserType.launch();
  const page = await browser.newPage({ reducedMotion: "reduce", deviceScaleFactor: 1 });
  for (const width of widths) {
    await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
    for (const route of routes) {
      if (phase === "before" && !screenshots.has(route)) continue;
      const response = await page.goto(baseURL + route, { waitUntil: "domcontentloaded" });
      await page.locator(".brand-loading").waitFor({ state: "detached", timeout: 15000 });
      await page.evaluate(() => document.fonts.ready);
      const result = await page.evaluate(() => {
        const bounds = (element) => element.getBoundingClientRect();
        const clipped = [...document.querySelectorAll("h1,h2,h3,h4,button,a,label")]
          .filter((element) => {
            if (!element.textContent?.trim() || !element.getClientRects().length) return false;
            if (element.matches("a") && element.children.length > 0) return false;
            const rect = bounds(element);
            const style = getComputedStyle(element);
            return rect.width > 0 && rect.height > 0 &&
              (style.overflow === "hidden" || style.textOverflow === "ellipsis") &&
              (element.scrollWidth > element.clientWidth + 3 || element.scrollHeight > element.clientHeight + 3);
          })
          .slice(0, 8).map((element) => ({ text: element.textContent.trim().slice(0, 70), className: element.className }));
        const heading = document.querySelector("h1,h2");
        return {
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
          scrollWidth: document.documentElement.scrollWidth,
          heading: heading?.textContent?.trim().slice(0, 80) || "",
          headingFont: heading ? getComputedStyle(heading).fontFamily : "",
          bodyFont: getComputedStyle(document.body).fontFamily,
          displayFontLoaded: document.fonts.check('700 24px "Bricolage Grotesque"'),
          bodyFontLoaded: document.fonts.check('400 14px "DM Sans"'),
          clipped,
        };
      });
      reports.push({ browser: browserName, width, route, status: response?.status(), ...result });
      if (screenshots.has(route) && [390, 1440].includes(width) && browserName === "chromium") {
        await page.screenshot({ path: `${output}/${screenshots.get(route)}-${width}.png`, fullPage: false, animations: "disabled" });
      }
    }
    console.log(`${phase}: ${browserName} ${width}px checked`);
  }
  if (phase === "after") {
    for (const [role, route] of [["customer", "/profile"], ["provider", "/provider/dashboard"], ["admin", "/admin"]]) {
      const context = await browser.newContext({ reducedMotion: "reduce", deviceScaleFactor: 1 });
      const login = await context.request.post(`${baseURL}/api/action`, { data: { action: "demoLogin", input: { id: role } } });
      if (!login.ok()) throw new Error(`${role} demo login failed: ${login.status()}`);
      const authenticated = await context.newPage();
      for (const width of [390, 1440]) {
        await authenticated.setViewportSize({ width, height: width < 600 ? 844 : 900 });
        const response = await authenticated.goto(baseURL + route, { waitUntil: "domcontentloaded" });
        await authenticated.locator(".brand-loading").waitFor({ state: "detached", timeout: 15000 });
        await authenticated.evaluate(() => document.fonts.ready);
        const result = await authenticated.evaluate(() => {
          const heading = document.querySelector("h1,h2");
          return {
            overflow: document.documentElement.scrollWidth > innerWidth + 1,
            scrollWidth: document.documentElement.scrollWidth,
            heading: heading?.textContent?.trim().slice(0, 80) || "",
            headingFont: heading ? getComputedStyle(heading).fontFamily : "",
            bodyFont: getComputedStyle(document.body).fontFamily,
            clipped: [],
          };
        });
        reports.push({ browser: browserName, width, route: `${route} (as ${role})`, status: response?.status(), ...result });
        if (browserName === "chromium") {
          await authenticated.screenshot({ path: `${output}/${role}-${width}.png`, fullPage: false, animations: "disabled" });
        }
      }
      await context.close();
    }
  }
  await browser.close();
}
await writeFile(`${output}/report.json`, JSON.stringify(reports, null, 2));
const issues = reports.filter((item) => item.overflow || item.clipped.length || item.status >= 400);
console.log(JSON.stringify({ checked: reports.length, issues }, null, 2));
if (phase === "after" && issues.length) process.exitCode = 1;
