import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  COHABS_PERKS_CATALOG,
  getPerkById,
  recommendPerksForMember,
} from "./cohabs-perks.ts";
import type { CommunityMember } from "./community-types.ts";

function makeMember(overrides?: Partial<CommunityMember>): CommunityMember {
  return {
    id: "m-test",
    houseId: "flagey-10",
    name: "Test Member",
    room: "Room 1",
    avatarInitials: "TM",
    dietary: "none",
    isAwayThisWeek: false,
    interests: ["Padel", "Coffee"],
    wantToTry: ["Padel", "Sourdough Baking"],
    availability: ["lunch_break", "sat_morn"],
    groupSizePref: "small",
    job: "Engineer",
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

describe("COHABS_PERKS_CATALOG & recommendPerksForMember", () => {
  it("contains all 22 real Cohabs perks with complete descriptions, terms, and Meetup templates", () => {
    assert.equal(COHABS_PERKS_CATALOG.length, 22);
    const ids = new Set(COHABS_PERKS_CATALOG.map((p) => p.id));
    assert.equal(ids.size, 22);

    for (const perk of COHABS_PERKS_CATALOG) {
      assert.ok(perk.name.length > 0);
      assert.ok(perk.offerHeadline.length > 5);
      assert.ok(perk.description.length > 30, `Description complete for ${perk.id}`);
      assert.ok(perk.offerTerms.length >= 2, `Offer terms complete for ${perk.id}`);
      assert.ok(perk.suggestedMeetup.title.length > 5);
      assert.ok(perk.suggestedMeetup.minParticipants >= 2);
      assert.ok(
        perk.suggestedMeetup.maxParticipants >= perk.suggestedMeetup.minParticipants,
      );
    }

    assert.equal(getPerkById("tero-padel")?.promoCode, undefined);
    assert.equal(getPerkById("swapfiets")?.promoCode, "COHAB30");
    assert.equal(getPerkById("buddy")?.promoCode, "COHABS");
  });

  it("ranks Tero Padel near the top for a Padel-interested resident free at lunch_break", () => {
    const recs = recommendPerksForMember(makeMember(), "Brussels", 5);
    assert.equal(recs.length, 5);
    assert.equal(recs[0].perk.id, "tero-padel");
    assert.ok(recs[0].score >= 85);
    assert.ok(recs[0].reasons.some((r) => r.includes("Padel")));
  });

  it("filters Paname Kebab to Paris and respects Free budget preference", () => {
    const brusselsRecs = recommendPerksForMember(
      makeMember({ interests: ["Cooking"] }),
      "Brussels",
      22,
    );
    assert.equal(
      brusselsRecs.some((r) => r.perk.id === "paname-kebab"),
      false,
    );

    const freeRecs = recommendPerksForMember(
      makeMember({ budgetPref: "free" }),
      "Brussels",
      10,
    );
    assert.ok(freeRecs.length >= 1);
    assert.ok(
      freeRecs.every(
        (r) => r.perk.id === "buddy" || r.perk.id === "swapfiets",
      ),
    );
  });

  it("re-ranks perks dynamically when interests change to Board games and Music", () => {
    const gamer = makeMember({
      interests: ["Board games", "Music"],
      wantToTry: ["Board Game Strategy", "Jazz Jam"],
      availability: ["sat_eve"],
      groupSizePref: "group",
    });
    const recs = recommendPerksForMember(gamer, "Brussels", 4);
    const topIds = recs.map((r) => r.perk.id);
    assert.ok(
      topIds.includes("share-and-fun") ||
        topIds.includes("chouette-canette") ||
        topIds.includes("la-tricoterie"),
    );
  });
});
