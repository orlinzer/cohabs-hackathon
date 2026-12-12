import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import type { CommunitySeedData } from "./community-types.ts";
import {
  AVAILABILITY_SLOTS,
  DEMO_ASSIGNMENT_HOUSE_IDS,
  formatInterestLabel,
  formatWantToTryLabel,
  pickRandomDemoHouseId,
} from "./community-types.ts";
import {
  buildDeterministicInterestVector,
  buildMeetupIcs,
  buildMeetupWhatsAppText,
  checkMemberSuggestionBudget,
  computeBuddyMatches,
  computeCommunityHealth,
  computeHybridScore,
  cosineSimilarity,
  formatEstimatedCostLabel,
  generateProactiveMeetups,
  generateVideoCallLink,
  getBudgetLimitEur,
  scoreMemberToMeetup,
} from "./matcher.ts";

const COMMUNITY_SEED_DATA = JSON.parse(
  readFileSync(new URL("../../data/SEED_COMMUNITY.json", import.meta.url), "utf8"),
) as CommunitySeedData;

describe("SEED_COMMUNITY mock dataset integrity", () => {
  it("contains all 6 cities, 24 houses, and 532 active residents from cohabs-mock-data", () => {
    const cities = new Set(COMMUNITY_SEED_DATA.houses.map((h) => h.city));
    assert.equal(cities.size, 6);
    assert.equal(COMMUNITY_SEED_DATA.houses.length, 24);
    assert.equal(COMMUNITY_SEED_DATA.members.length, 532);
    assert.equal(COMMUNITY_SEED_DATA.meetups.length >= 40, true);
    assert.ok((COMMUNITY_SEED_DATA.clubs?.length ?? 0) >= 20);
    assert.ok((COMMUNITY_SEED_DATA.houseTickets?.length ?? 0) >= 100);
    assert.ok((COMMUNITY_SEED_DATA.houses[0]?.occupancyPct ?? 0) > 0);
    assert.ok(Boolean(COMMUNITY_SEED_DATA.members[0]?.birthDate));
  });
});

describe("scoreMemberToMeetup", () => {
  it("ranks same-city matching meetups higher than distant-city meetups", () => {
    const flageyMember = COMMUNITY_SEED_DATA.members.find(
      (m) => m.houseId === "flagey-10" && !m.isAwayThisWeek,
    )!;
    const brusselsMeetup = COMMUNITY_SEED_DATA.meetups.find(
      (s) => s.city === "Brussels" && s.timeSlot === flageyMember.availability[0],
    ) ?? COMMUNITY_SEED_DATA.meetups.find((s) => s.city === "Brussels")!;
    const nycMeetup = COMMUNITY_SEED_DATA.meetups.find(
      (s) => s.city === "New York" && s.origin !== "coffee_roulette",
    )!;

    const localScore = scoreMemberToMeetup(
      flageyMember,
      brusselsMeetup,
      COMMUNITY_SEED_DATA.participants,
      COMMUNITY_SEED_DATA.members,
      COMMUNITY_SEED_DATA.houses,
    );
    const distantScore = scoreMemberToMeetup(
      flageyMember,
      nycMeetup,
      COMMUNITY_SEED_DATA.participants,
      COMMUNITY_SEED_DATA.members,
      COMMUNITY_SEED_DATA.houses,
    );

    assert.equal(localScore.score > distantScore.score, true);
    assert.equal(distantScore.score, 12);
    assert.deepEqual(distantScore.reasons, ["In New York"]);
  });

  it("reduces score cleanly when a resident is marked away this week", () => {
    const awayMember = COMMUNITY_SEED_DATA.members.find(
      (m) => m.isAwayThisWeek,
    )!;
    const anyMeetup = COMMUNITY_SEED_DATA.meetups[0];

    const score = scoreMemberToMeetup(
      awayMember,
      anyMeetup,
      COMMUNITY_SEED_DATA.participants,
      COMMUNITY_SEED_DATA.members,
      COMMUNITY_SEED_DATA.houses,
    );
    assert.equal(score.score, 10);
    assert.deepEqual(score.reasons, ["Marked Away this week"]);
  });
});

