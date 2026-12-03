import { test, expect } from "@playwright/test";
test("real HTTP competition for the last seat, idempotency, privacy and cancellation", async ({
  playwright,
}) => {
  const baseURL = process.env.HOBLY_BASE_URL || "http://localhost:3000";
  const a = await playwright.request.newContext({
      baseURL,
    }),
    b = await playwright.request.newContext({
      baseURL,
    });
  await a.post("/api/action", {
    data: { action: "demoLogin", input: { id: "customer" } },
  });
  await b.post("/api/action", {
    data: { action: "demoLogin", input: { id: "other" } },
  });
  const cart = {
      kind: "single",
      items: [{ activityId: "photography", sessionId: "photography-1" }],
    },
    keyA = crypto.randomUUID(),
    keyB = crypto.randomUUID();
  const results = await Promise.all([
    a.post("/api/action", {
      data: { action: "book", input: { cart, key: keyA } },
    }),
    b.post("/api/action", {
      data: { action: "book", input: { cart, key: keyB } },
    }),
  ]);
  expect(results.filter((r) => r.ok())).toHaveLength(1);
  const index = results[0].ok() ? 0 : 1,
    owner = index === 0 ? a : b,
    other = index === 0 ? b : a;
  const booking = (await results[index].json()).value;
  const repeat = await owner.post("/api/action", {
    data: { action: "book", input: { cart, key: index === 0 ? keyA : keyB } },
  });
  expect((await repeat.json()).value.id).toBe(booking.id);
  const foreign = await other.get("/api/state");
  expect(
    (await foreign.json()).bookings.some(
      (v: { id: string }) => v.id === booking.id,
    ),
  ).toBeFalsy();
  expect(
    (
      await other.post("/api/action", {
        data: { action: "cancel", input: { id: booking.id } },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await owner.post("/api/action", {
        data: { action: "cancel", input: { id: booking.id } },
      })
    ).ok(),
  ).toBeTruthy();
  await a.dispose();
  await b.dispose();
});
test("create a crew, enforce capacity and process a moderation report", async ({
  page,
}) => {
  await page.request.post("/api/action", {
    data: { action: "demoLogin", input: { id: "customer" } },
  });
  await page.goto("/crews/create");
  await page.getByLabel("Your crew’s name").fill("A little test company");
  await page
    .getByLabel("A little about your crew")
    .fill("A demo painting crew meeting at a public studio in Antwerp.");
  await page
    .getByLabel("When", { exact: true })
    .fill(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 16));
  await page.getByLabel("Group size").fill("2");
  await page.getByRole("button", { name: "Start something good" }).click();
  await expect(page).toHaveURL(/\/crews\/[a-f0-9-]{36}$/);
  const id = page.url().split("/").at(-1);
  await page.request.post("/api/action", {
    data: { action: "demoLogin", input: { id: "other" } },
  });
  expect(
    (
      await page.request.post("/api/action", {
        data: { action: "crewJoin", input: { id } },
      })
    ).ok(),
  ).toBeTruthy();
  await page.request.post("/api/action", {
    data: { action: "demoLogin", input: { id: "provider" } },
  });
  expect(
    (
      await page.request.post("/api/action", {
        data: { action: "crewJoin", input: { id } },
      })
    ).status(),
  ).toBe(400);
  await page.request.post("/api/action", {
    data: {
      action: "report",
      input: {
        id,
        reason: "A specific demo report to test administrator resolution.",
      },
    },
  });
  await page.request.post("/api/action", {
    data: { action: "demoLogin", input: { id: "admin" } },
  });
  const state = await (await page.request.get("/api/state")).json();
  const report = state.reports.find((r: { crewId: string }) => r.crewId === id);
  expect(report).toBeTruthy();
  const resolve = await page.request.post("/api/action", {
    data: { action: "adminReport", input: { id: report.id } },
  });
  expect(
    (await resolve.json()).state.audit.some(
      (a: { action: string; target: string }) =>
        a.action === "adminReport" && a.target === report.id,
    ),
  ).toBeTruthy();
});
test("registration creates a customer, CSRF is rejected, and demo payments stay disabled", async ({
  page,
}) => {
  await page.goto("/register");
  await page.getByLabel("Your name", { exact: true }).fill("Curious Tester");
  await page
    .getByLabel("Email address")
    .fill("tester-" + crypto.randomUUID() + "@example.com");
  await page
    .getByLabel("Password", { exact: true })
    .fill("a-little-test-password");
  await page.getByLabel("Date of birth").fill("2004-01-15");
  await page.getByRole("button", { name: "Start my little adventure" }).click();
  await expect(
    page.getByRole("heading", { name: "Hello, Curious Tester." }),
  ).toBeVisible();
  const state = await (await page.request.get("/api/state")).json();
  expect(state.user.role).toBe("customer");
  expect(state.user.passwordHash).toBeUndefined();
  const csrf = await page.request.post("/api/action", {
    headers: { Origin: "https://other.example" },
    data: { action: "favorite", input: { id: "pottery" } },
  });
  expect(csrf.status()).toBe(403);
  expect(
    (
      await page.request.post("/api/stripe/intent", {
        data: { bookingId: crypto.randomUUID() },
      })
    ).status(),
  ).toBe(503);
});
