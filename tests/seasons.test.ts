import assert from "node:assert/strict";
import test from "node:test";
import {
  automaticSeason,
  brusselsDate,
  isSeasonId,
  nextBrusselsMidnight,
  parseSeasonMode,
  resolveSeason,
  seasonalActivities,
  type SeasonId,
} from "../src/lib/seasons";
import { seed } from "../src/lib/seed";
import { snapshot } from "../src/lib/service";
import { fromBrussels } from "../src/lib/time";

const at = (iso: string) => new Date(iso);

test("each Brussels calendar boundary includes its start and excludes its end", () => {
  const boundaries: [string, SeasonId, SeasonId][] = [
    ["2026-01-08", "christmas", "new-year"],
    ["2026-02-01", "new-year", "default"],
    ["2026-02-07", "default", "better-together"],
    ["2026-02-15", "better-together", "default"],
    ["2026-03-01", "default", "spring"],
    ["2026-06-01", "spring", "summer"],
    ["2026-09-01", "summer", "default"],
    ["2026-12-01", "default", "christmas"],
    ["2027-01-08", "christmas", "new-year"],
  ];
  for (const [day, before, after] of boundaries) {
    const midnight = new Date(fromBrussels(`${day}T00:00`)).getTime();
    assert.equal(
      automaticSeason(new Date(midnight - 1)),
      before,
      `before ${day}`,
    );
    assert.equal(automaticSeason(new Date(midnight)), after, `at ${day}`);
  }
});

test("leap day and summer/winter clock changes use Brussels dates", () => {
  assert.equal(automaticSeason(at("2028-02-29T12:00:00Z")), "default");
  assert.equal(automaticSeason(at("2028-03-01T00:00:00Z")), "spring");
  assert.equal(brusselsDate(at("2026-03-29T00:30:00Z")), "2026-03-29");
  assert.equal(brusselsDate(at("2026-10-25T01:30:00Z")), "2026-10-25");
  assert.equal(
    nextBrusselsMidnight(at("2026-03-28T12:00:00Z")),
    at("2026-03-28T23:00:00Z").getTime(),
  );
  assert.equal(
    nextBrusselsMidnight(at("2026-10-24T12:00:00Z")),
    at("2026-10-24T22:00:00Z").getTime(),
  );
});

test("Classic, disabled entries and invalid settings resolve safely", () => {
  assert.equal(parseSeasonMode(undefined), "automatic");
  assert.equal(parseSeasonMode("Seasonal"), "automatic");
  assert.equal(parseSeasonMode("surprise"), "automatic");
  assert.equal(parseSeasonMode("Classic"), "classic");
  assert.equal(resolveSeason(at("2026-12-04T12:00:00Z"), "classic"), "default");
  assert.equal(
    automaticSeason(at("2026-12-04T12:00:00Z"), new Set(["christmas"])),
    "default",
  );
  assert.equal(isSeasonId("christmas"), true);
  assert.equal(isSeasonId("halloween"), false);
});

test("seasonal selections only contain published activities with available future sessions", () => {
  const now = at("2026-12-04T12:00:00Z");
  const state = snapshot(seed(now), null);
  const selected = seasonalActivities(state, "christmas", now);
  assert.deepEqual(
    selected.map((a) => a.id),
    ["pottery", "pasta", "crochet", "photography", "boardgames"],
  );
  state.activities.find((a) => a.id === "pottery")!.status = "hidden";
  assert.equal(
    seasonalActivities(state, "christmas", now).some((a) => a.id === "pottery"),
    false,
  );
});