describe("generateProactiveMeetups", () => {
  it("clusters same-city residents without duplicating existing city+tag+slot meetups", () => {
    const drafts = generateProactiveMeetups(
      COMMUNITY_SEED_DATA.members,
      COMMUNITY_SEED_DATA.meetups,
      COMMUNITY_SEED_DATA.participants,
      COMMUNITY_SEED_DATA.houses,
      { maxToGenerate: 3 },
    );

    assert.equal(drafts.length > 0, true);
    const existingKeys = new Set(
      COMMUNITY_SEED_DATA.meetups.map(
        (s) =>
          `${s.city.toLowerCase()}::${s.activityTag.toLowerCase()}::${s.timeSlot}`,
      ),
    );
    const houseCityMap = new Map(
      COMMUNITY_SEED_DATA.houses.map((h) => [h.id, h.city]),
    );
    for (const draft of drafts) {
      const key = `${draft.meetup.city.toLowerCase()}::${draft.meetup.activityTag.toLowerCase()}::${draft.meetup.timeSlot}`;
      assert.equal(existingKeys.has(key), false);
      assert.equal(draft.participantIds.length >= 2, true);
      for (const pid of draft.participantIds) {
        const m = COMMUNITY_SEED_DATA.members.find((x) => x.id === pid)!;
        assert.equal(houseCityMap.get(m.houseId), draft.meetup.city);
      }
    }
  });

  it("can generate a rescue buddy meetup for an isolated resident", () => {
    const joinedSet = new Set(
      COMMUNITY_SEED_DATA.participants
        .filter((p) => p.status === "joined")
        .map((p) => p.memberId),
    );
    const isolated = COMMUNITY_SEED_DATA.members.find(
      (m) => !m.isAwayThisWeek && !joinedSet.has(m.id),
    )!;

    const drafts = generateProactiveMeetups(
      COMMUNITY_SEED_DATA.members,
      COMMUNITY_SEED_DATA.meetups,
      COMMUNITY_SEED_DATA.participants,
      COMMUNITY_SEED_DATA.houses,
      { focusMemberId: isolated.id, maxToGenerate: 1 },
    );

    assert.equal(drafts.length, 1);
    assert.equal(drafts[0].participantIds.includes(isolated.id), true);
  });
});

describe("computeBuddyMatches & computeCommunityHealth", () => {
  it("matches buddies strictly within the same city and excludes self/away", () => {
    const flageyMember = COMMUNITY_SEED_DATA.members.find(
      (m) => m.houseId === "flagey-10" && !m.isAwayThisWeek,
    )!;
    const houseCityMap = new Map(
      COMMUNITY_SEED_DATA.houses.map((h) => [h.id, h.city]),
    );
    const buddies = computeBuddyMatches(
      flageyMember,
      COMMUNITY_SEED_DATA.members,
      COMMUNITY_SEED_DATA.houses,
    );

    assert.equal(buddies.length > 0, true);
    assert.equal(
      buddies.some(
        (b) =>
          b.member.id === flageyMember.id ||
          b.member.isAwayThisWeek ||
          houseCityMap.get(b.member.houseId) !== "Brussels",
      ),
      false,
    );
    assert.equal(buddies[0].score >= buddies[buddies.length - 1].score, true);
  });

  it("computes engagement across all 24 houses and jury-survey differentiation metrics", () => {
    const health = computeCommunityHealth(
      COMMUNITY_SEED_DATA.houses,
      COMMUNITY_SEED_DATA.members,
      COMMUNITY_SEED_DATA.meetups,
      COMMUNITY_SEED_DATA.participants,
    );

    assert.equal(health.houseMetrics.length, 24);
    assert.equal(health.totalMembers, 532);
    assert.equal(health.isolatedResidents.length >= 1, true);
    assert.equal(health.cmHoursSaved > 0, true);
    assert.equal(health.estimatedRetentionEur > 0, true);
    assert.equal(health.optedInWeekendCount > 0, true);
    assert.equal(health.lockedInCount > 0, true);
    assert.equal(health.inHouseOnlyCount > 0, true);
  });

  it("strictly respects socialScope = house_only in scoreMemberToMeetup and computeBuddyMatches", () => {
    const baseMember = COMMUNITY_SEED_DATA.members.find(
      (m) => m.houseId === "flagey-10" && !m.isAwayThisWeek,
    )!;
    const houseOnlyMember = {
      ...baseMember,
      socialScope: "house_only" as const,
      openToCrossHouse: false,
    };

    const crossHouseBrusselsMeetup = COMMUNITY_SEED_DATA.meetups.find(
      (s) =>
        s.city === "Brussels" &&
        s.houseId !== "flagey-10" &&
        s.origin !== "coffee_roulette",
    )!;
    const score = scoreMemberToMeetup(
      houseOnlyMember,
      crossHouseBrusselsMeetup,
      COMMUNITY_SEED_DATA.participants,
      COMMUNITY_SEED_DATA.members,
      COMMUNITY_SEED_DATA.houses,
    );
    assert.equal(score.score, 14);
    assert.deepEqual(score.reasons, ["Outside your house"]);

    const buddies = computeBuddyMatches(
      houseOnlyMember,
      COMMUNITY_SEED_DATA.members,
      COMMUNITY_SEED_DATA.houses,
    );
    assert.equal(buddies.length > 0, true);
    assert.equal(
      buddies.every((b) => b.member.houseId === "flagey-10"),
      true,
    );
  });
});

