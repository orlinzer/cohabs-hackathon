import assert from "node:assert/strict";
import test from "node:test";
import {
  ALFRED_PROMPT_ROWS,
  buildCohabsChatThreads,
  COHABS_APP_NOTIFICATIONS,
  COHABS_FEEDBACK_ITEMS,
  COHABS_INTEREST_CATEGORIES,
  COHABS_LANGUAGES,
  COHABS_MILESTONE_GROUPS,
  DEFAULT_HOTSPOTS,
  getHouseStayMockDetails,
  TOTAL_MILESTONE_BADGES,
} from "./cohabs-profile-catalog.ts";

test("cohabs-profile-catalog exports complete languages, interest groups, hotspots, 24 milestones, feedback & stay mockups", () => {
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

  const pendingFeedback = COHABS_FEEDBACK_ITEMS.filter(
    (item) => item.defaultStatus === "pending",
  );
  assert.equal(pendingFeedback.length, 2);

  const stay = getHouseStayMockDetails(
    {
      id: "chatelain-50",
      name: "Cohabs Chatelain 50",
      neighborhood: "Ixelles",
      city: "Brussels",
      avgRentEur: 1644,
    },
    { room: "Room 4" },
  );
  assert.equal(stay.houseShort, "Chatelain 50");
  assert.equal(stay.roomLabel, "Room # 4");
  assert.equal(stay.amountOwingEur, 1644);
  assert.equal(stay.paymentMethod, "Bank transfer");

  assert.equal(COHABS_APP_NOTIFICATIONS.length, 6);
  assert.equal(
    COHABS_APP_NOTIFICATIONS.filter((n) => n.kind === "event").length,
    2,
  );
  assert.equal(ALFRED_PROMPT_ROWS.length, 3);
  assert.equal(ALFRED_PROMPT_ROWS[0][0], "Which events am I attending?");

  const threads = buildCohabsChatThreads({
    houseShort: "Chatelain 50",
    housemateNames: ["Airin Rezgi", "Maher Bsaibes"],
  });
  assert.equal(threads.length, 7);
  assert.equal(threads.filter((t) => t.inAllTab).length, 4);
  assert.equal(threads.filter((t) => t.category === "Clubs").length, 2);
  assert.equal(threads.filter((t) => t.category === "Events").length, 4);
  const hackathon = threads.find((t) => t.id === "thread-hackathon");
  assert.ok(hackathon);
  assert.equal(hackathon.messages.length, 3);
  const houseThread = threads.find((t) => t.id === "thread-house");
  assert.equal(houseThread?.title, "Chatelain 50");
  assert.match(houseThread?.preview ?? "", /Airin Rezgi and Maher Bsaibes/);
});
