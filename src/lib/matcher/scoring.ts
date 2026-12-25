import type {
  BuddyMatch,
  CommunityHouse,
  CommunityMember,
  HybridScoreBreakdown,
  MeetupMatchScore,
  MeetupParticipantRecord,
  MeetupRecord,
} from "../community-types.ts";
import {
  CONCEPT_AXES,
  TAG_SYNONYMS,
  getBudgetLimitEur,
  getSlotMeta,
  inferCategoryForTag,
  inferMeetupCostEur,
  normalizeTag,
} from "./constants.ts";

export function buildDeterministicInterestVector(
  tags: string[],
  extraText = "",
): number[] {
  const tokens = [...tags, extraText]
    .join(" ")
    .toLowerCase();
  const vec = CONCEPT_AXES.map((axis) => {
    let hit = 0;
    for (const kw of axis) {
      if (tokens.includes(kw)) {
        hit += 1;
      }
    }
    return hit;
  });
  const norm = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0));
  if (norm === 0) {
    return CONCEPT_AXES.map((_, idx) => (idx === 0 ? 1 : 0));
  }
  return vec.map((v) => v / norm);
}

export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  const len = Math.min(vecA.length, vecB.length);
  if (len === 0) {
    return 0;
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i += 1) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) {
    return 0;
  }
  return Math.max(0, Math.min(1, dot / (Math.sqrt(normA) * Math.sqrt(normB))));
}

/**
 * Exact Hybrid Scoring Equation (Requirements Section 5):
 * Score = 0.40 * S_interest_embedding + 0.30 * S_availability + 0.20 * S_perk_fit + 0.10 * S_novelty
 */
export function computeHybridScore({
  interestSimilarity,
  availabilityScore,
  perkFitScore,
  noveltyScore,
}: {
  interestSimilarity: number;
  availabilityScore: number;
  perkFitScore: number;
  noveltyScore: number;
}): HybridScoreBreakdown {
  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
  const i = clamp01(interestSimilarity);
  const a = clamp01(availabilityScore);
  const p = clamp01(perkFitScore);
  const n = clamp01(noveltyScore);
  const raw = 0.4 * i + 0.3 * a + 0.2 * p + 0.1 * n;

  return {
    interestEmbedding: Math.round(i * 100),
    availability: Math.round(a * 100),
    perkFit: Math.round(p * 100),
    novelty: Math.round(n * 100),
    total: Math.round(raw * 100),
  };
}


function memberMatchesTag(member: CommunityMember, tag: string): {
  exactInterest: boolean;
  exactWantToTry: boolean;
  related: boolean;
} {
  const norm = normalizeTag(tag);
  const interestSet = new Set(member.interests.map(normalizeTag));
  const trySet = new Set(member.wantToTry.map(normalizeTag));

  if (interestSet.has(norm)) {
    return { exactInterest: true, exactWantToTry: false, related: false };
  }
  if (trySet.has(norm)) {
    return { exactInterest: false, exactWantToTry: true, related: false };
  }

  const synonyms = TAG_SYNONYMS[tag] ?? [];
  for (const syn of synonyms) {
    const synNorm = normalizeTag(syn);
    if (interestSet.has(synNorm) || trySet.has(synNorm)) {
      return { exactInterest: false, exactWantToTry: false, related: true };
    }
  }

  return { exactInterest: false, exactWantToTry: false, related: false };
}

