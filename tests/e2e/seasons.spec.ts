import { expect, test } from "@playwright/test";

const campaigns = [
  ["christmas", "Cold days. Warm hobbies.", "/discover"],
  ["new-year", "A first try for a fresh start.", "/discover"],
  ["better-together", "Better together.", "/crews"],
  ["spring", "Step into something new.", "/discover"],
  ["summer", "Make the day yours.", "/discover"],
] as const;

test("season preview renders real activities and its primary action", async ({
  page,
}) => {
  for (const [id, title, href] of campaigns) {
    await page.goto(`/?seasonPreview=${id}`);
    await expect(page.locator(".home")).toHaveAttribute("data-season", id);
    await expect(
      page.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    await expect(page.locator(".seasonal-activity")).not.toHaveCount(0);
    await expect(page.locator(".hero-ctas a").first()).toHaveAttribute(
      "href",
      href,
    );
    await expect(page.locator(".seasonal-promo")).toContainText(
      id === "better-together" ? "Find your people" : "€39.99",
    );
    await expect(page.locator(".hero-person")).toHaveJSProperty(
      "complete",
      true,
    );
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      )
      .toBe(0);
  }
});

test("Classic setting persists, preview is temporary, and bag state survives", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem(
      "hobly-cart",
      JSON.stringify({
        kind: "single",
        items: [{ activityId: "pottery", sessionId: "pottery-0" }],
      }),
    ),
  );
  await page.reload();
  await expect(
    page.getByRole("button", { name: /Open bag, 1 visits/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("button", { name: "Classic" }).click();
  await expect(page.locator(".home")).toHaveAttribute("data-season", "default");
  await page.reload();
  await expect(page.locator(".home")).toHaveAttribute("data-season", "default");
  await page.goto("/?seasonPreview=spring");
  await expect(page.locator(".home")).toHaveAttribute("data-season", "spring");
  await page.goto("/");
  await expect(page.locator(".home")).toHaveAttribute("data-season", "default");
  await expect(
    page.getByRole("button", { name: /Open bag, 1 visits/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("button", { name: "Automatic" }).click();
  await expect(page.locator(".home")).toHaveAttribute(
    "data-season",
    "christmas",
  );
});

test("invalid preview is unavailable", async ({ page }) => {
  await page.goto("/?seasonPreview=halloween");
  await expect(
    page.getByRole("heading", { name: /There’s still plenty/ }),
  ).toBeVisible();
  await expect(page.locator(".home")).toHaveCount(0);
});

test("an open home updates at Brussels midnight and when the tab becomes visible", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2027-01-07T22:59:30Z") });
  await page.goto("/");
  await expect(page.locator(".home")).toHaveAttribute(
    "data-season",
    "christmas",
  );
  await page.clock.fastForward("00:00:31");
  await expect(page.locator(".home")).toHaveAttribute(
    "data-season",
    "new-year",
  );
  await page.clock.setFixedTime(new Date("2027-02-01T00:00:00Z"));
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange")),
  );
  await expect(page.locator(".home")).toHaveAttribute("data-season", "default");
});