describe("buildMeetupIcs & buildMeetupWhatsAppText", () => {
  it("formats valid VCALENDAR and WhatsApp share summaries", () => {
    const meetup = COMMUNITY_SEED_DATA.meetups[0];
    const ics = buildMeetupIcs(meetup, "Cohabs Flagey 10");
    assert.equal(ics.includes("BEGIN:VCALENDAR"), true);
    assert.equal(ics.includes(meetup.title), true);

    const wa = buildMeetupWhatsAppText(meetup, "Cohabs Flagey 10", [
      "Chloé",
      "Ada",
    ]);
    assert.equal(wa.includes("Cohabs Meetups"), true);
    assert.equal(wa.includes("Chloé, Ada"), true);
  });
});

describe("v0.9.0 Hybrid Scoring, Budgets, Video Links & Stay-Length Retention", () => {
  it("computes the exact 0.40/0.30/0.20/0.10 weighted hybrid score and cosine similarity", () => {
    const score = computeHybridScore({
      interestSimilarity: 1,
      availabilityScore: 0.5,
      perkFitScore: 0.5,
      noveltyScore: 1,
    });
    // 0.40*1 + 0.30*0.5 + 0.20*0.5 + 0.10*1 = 0.75 => 75
    assert.equal(score.total, 75);

    const v1 = buildDeterministicInterestVector(["Coffee", "Photography"]);
    const v2 = buildDeterministicInterestVector(["Film Photography", "Coffee"]);
    assert.equal(cosineSimilarity(v1, v2) > 0.9, true);
  });

  it("enforces Pause/Snooze, suggestion cap, notification cap, and Quiet Hours", () => {
    const base = {
      ...COMMUNITY_SEED_DATA.members[0],
      weeklySuggestionCap: 3,
      suggestionsSentThisWeek: 1,
      weeklyNotificationCap: 2,
      notificationsSentThisWeek: 0,
      quietHoursStart: "22:00",
      quietHoursEnd: "09:00",
      notificationDelivery: "instant" as const,
      suggestionsPaused: false,
    };

    const daytime = checkMemberSuggestionBudget(base, 14);
    assert.equal(daytime.canSuggest, true);
    assert.equal(daytime.canNotify, true);
    assert.equal(daytime.remainingSuggestions, 2);

    const quietNight = checkMemberSuggestionBudget(base, 23);
    assert.equal(quietNight.inQuietHours, true);
    assert.equal(quietNight.canSuggest, true);
    assert.equal(quietNight.canNotify, false);

    const paused = checkMemberSuggestionBudget(
      { ...base, suggestionsPaused: true },
      14,
    );
    assert.equal(paused.canSuggest, false);
    assert.equal(paused.canNotify, false);

    const atCap = checkMemberSuggestionBudget(
      { ...base, suggestionsSentThisWeek: 3 },
      14,
    );
    // v0.10.0: in-app matching stays unlimited unless paused; caps apply strictly to push notifications
    assert.equal(atCap.canSuggest, true);

    const notifCapped = checkMemberSuggestionBudget(
      { ...base, notificationsSentThisWeek: 2 },
      14,
    );
    assert.equal(notifCapped.canSuggest, true);
    assert.equal(notifCapped.canNotify, false);
  });

  it("generates Global Virtual Meetups with video links and tracks real lease stay months", () => {
    const link = generateVideoCallLink("mtp_global_1", "Global Coffee");
    assert.equal(link.startsWith("https://meet.jit.si/cohabs-meetup-"), true);

    const sample = {
      ...COMMUNITY_SEED_DATA.members[0],
      isAwayThisWeek: false,
      socialScope: "global_virtual" as const,
    };
    const drafts = generateProactiveMeetups(
      COMMUNITY_SEED_DATA.members,
      COMMUNITY_SEED_DATA.meetups,
      COMMUNITY_SEED_DATA.participants,
      COMMUNITY_SEED_DATA.houses,
      { focusMemberId: sample.id, maxToGenerate: 2 },
    );
    assert.ok(drafts.length >= 1);

    const health = computeCommunityHealth(
      COMMUNITY_SEED_DATA.houses,
      COMMUNITY_SEED_DATA.members,
      COMMUNITY_SEED_DATA.meetups,
      COMMUNITY_SEED_DATA.participants,
    );
    assert.equal((health.meetupUsersAvgStayMonths ?? 0) > 0, true);
    assert.equal((health.nonUsersAvgStayMonths ?? 0) > 0, true);
  });
});