export function scoreMemberToMeetup(
  member: CommunityMember,
  meetup: MeetupRecord,
  participants: MeetupParticipantRecord[],
  allMembers: CommunityMember[],
  houses?: CommunityHouse[],
): MeetupMatchScore {
  const meetupParticipants = participants.filter((p) => p.meetupId === meetup.id);
  const joinedParticipants = meetupParticipants.filter(
    (p) => p.status === "joined",
  );
  const invitedParticipants = meetupParticipants.filter(
    (p) => p.status === "invited",
  );

  const joinedMemberIds = joinedParticipants.map((p) => p.memberId);
  const lockedInMemberIds = joinedParticipants
    .filter((p) => p.commitmentStatus === "locked_in")
    .map((p) => p.memberId);
  const invitedMemberIds = invitedParticipants.map((p) => p.memberId);
  const myRecord = meetupParticipants.find((p) => p.memberId === member.id);
  const myStatus = myRecord ? myRecord.status : null;
  const myCommitmentStatus = myRecord ? myRecord.commitmentStatus : null;

  const joinedCount = joinedMemberIds.length;
  const lockedInCount = lockedInMemberIds.length;
  const spotsLeft = Math.max(0, meetup.maxParticipants - joinedCount);
  const neededForQuorum = Math.max(0, meetup.minParticipants - joinedCount);
  const isCrossHouse = meetup.houseId !== member.houseId;
  const participatingIds = Array.from(
    new Set([...joinedMemberIds, ...invitedMemberIds]),
  );
  const allParticipantsSameHouse = participatingIds.every((id) => {
    const other = allMembers.find((m) => m.id === id);
    return !other || other.houseId === member.houseId;
  });
  const isAllSameHouse =
    !isCrossHouse &&
    meetup.scope !== "global_virtual" &&
    (meetup.scope === "house_only"
      ? allParticipantsSameHouse
      : participatingIds.length >= 2 && allParticipantsSameHouse);
  const isGlobalVirtual =
    meetup.scope === "global_virtual" || meetup.origin === "coffee_roulette";
  const estimatedCostEur = inferMeetupCostEur(meetup);
  const memberBudgetLimit = getBudgetLimitEur(member.budgetPref);
  const overBudget = !isGlobalVirtual && estimatedCostEur > memberBudgetLimit;
  const hasPerkBudgetBoost =
    Boolean(meetup.partnerPerkId) && !overBudget && estimatedCostEur > 0;
  const memberCity = houses?.find((h) => h.id === member.houseId)?.city;
  const isDifferentCity =
    Boolean(memberCity) &&
    memberCity !== meetup.city &&
    !isGlobalVirtual;
  const memberScopes =
    Array.isArray(member.socialScopes) && member.socialScopes.length > 0
      ? member.socialScopes
      : [member.socialScope ?? "city"];
  const allowsHouseOnlyScope = memberScopes.includes("house_only");
  const allowsCityScope = memberScopes.includes("city") && member.openToCrossHouse;
  const allowsGlobalScope = memberScopes.includes("global_virtual");

  const isHouseOnlyRejected =
    !allowsCityScope &&
    !(isGlobalVirtual && allowsGlobalScope) &&
    allowsHouseOnlyScope &&
    isCrossHouse &&
    !isGlobalVirtual;

  const reasons: string[] = [];
  let score = 20;

  if (member.isAwayThisWeek) {
    return {
      meetup,
      score: 10,
      reasons: ["Marked Away this week"],
      joinedCount,
      lockedInCount,
      invitedCount: invitedMemberIds.length,
      spotsLeft,
      neededForQuorum,
      myStatus,
      myCommitmentStatus,
      joinedMemberIds,
      lockedInMemberIds,
      invitedMemberIds,
      isCrossHouse,
    };
  }

  if (isDifferentCity) {
    return {
      meetup,
      score: 12,
      reasons: [`In ${meetup.city}`],
      joinedCount,
      lockedInCount,
      invitedCount: invitedMemberIds.length,
      spotsLeft,
      neededForQuorum,
      myStatus,
      myCommitmentStatus,
      joinedMemberIds,
      lockedInMemberIds,
      invitedMemberIds,
      isCrossHouse,
    };
  }

  if (isHouseOnlyRejected) {
    return {
      meetup,
      score: 14,
      reasons: ["Outside your house"],
      joinedCount,
      lockedInCount,
      invitedCount: invitedMemberIds.length,
      spotsLeft,
      neededForQuorum,
      myStatus,
      myCommitmentStatus,
      joinedMemberIds,
      lockedInMemberIds,
      invitedMemberIds,
      isCrossHouse,
      isAllSameHouse,
      estimatedCostEur,
      hasPerkBudgetBoost,
    };
  }

  if (overBudget) {
    return {
      meetup,
      score: 12,
      reasons: ["Over your budget"],
      joinedCount,
      lockedInCount,
      invitedCount: invitedMemberIds.length,
      spotsLeft,
      neededForQuorum,
      myStatus,
      myCommitmentStatus,
      joinedMemberIds,
      lockedInMemberIds,
      invitedMemberIds,
      isCrossHouse,
      isAllSameHouse,
      estimatedCostEur,
      hasPerkBudgetBoost: false,
    };
  }

  // 1. Availability match
  const slotMeta = getSlotMeta(meetup.timeSlot);
  const availMatch = member.availability.includes(meetup.timeSlot);
  if (availMatch) {
    reasons.push(`Free ${slotMeta.shortLabel}`);
  }

  // 2. Interest / Want-to-Try + Vector Similarity
  const tagMatch = memberMatchesTag(member, meetup.activityTag);
  const memberVec = buildDeterministicInterestVector(
    [...member.interests, ...member.wantToTry, ...(member.clubNames ?? [])],
    member.bio,
  );
  const meetupVec = buildDeterministicInterestVector(
    [meetup.activityTag, meetup.cohabsCategory],
    `${meetup.title} ${meetup.description}`,
  );
  const interestCosine = cosineSimilarity(memberVec, meetupVec);

  if (tagMatch.exactWantToTry) {
    reasons.push("Want to try");
  } else if (tagMatch.related) {
    reasons.push("Related interest");
  } else if (interestCosine >= 0.45) {
    reasons.push(`Semantic interest match (${Math.round(interestCosine * 100)}%)`);
  }

  // 3. House / Cross-house / Global Virtual affinity
  const sameHouseJoined = joinedMemberIds.filter((id) => {
    const other = allMembers.find((m) => m.id === id);
    return other?.houseId === member.houseId;
  }).length;

  if (isGlobalVirtual) {
    reasons.push("Global Virtual");
  } else if (!isAllSameHouse && sameHouseJoined > 0) {
    reasons.push(`${sameHouseJoined} from your house going`);
  }

  const perkFit = meetup.partnerPerkId ? 0.92 : 0.45;
  const novelty = isAllSameHouse ? 0.65 : 0.9;
  const interestSim = Math.max(
    interestCosine,
    tagMatch.exactInterest || tagMatch.exactWantToTry
      ? 0.92
      : tagMatch.related
        ? 0.72
        : 0.35,
  );
  const hybridBreakdown = computeHybridScore({
    interestSimilarity: interestSim,
    availabilityScore: availMatch ? 0.95 : 0.25,
    perkFitScore: perkFit,
    noveltyScore: novelty,
  });

  // Anchor score on Hybrid Breakdown (40/30/20/10) without 99% inflation
  score = hybridBreakdown.total;
  if (tagMatch.exactWantToTry) {
    score += 5;
  } else if (tagMatch.exactInterest) {
    score += 4;
  }
  if (!availMatch) {
    score -= 10;
  }

  if (hasPerkBudgetBoost) {
    score += 4;
    reasons.push("Perk keeps under budget");
  } else if (meetup.partnerPerkId) {
    reasons.push("Cohabs Perk attached");
  }

  // Weekend opt-in boost
  const isWeekendSlot =
    meetup.timeSlot === "fri_eve" ||
    meetup.timeSlot.startsWith("sat_") ||
    meetup.timeSlot.startsWith("sun_");
  if (member.optedInThisWeekend && isWeekendSlot) {
    score += 3;
  }

  // 4. Multi-select Group size preference alignment
  const sizePrefs = member.groupSizePrefs?.length
    ? member.groupSizePrefs
    : [member.groupSizePref];
  if (
    sizePrefs.includes("any") ||
    (sizePrefs.includes("buddy") && meetup.maxParticipants <= 3) ||
    (sizePrefs.includes("small") &&
      meetup.maxParticipants >= 3 &&
      meetup.maxParticipants <= 5) ||
    (sizePrefs.includes("group") && meetup.maxParticipants >= 5)
  ) {
    score += 4;
  }

  // 5. Quorum momentum (+4 pts if 1 away from confirming)
  if (neededForQuorum === 1) {
    score += 4;
    reasons.push("1 more confirms it!");
  } else if (meetup.status === "confirmed") {
    score += 2;
  }

  if (myStatus === "invited") {
    score += 2;
  }

  if (myStatus === "declined") {
    score = Math.min(score, 15);
  }

  if (spotsLeft === 0 && myStatus !== "joined") {
    score = Math.min(score, 25);
  }

  const clamped = Math.max(25, Math.min(96, score));
  const uniqueReasons = Array.from(new Set(reasons));
  if (uniqueReasons.length === 0) {
    uniqueReasons.push(`${meetup.cohabsCategory} meetup`);
  }

  return {
    meetup,
    score: clamped,
    reasons: uniqueReasons.slice(0, 3),
    joinedCount,
    lockedInCount,
    invitedCount: invitedMemberIds.length,
    spotsLeft,
    neededForQuorum,
    myStatus,
    myCommitmentStatus,
    joinedMemberIds,
    lockedInMemberIds,
    invitedMemberIds,
    isCrossHouse,
    isAllSameHouse,
    estimatedCostEur,
    hasPerkBudgetBoost,
    hybridBreakdown,
  };
}


