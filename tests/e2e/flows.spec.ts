import { test, expect } from "@playwright/test";
test("homepage, search dialog and responsive category links work", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Turn curiosity into a hobby." }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Search hobbies", exact: true })
    .click();
  await page.getByRole("searchbox").fill("pasta");
  await page.getByRole("button", { name: "Submit search" }).click();
  await expect(page).toHaveURL(/search\?q=pasta/);
  await expect(
    page.getByRole("heading", { name: "Fresh pasta, made by you" }),
  ).toBeVisible();
});
test("first try → checkout → confirmation → reload → cancellation", async ({
  page,
}) => {
  await page.request.post("/api/action", {
    data: { action: "demoLogin", input: { id: "customer" } },
  });
  await page.goto("/activities/pottery");
  await expect(
    page.getByRole("heading", { name: "Your First-Try Card" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Make it a first try" }).click();
  await page.getByRole("link", { name: "Continue to checkout" }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Confirm demo booking" }).click();
  await expect(
    page.getByRole("heading", { name: "Booking confirmed." }),
  ).toBeVisible();
  await page
    .locator(".confirmation")
    .getByRole("link", { name: "My bookings" })
    .click();
  await expect(page).toHaveURL(/bookings/);
  await page.reload();
  await expect(page.locator(".order-card")).not.toHaveCount(0);
  await page
    .locator(".order-card")
    .filter({ has: page.getByRole("button", { name: "Cancel booking" }) })
    .first()
    .getByRole("button", { name: "Cancel booking" })
    .click();
  await page
    .getByRole("button", { name: "Yes, cancel this demo booking" })
    .click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(page.getByText("cancelled · Demo").first()).toBeVisible();
});
test("Discovery and Extended bundles keep the correct visit counts", async ({
  page,
}) => {
  await page.request.post("/api/action", {
    data: { action: "demoLogin", input: { id: "customer" } },
  });
  for (const kind of ["discovery", "extended"]) {
    await page.goto("/bundles/build?kind=" + kind);
    const titles = ["Pottery", "Pasta making", "Guitar"];
    for (const title of titles) {
      const card = page.locator(".builder-card").filter({
        has: page.getByRole("heading", { name: title, exact: true }),
      });
      await card.getByRole("button", { name: "Add to bundle" }).click();
      const dialog = page.getByRole("dialog");
      if (kind === "discovery") await dialog.getByRole("radio").first().check();
      else {
        await dialog.getByRole("checkbox").nth(0).check();
        await dialog.getByRole("checkbox").nth(1).check();
      }
      await dialog.getByRole("button", { name: "Save dates" }).click();
    }
    await expect(
      page
        .locator(".builder-mobile-progress strong, .bundle-progress h2")
        .filter({ visible: true })
        .first(),
    ).toContainText("3 / 3");
    await page
      .locator(
        (page.viewportSize()?.width || 0) < 700
          ? ".builder-mobile-progress"
          : ".bundle-progress",
      )
      .getByRole("button", {
        name:
          (page.viewportSize()?.width || 0) < 700
            ? "Checkout"
            : "Continue to checkout",
      })
      .click();
    await expect(page.locator(".cart-item")).toHaveCount(
      kind === "discovery" ? 3 : 6,
    );
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Confirm demo booking" }).click();
    await expect(
      page.getByRole("heading", { name: "Booking confirmed." }),
    ).toBeVisible();
    await page.goto("/bookings");
    const order = page.locator(".order-card").first();
    await order.getByRole("button", { name: "Cancel booking" }).click();
    await page
      .getByRole("button", { name: "Yes, cancel this demo booking" })
      .click();
  }
});
test("bundle draft survives reload and tariff changes, and caps selection at three", async ({
  page,
}) => {
  await page.goto("/bundles/build");
  const card = (name: string) =>
    page.locator(".builder-card").filter({
      has: page.getByRole("heading", { name, exact: true }),
    });
  for (const name of ["Pottery", "Pasta making", "Guitar"]) {
    await card(name).getByRole("button", { name: "Add to bundle" }).click();
    await page.getByRole("dialog").getByRole("radio").first().check();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Save dates" })
      .click();
  }
  await expect(page.locator(".bundle-progress h2")).toContainText(
    "3 / 3 activities",
  );
  await expect(
    card("Dance").getByRole("button", { name: "Bundle full" }),
  ).toBeDisabled();
  await card("Pottery").getByRole("button", { name: "Change dates" }).click();
  await page.getByRole("dialog").getByRole("radio").nth(1).check();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Save dates" })
    .click();
  await page.reload();
  await expect(page.locator(".bundle-progress h2")).toContainText(
    "3 / 3 activities",
  );
  await page
    .getByRole("button", { name: /Extended Two sessions per activity/ })
    .click();
  await expect(page.locator(".bundle-progress h2")).toContainText(
    "0 / 3 activities",
  );
  await page
    .getByRole("button", { name: /Discovery One session per activity/ })
    .click();
  await expect(page.locator(".bundle-progress h2")).toContainText(
    "3 / 3 activities",
  );
  if ((page.viewportSize()?.width || 0) < 700)
    await page.locator(".builder-mobile-summary-toggle").click();
  await page
    .locator(
      (page.viewportSize()?.width || 0) < 700
        ? ".builder-mobile-tray"
        : ".bundle-progress",
    )
    .getByRole("button", { name: "Remove Pottery" })
    .click();
  await expect(page.locator(".bundle-progress h2")).toContainText(
    "2 / 3 activities",
  );
  await expect(
    card("Dance").getByRole("button", { name: "Add to bundle" }),
  ).toBeEnabled();
  if ((page.viewportSize()?.width || 0) < 700)
    await expect(page.locator(".builder-mobile-progress")).toBeVisible();
});
test("builder search and category browsing keep the catalog understandable", async ({
  page,
}) => {
  await page.goto("/bundles/build");
  await page
    .getByRole("searchbox", { name: "Search bundle activities" })
    .fill("pasta");
  await expect(page.locator(".builder-card")).toHaveCount(1);
  await expect(page.locator(".builder-card h3")).toHaveText("Pasta making");
  await page.getByRole("button", { name: "Clear search" }).click();
  await page
    .locator(".builder-categories")
    .getByRole("button", { name: "Crafts & DIY" })
    .click();
  await expect(page.locator(".builder-card")).toHaveCount(1);
  await expect(page.locator(".builder-card h3")).toHaveText("Crochet");
  await page
    .getByRole("searchbox", { name: "Search bundle activities" })
    .fill("pasta");
  await expect(
    page.getByRole("heading", { name: "No matching activities" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Show all activities" }).click();
  await expect(page.locator(".builder-card")).toHaveCount(12);
});
test("builder discards stale activity and session drafts", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "hobly-bundle-draft-discovery",
      JSON.stringify({
        missing: ["missing-date"],
        pottery: ["missing-date"],
      }),
    );
  });
  await page.goto("/bundles/build");
  await expect(page.locator(".bundle-progress h2")).toContainText(
    "0 / 3 activities",
  );
  await expect(
    page
      .locator(
        (page.viewportSize()?.width || 0) < 700
          ? ".builder-mobile-progress"
          : ".bundle-progress",
      )
      .getByRole("button", {
        name:
          (page.viewportSize()?.width || 0) < 700
            ? "Checkout"
            : "Continue to checkout",
      }),
  ).toBeDisabled();
});
test("underage direct requests fail, adult membership persists and reports reach moderation", async ({
  page,
}) => {
  await page.request.post("/api/action", {
    data: { action: "demoLogin", input: { id: "under18" } },
  });
  const direct = await page.request.post("/api/action", {
    data: { action: "crewJoin", input: { id: "creative" } },
  });
  expect(direct.status()).toBe(400);
  await page.goto("/crews/creative");
  await page.getByRole("button", { name: "Join this crew · 18+" }).click();
  await expect(page.locator(".inline-error")).toContainText("18+");
  await page.request.post("/api/action", {
    data: { action: "demoLogin", input: { id: "customer" } },
  });
  await page.reload();
  await page.getByRole("button", { name: "Join this crew · 18+" }).click();
  await expect(
    page.getByRole("button", { name: "Leave this crew" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Leave this crew" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Leave this crew" }).click();
  await page.getByRole("button", { name: "Report this crew" }).click();
  await page
    .getByRole("textbox")
    .fill("This is a demo report for the moderation workflow.");
  await page.getByRole("button", { name: "Send report" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
});
test("favourites, profile login and logout persist correctly", async ({
  page,
}) => {
  await page.goto("/login");
  await page.locator(".demo-profiles summary").click();
  await page.getByRole("button", { name: "Alex Customer · 18+" }).click();
  await expect(
    page.getByRole("heading", { name: "Hello, Alex." }),
  ).toBeVisible();
  await page.goto("/discover");
  const saved = page.getByRole("button", {
    name: "Unsave Pottery",
    exact: true,
  });
  if (await saved.count()) await saved.click();
  await page.getByRole("button", { name: "Save Pottery", exact: true }).click();
  await page.goto("/favorites");
  await expect(
    page.getByRole("heading", { name: "Shape your first pottery bowl" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Shape your first pottery bowl" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Unsave Pottery", exact: true })
    .click();
  await page.goto("/profile");
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/profile");
  await expect(
    page.getByRole("heading", { name: "Sign in to continue." }),
  ).toBeVisible();
});
test("Hobly story and account shortcuts lead to the right places", async ({
  page,
}) => {
  await page.request.post("/api/action", {
    data: { action: "demoLogin", input: { id: "customer" } },
  });
  await page.goto("/about");
  await expect(page.getByRole("heading", { name: /More doing/ })).toBeVisible();
  await page.getByRole("link", { name: "Find your first try" }).click();
  await expect(page).toHaveURL(/\/discover$/);
  await page.goto("/");
  await page.locator(".how-card").first().click();
  await expect(page).toHaveURL(/\/discover$/);
  await page.goto("/profile");
  await page
    .locator(".profile-nav")
    .getByRole("link", { name: /Saved hobbies/ })
    .click();
  await expect(page).toHaveURL(/\/favorites$/);
});
test("filters roundtrip in URL, empty states, dialogs and 404 work", async ({
  page,
}) => {
  await page.goto("/discover?language=Dutch&price=1000");
  await expect(
    page.getByText("No experiences match those filters.", { exact: false }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Explore all hobbies" }).click();
  await expect(page.locator(".activity-card")).toHaveCount(12);
  await page
    .getByRole("button", { name: "Search hobbies", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(
    page.getByRole("button", { name: "Search hobbies", exact: true }),
  ).toBeFocused();
  await page.goto("/a-little-wrong-turn");
  await expect(
    page.getByRole("heading", { name: "There’s still plenty to discover." }),
  ).toBeVisible();
});
test("provider isolation and administrator audit are enforced through API", async ({
  page,
}) => {
  await page.request.post("/api/action", {
    data: { action: "demoLogin", input: { id: "provider" } },
  });
  const denied = await page.request.post("/api/action", {
    data: {
      action: "providerActivity",
      input: {
        id: "pottery",
        title: "An unauthorized update",
        price: 1800,
        capacity: 8,
      },
    },
  });
  expect(denied.status()).toBe(400);
  await page.goto("/provider/dashboard");
  await expect(
    page.getByRole("heading", { name: "Business overview" }),
  ).toBeVisible();
  await page.request.post("/api/action", {
    data: { action: "demoLogin", input: { id: "admin" } },
  });
  const verify = await page.request.post("/api/action", {
    data: { action: "adminProvider", input: { id: "provider" } },
  });
  expect(verify.ok()).toBeTruthy();
  await page.goto("/admin");
  await page.getByRole("button", { name: "Audit", exact: true }).click();
  await expect(
    page.getByText("adminProvider", { exact: true }).first(),
  ).toBeVisible();
});