describe("v0.10.0 UX Guards: Passed Memory & Readable Emojis/Slots", () => {
  it("remembers declined/passed (activityTag, timeSlot) pairs when generating proactive meetups", () => {
    const focus = {
      ...COMMUNITY_SEED_DATA.members[0],
      isAwayThisWeek: false,
      socialScope: "city" as const,
      interests: ["Cooking"],
      wantToTry: ["Padel"],
      availability: ["sat_morn" as const, "sun_eve" as const],
    };
    const declinedMeetup = {
      ...COMMUNITY_SEED_DATA.meetups[0],
      id: "mtp_declined_cooking_test",
      activityTag: "Cooking",
      timeSlot: "sat_morn" as const,
      houseId: focus.houseId,
    };
    const declinedParticipant = {
      id: "part_declined_cooking_test",
      meetupId: declinedMeetup.id,
      memberId: focus.id,
      status: "declined" as const,
      commitmentStatus: "tentative" as const,
      joinedAt: new Date().toISOString(),
    };

    const drafts = generateProactiveMeetups(
      COMMUNITY_SEED_DATA.members.map((m) =>
        m.id === focus.id ? focus : m,
      ),
      [...COMMUNITY_SEED_DATA.meetups, declinedMeetup],
      [...COMMUNITY_SEED_DATA.participants, declinedParticipant],
      COMMUNITY_SEED_DATA.houses,
      { focusMemberId: focus.id, maxToGenerate: 5 },
    );

    const repeatedDeclined = drafts.some(
      (d) =>
        d.meetup.activityTag.toLowerCase() === "cooking" &&
        d.meetup.timeSlot === "sat_morn",
    );
    assert.equal(repeatedDeclined, false);
  });

  it("provides full readable availability slot titles and interest/want-to-try emojis", () => {
    const satMorn = AVAILABILITY_SLOTS.find((s) => s.id === "sat_morn");
    assert.equal(satMorn?.shortLabel, "Saturday Morning");
    assert.equal(formatInterestLabel("Cooking").includes("🍳"), true);
    assert.equal(formatWantToTryLabel("Padel").includes("🎾"), true);
  });
});

