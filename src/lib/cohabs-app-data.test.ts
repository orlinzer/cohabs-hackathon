import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  computeProfileCompletionPct,
  deriveHouseStats,
  deriveHouseTickets,
  getCityClubs,
  getShortHouseName,
} from "./cohabs-app-data.ts";
import type { CommunityMember } from "./community-types.ts";

function makeMember(id: string, overrides?: Partial<CommunityMember>): CommunityMember {
  return {
    id,
    houseId: "flagey-10",
    name: `Member ${id}`,
    room: "Room 1",
    avatarInitials: "M1",
    dietary: "none",
    isAwayThisWeek: false,
    interests: ["Cooking", "Running"],
    wantToTry: ["Padel"],
    availability: ["fri_eve", "sat_morn"],
    groupSizePref: "small",
    job: "Product",
    nationality: "Belgian",
    bio: "",
    isHouseAmbassador: false,
    openToCrossHouse: true,
    optedInThisWeekend: true,
    weekendNote: "",
    socialScope: "city",
    ...overrides,
  };
}

describe("cohabs-app-data helpers", () => {
  it("strips Cohabs prefix cleanly in getShortHouseName", () => {
    assert.equal(getShortHouseName("Cohabs Flagey 10"), "Flagey 10");
    assert.equal(getShortHouseName("Chatelain 50"), "Chatelain 50");
  });

  it("returns city-specific clubs and falls back cleanly for unknown cities", () => {
    const bru = getCityClubs("Brussels");
    assert.ok(bru.some((c) => c.name.includes("Run Club")));
    const par = getCityClubs("Paris");
    assert.ok(par.some((c) => c.name === "Cooking Lab"));
    const fallback = getCityClubs("Atlantis");
    assert.equal(fallback.length, bru.length);
  });

  it("derives house stats, tickets, and profile completion accurately", () => {
    const members = [
      makeMember("1", {
        nationality: "French",
        interests: ["Cooking", "Travel"],
        birthDate: "1998-05-14",
      }),
      makeMember("2", {
        nationality: "Spanish",
        interests: ["Cooking", "Books"],
        birthDate: "1996-11-02",
      }),
    ];
    const stats = deriveHouseStats("flagey-10", members);
    assert.equal(stats.averageAge, 29);
    assert.equal(stats.topInterests[0].label, "Cooking");
    assert.equal(stats.upcomingBirthdays.length, 2);
    assert.equal(stats.upcomingBirthdays[0].dateLabel, "14 May");

    const tickets = deriveHouseTickets("Cohabs Chatelain 50");
    assert.equal(tickets.length, 2);
    assert.ok(tickets[1].title.includes("Chatelain 50"));

    const full = computeProfileCompletionPct(
      makeMember("full", { dietary: "vegetarian" }),
    );
    assert.equal(full, 100);
    const minimal = computeProfileCompletionPct(
      makeMember("3", {
        interests: [],
        wantToTry: [],
        availability: [],
        optedInThisWeekend: false,
        dietary: "none",
        preferredTimeWindow: "",
      }),
    );
    assert.equal(minimal, 25);
  });
});
