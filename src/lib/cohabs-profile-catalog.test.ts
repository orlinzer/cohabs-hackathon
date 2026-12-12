import assert from "node:assert/strict";
import test from "node:test";
import {
  COHABS_INTEREST_CATEGORIES,
  COHABS_LANGUAGES,
  COHABS_MILESTONE_GROUPS,
  DEFAULT_HOTSPOTS,
  TOTAL_MILESTONE_BADGES,
} from "./cohabs-profile-catalog.ts";

test("cohabs-profile-catalog exports complete languages, interest groups, hotspots, and 24 milestones", () => {
  assert.ok(COHABS_LANGUAGES.length >= 20);
  assert.ok(COHABS_LANGUAGES.some((l) => l.id === "English" && l.popular));

  assert.ok(COHABS_INTEREST_CATEGORIES.length >= 4);
  const allInterestIds = COHABS_INTEREST_CATEGORIES.flatMap((g) =>
    g.items.map((item) => item.id),
  );
  for (const required of ["Cooking", "Coffee", "Running", "Padel", "Board games"]) {
    assert.ok(
      allInterestIds.includes(required),
      `Missing core matching interest ${required}`,
    );
  }

  assert.equal(DEFAULT_HOTSPOTS.length, 4);
  assert.equal(COHABS_MILESTONE_GROUPS.length, 6);
  assert.equal(TOTAL_MILESTONE_BADGES, 24);
});