describe("v0.23.0 Budget Filter, Same-House Rule, No Self-Match & Health Accuracy", () => {
  it("enforces Budget hard filter, lowest group budget, and formatted cost labels", () => {
    assert.equal(getBudgetLimitEur("free"), 0);
    assert.equal(getBudgetLimitEur("up_to_15"), 15);
    assert.equal(getBudgetLimitEur("any"), Number.POSITIVE_INFINITY);
    assert.equal(formatEstimatedCostLabel(0), "Free");
    assert.equal(formatEstimatedCostLabel(10), "~€10 p.p.");

    const freeMember = {
      ...COMMUNITY_SEED_DATA.members[0],
      isAwayThisWeek: false,
      budgetPref: "free" as const,
    };
    const paidMeetup = {
      ...COMMUNITY_SEED_DATA.meetups[0],
      id: "mtp_paid_test",
      city: "Brussels",
      houseId: freeMember.houseId,
      estimatedCostEur: 12,
      scope: "city" as const,
    };
    const score = scoreMemberToMeetup(
      freeMember,
      paidMeetup,
      COMMUNITY_SEED_DATA.participants,
      COMMUNITY_SEED_DATA.members,
      COMMUNITY_SEED_DATA.houses,
    );
    assert.equal(score.score, 12);
    assert.deepEqual(score.reasons, ["Over your budget"]);
    assert.equal(score.estimatedCostEur, 12);
  });

  it("excludes self (by id or exact name) from computeBuddyMatches and marks isAllSameHouse accurately", () => {
    const base = COMMUNITY_SEED_DATA.members.find(
      (m) => m.houseId === "flagey-10" && !m.isAwayThisWeek,
    )!;
    const duplicateSelf = {
      ...base,
      id: "cm-duplicate-name",
    };
    const buddies = computeBuddyMatches(
      base,
      [...COMMUNITY_SEED_DATA.members, duplicateSelf],
      COMMUNITY_SEED_DATA.houses,
    );
    assert.equal(
      buddies.some((b) => b.member.name.toLowerCase() === base.name.toLowerCase()),
      false,
    );

    const jourdanMember = COMMUNITY_SEED_DATA.members.find(
      (m) => m.houseId === "jourdan-20",
    )!;
    const mixedMeetup = {
      ...COMMUNITY_SEED_DATA.meetups[0],
      id: "mtp_mixed_houses",
      houseId: base.houseId,
    };
    const mixedParticipants = [
      {
        id: "p1",
        meetupId: mixedMeetup.id,
        memberId: jourdanMember.id,
        status: "joined" as const,
        commitmentStatus: "tentative" as const,
        joinedAt: new Date().toISOString(),
      },
    ];
    const scored = scoreMemberToMeetup(
      base,
      mixedMeetup,
      mixedParticipants,
      COMMUNITY_SEED_DATA.members,
      COMMUNITY_SEED_DATA.houses,
    );
    assert.equal(scored.isAllSameHouse, false);
  });

  it("excludes Maison Louise from Admin health and sorts renewal risks first", () => {
    const louiseHouse = {
      id: "maison-louise",
      name: "Cohabs Maison Louise",
      neighborhood: "Louise",
      city: "Brussels",
      atmosphere: "Test",
      energyClass: "A",
    };
    const louiseMember = {
      ...COMMUNITY_SEED_DATA.members[0],
      id: "m-louise-test",
      houseId: "maison-louise",
    };
    const health = computeCommunityHealth(
      [...COMMUNITY_SEED_DATA.houses, louiseHouse],
      [...COMMUNITY_SEED_DATA.members, louiseMember],
      COMMUNITY_SEED_DATA.meetups,
      COMMUNITY_SEED_DATA.participants,
    );
    assert.equal(
      health.houseMetrics.some((h) => h.houseId === "maison-louise"),
      false,
    );
    assert.equal(
      health.isolatedResidents.some((r) => r.houseId === "maison-louise"),
      false,
    );
    assert.ok((health.avgStayMonths ?? 0) > 0);
  });

  it("picks uniformly between the two random signup assignment houses", () => {
    assert.deepEqual(DEMO_ASSIGNMENT_HOUSE_IDS, ["flagey-10", "jourdan-20"]);
    assert.equal(pickRandomDemoHouseId(0), "flagey-10");
    assert.equal(pickRandomDemoHouseId(1), "jourdan-20");
    for (let i = 0; i < 20; i += 1) {
      const picked = pickRandomDemoHouseId();
      assert.ok(DEMO_ASSIGNMENT_HOUSE_IDS.includes(picked));
    }
  });
});