export function computeBuddyMatches(
  activeMember: CommunityMember,
  allMembers: CommunityMember[],
  houses: CommunityHouse[],
): BuddyMatch[] {
  const houseMap = new Map(houses.map((h) => [h.id, h]));
  const activeCity = houseMap.get(activeMember.houseId)?.city;
  const activeInterests = new Set(activeMember.interests.map(normalizeTag));
  const activeTry = new Set(activeMember.wantToTry.map(normalizeTag));
  const activeSlots = new Set(activeMember.availability);

  const results: BuddyMatch[] = [];

  for (const candidate of allMembers) {
    if (
      candidate.id === activeMember.id ||
      (activeMember.userId && candidate.userId === activeMember.userId) ||
      candidate.name.trim().toLowerCase() ===
        activeMember.name.trim().toLowerCase() ||
      candidate.isAwayThisWeek
    ) {
      continue;
    }

    const candidateCity = houseMap.get(candidate.houseId)?.city;
    if (activeCity && candidateCity && activeCity !== candidateCity) {
      continue;
    }

    const isHouseOnly =
      activeMember.socialScope === "house_only" ||
      !activeMember.openToCrossHouse;
    if (candidate.houseId !== activeMember.houseId) {
      if (
        isHouseOnly ||
        candidate.socialScope === "house_only" ||
        !candidate.openToCrossHouse
      ) {
        continue;
      }
    }

    const sharedInterests = candidate.interests.filter((tag) =>
      activeInterests.has(normalizeTag(tag)),
    );
    const sharedWantToTry = candidate.wantToTry.filter(
      (tag) =>
        activeTry.has(normalizeTag(tag)) ||
        activeInterests.has(normalizeTag(tag)),
    );
    const sharedSlots = candidate.availability.filter((slot) =>
      activeSlots.has(slot),
    );

    let score = 15;
    score += Math.min(35, sharedSlots.length * 16);
    score += Math.min(30, sharedInterests.length * 14);
    score += Math.min(20, sharedWantToTry.length * 12);
    if (candidate.houseId === activeMember.houseId) {
      score += 10;
    }
    if (candidate.groupSizePref === "buddy") {
      score += 5;
    }
    if (activeMember.optedInThisWeekend && candidate.optedInThisWeekend) {
      score += 8;
    }

    const suggestedActivity =
      sharedWantToTry[0] ??
      sharedInterests[0] ??
      candidate.interests[0] ??
      "Coffee";

    results.push({
      member: candidate,
      houseName: houseMap.get(candidate.houseId)?.name ?? candidate.houseId,
      score: Math.min(99, score),
      sharedInterests,
      sharedWantToTry,
      sharedSlots,
      suggestedActivity,
      suggestedCategory: inferCategoryForTag(suggestedActivity),
    });
  }

  return results.sort((a, b) => b.score - a.score);
}

