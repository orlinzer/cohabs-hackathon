import type {
  AvailabilitySlot,
  AvailabilitySlotMeta,
  BuddyMatch,
  CohabsCategory,
  CommunityHealthReport,
  CommunityHouse,
  CommunityMember,
  DinnerKitConfig,
  HouseHealthMetric,
  HybridScoreBreakdown,
  MeetupMatchScore,
  MeetupParticipantRecord,
  MeetupRecord,
  SuggestionBudgetStatus,
} from "./community-types";

const SLOT_META_LIST: AvailabilitySlotMeta[] = [
  {
    id: "weekday_morn",
    label: "Weekday Mornings (07:30)",
    shortLabel: "Weekday Mornings",
    defaultScheduleLabel: "Wed 07:30",
  },
  {
    id: "lunch_break",
    label: "Weekday Lunch Break (12:30)",
    shortLabel: "Weekday Lunch",
    defaultScheduleLabel: "Thu 12:30",
  },
  {
    id: "weekday_eve",
    label: "Weekday Evenings (19:00)",
    shortLabel: "Weekday Evenings",
    defaultScheduleLabel: "Wed 19:00",
  },
  {
    id: "fri_eve",
    label: "Friday Evening (19:30)",
    shortLabel: "Friday Evening",
    defaultScheduleLabel: "Fri 19:30",
  },
  {
    id: "sat_morn",
    label: "Saturday Morning (10:00)",
    shortLabel: "Saturday Morning",
    defaultScheduleLabel: "Sat 10:00",
  },
  {
    id: "sat_aft",
    label: "Saturday Afternoon (15:00)",
    shortLabel: "Saturday Afternoon",
    defaultScheduleLabel: "Sat 15:00",
  },
  {
    id: "sat_eve",
    label: "Saturday Evening (20:00)",
    shortLabel: "Saturday Evening",
    defaultScheduleLabel: "Sat 20:00",
  },
  {
    id: "sun_morn",
    label: "Sunday Morning (10:30)",
    shortLabel: "Sunday Morning",
    defaultScheduleLabel: "Sun 10:30",
  },
  {
    id: "sun_aft",
    label: "Sunday Afternoon (15:00)",
    shortLabel: "Sunday Afternoon",
    defaultScheduleLabel: "Sun 15:00",
  },
  {
    id: "sun_eve",
    label: "Sunday Evening (18:30)",
    shortLabel: "Sunday Evening",
    defaultScheduleLabel: "Sun 18:30",
  },
];

const TAG_TO_CATEGORY: Record<string, CohabsCategory> = {
  Running: "Move",
  Climbing: "Move",
  Yoga: "Move",
  Padel: "Move",
  "Run Club 5K": "Move",
  Bouldering: "Move",
  Cooking: "Create",
  Photography: "Create",
  Art: "Create",
  Music: "Create",
  Pottery: "Create",
  "Sourdough Baking": "Create",
  "Film Photography": "Create",
  "Jazz Jam": "Create",
  Books: "Connect",
  Tech: "Connect",
  "Board games": "Connect",
  Cinema: "Connect",
  Travel: "Connect",
  Coffee: "Connect",
  "Language Exchange": "Connect",
  "Board Game Strategy": "Connect",
  "Founder Pitching": "Connect",
};

const TAG_SYNONYMS: Record<string, string[]> = {
  Running: ["Run Club 5K"],
  "Run Club 5K": ["Running"],
  Climbing: ["Bouldering"],
  Bouldering: ["Climbing"],
  Photography: ["Film Photography"],
  "Film Photography": ["Photography"],
  Cooking: ["Sourdough Baking"],
  "Sourdough Baking": ["Cooking"],
  "Board games": ["Board Game Strategy"],
  "Board Game Strategy": ["Board games"],
  Music: ["Jazz Jam"],
  "Jazz Jam": ["Music"],
  Tech: ["Founder Pitching"],
  "Founder Pitching": ["Tech"],
};

export function getSlotMeta(slot: AvailabilitySlot) {
  return (
    SLOT_META_LIST.find((entry) => entry.id === slot) ??
    SLOT_META_LIST[0]
  );
}

const CONCEPT_AXES: string[][] = [
  ["running", "run", "5k", "padel", "climbing", "bouldering", "yoga", "sport", "bike", "gym", "wellness"],
  ["cooking", "sourdough", "baking", "dinner", "ramen", "pasta", "tacos", "butter", "food", "hellofresh"],
  ["coffee", "espresso", "matcha", "cafe", "pastry", "pasteis", "brunch", "rolls"],
  ["board games", "board game strategy", "darts", "arcade", "quiz", "trivia", "game", "social"],
  ["photography", "film photography", "art", "pottery", "cinema", "theater", "improv", "concert", "music", "jazz"],
  ["tech", "founder", "cowork", "remote", "books", "reading", "language exchange", "travel"],
];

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

export function generateVideoCallLink(meetupId: string, title = ""): string {
  const slug = `${meetupId}-${title}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);
  return `https://meet.jit.si/cohabs-meetup-${slug || "virtual"}`;
}

function parseHourMinute(hhmm: string | undefined, fallbackHour: number): number {
  if (!hhmm || !hhmm.includes(":")) {
    return fallbackHour * 60;
  }
  const [hStr, mStr] = hhmm.split(":");
  const h = Number.parseInt(hStr, 10);
  const m = Number.parseInt(mStr, 10);
  if (Number.isNaN(h) || Number.isNaN(m)) {
    return fallbackHour * 60;
  }
  return Math.max(0, Math.min(23, h)) * 60 + Math.max(0, Math.min(59, m));
}

export function isMinuteInQuietHours(
  currentMinuteOfDay: number,
  startHhmm = "22:00",
  endHhmm = "09:00",
): boolean {
  const start = parseHourMinute(startHhmm, 22);
  const end = parseHourMinute(endHhmm, 9);
  if (start === end) {
    return false;
  }
  if (start < end) {
    return currentMinuteOfDay >= start && currentMinuteOfDay < end;
  }
  return currentMinuteOfDay >= start || currentMinuteOfDay < end;
}

const FOOD_KEYWORDS = [
  "cook",
  "sourdough",
  "baking",
  "dinner",
  "ramen",
  "pasta",
  "tacos",
  "risotto",
  "supper",
  "brunch",
  "feast",
  "potluck",
  "hellofresh",
];

/**
 * Only food / cooking / house dinner meetups should show or auto-attach Cohabs HelloFresh Dinner Kits.
 * Never attach food kits to 5K runs, sports, or global virtual meetups.
 */
export function isFoodOrDinnerMeetup(
  meetup: Pick<MeetupRecord, "title" | "activityTag" | "description" | "scope">,
): boolean {
  if (meetup.scope === "global_virtual") {
    return false;
  }
  const haystack =
    `${meetup.title} ${meetup.activityTag} ${meetup.description}`.toLowerCase();
  return FOOD_KEYWORDS.some((kw) => haystack.includes(kw));
}

/**
 * Enforces Pause/Snooze for suggestions while applying weekly caps & Quiet Hours strictly to Push/Summary notifications.
 * In-app meetup generation remains unrestricted unless the resident explicitly pauses suggestions.
 */
export function checkMemberSuggestionBudget(
  member: CommunityMember,
  nowHourUtc?: number,
): SuggestionBudgetStatus {
  const weeklyCap = Math.max(1, Math.min(10, member.weeklySuggestionCap ?? 5));
  const sentSuggestions = member.suggestionsSentThisWeek ?? 0;
  const remainingSuggestions = Math.max(0, weeklyCap - sentSuggestions);

  const notifCap = Math.max(0, member.weeklyNotificationCap ?? 3);
  const sentNotifs = member.notificationsSentThisWeek ?? 0;
  const remainingNotifications = Math.max(0, notifCap - sentNotifs);

  const now = new Date();
  const minuteOfDay =
    typeof nowHourUtc === "number"
      ? Math.max(0, Math.min(23, nowHourUtc)) * 60
      : now.getUTCHours() * 60 + now.getUTCMinutes();
  const inQuietHours = isMinuteInQuietHours(
    minuteOfDay,
    member.quietHoursStart ?? "22:00",
    member.quietHoursEnd ?? "09:00",
  );

  const delivery = member.notificationDelivery ?? "batched_digest";

  let suppressReason: string | null = null;
  // In-app matches are generated without arbitrary cap limits unless user explicitly pauses
  const canSuggest = !member.suggestionsPaused;
  if (member.suggestionsPaused) {
    suppressReason = "Meetup suggestions are paused";
  }

  let canNotify = canSuggest && delivery !== "in_app_only";
  if (canNotify && remainingNotifications <= 0) {
    canNotify = false;
    suppressReason = suppressReason ?? `Weekly notification limit reached (${notifCap}/wk)`;
  }
  if (canNotify && inQuietHours) {
    canNotify = false;
    suppressReason = suppressReason ?? `Quiet hours active (${member.quietHoursStart ?? "22:00"}–${member.quietHoursEnd ?? "09:00"})`;
  }

  return {
    canSuggest,
    remainingSuggestions,
    canNotify,
    remainingNotifications,
    inQuietHours,
    suppressReason,
  };
}

export function inferCategoryForTag(tag: string): CohabsCategory {
  return TAG_TO_CATEGORY[tag] ?? "Connect";
}

function normalizeTag(value: string): string {
  return value.trim().toLowerCase();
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
  const isGlobalVirtual =
    meetup.scope === "global_virtual" || meetup.origin === "coffee_roulette";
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
    };
  }

  // 1. Availability match (+32 pts)
  const slotMeta = getSlotMeta(meetup.timeSlot);
  const availMatch = member.availability.includes(meetup.timeSlot);
  if (availMatch) {
    score += 32;
    reasons.push(`Free ${slotMeta.shortLabel}`);
  } else {
    score -= 6;
  }

  // 2. Interest / Want-to-Try + Vector Similarity (+30 pts)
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

  if (tagMatch.exactInterest) {
    score += 28;
    reasons.push(`Matches ${meetup.activityTag}`);
  } else if (tagMatch.exactWantToTry) {
    score += 30;
    reasons.push(`New to try: ${meetup.activityTag}`);
  } else if (tagMatch.related) {
    score += 18;
    reasons.push(`Related to ${meetup.activityTag}`);
  } else if (interestCosine >= 0.45) {
    score += 14;
    reasons.push(`Semantic interest match (${Math.round(interestCosine * 100)}%)`);
  }

  // 3. House / Cross-house / Global Virtual affinity
  const sameHouseJoined = joinedMemberIds.filter((id) => {
    const other = allMembers.find((m) => m.id === id);
    return other?.houseId === member.houseId;
  }).length;

  if (!isCrossHouse) {
    score += 12;
    reasons.push("In-House Cozy");
  } else if (isGlobalVirtual) {
    score += member.socialScope === "global_virtual" ? 16 : 10;
    reasons.push("Global Virtual");
  } else {
    score += 8;
    if (sameHouseJoined > 0) {
      reasons.push(`${sameHouseJoined} from your house going`);
    } else {
      reasons.push(`Cross-house ${meetup.city}`);
    }
  }

  const perkFit =
    meetup.partnerPerkId || meetup.dinnerKit?.enabled ? 0.92 : 0.45;
  const novelty = isCrossHouse ? 0.9 : 0.65;
  const hybridBreakdown = computeHybridScore({
    interestSimilarity: Math.max(
      interestCosine,
      tagMatch.exactInterest || tagMatch.exactWantToTry ? 0.94 : tagMatch.related ? 0.72 : 0.35,
    ),
    availabilityScore: availMatch ? 0.95 : 0.25,
    perkFitScore: perkFit,
    noveltyScore: novelty,
  });

  if (meetup.partnerPerkId && !reasons.includes("Cohabs Perk attached")) {
    reasons.push("Cohabs Perk attached");
  }

  // Weekend opt-in boost
  const isWeekendSlot =
    meetup.timeSlot === "fri_eve" ||
    meetup.timeSlot.startsWith("sat_") ||
    meetup.timeSlot.startsWith("sun_");
  if (member.optedInThisWeekend && isWeekendSlot) {
    score += 5;
  }

  // 4. Group size preference alignment (+8 pts)
  if (
    (member.groupSizePref === "buddy" && meetup.maxParticipants <= 3) ||
    (member.groupSizePref === "small" &&
      meetup.maxParticipants >= 3 &&
      meetup.maxParticipants <= 5) ||
    (member.groupSizePref === "group" && meetup.maxParticipants >= 5)
  ) {
    score += 8;
  }

  // 5. Quorum momentum (+10 pts if 1 away from confirming)
  if (neededForQuorum === 1) {
    score += 10;
    reasons.push("1 more confirms it!");
  } else if (meetup.status === "confirmed") {
    score += 5;
    reasons.push("Confirmed");
  }

  if (myStatus === "invited") {
    score += 6;
    reasons.unshift("Matched for you");
  }

  if (myStatus === "declined") {
    score = Math.min(score, 15);
  }

  if (spotsLeft === 0 && myStatus !== "joined") {
    score = Math.min(score, 25);
  }

  const clamped = Math.max(5, Math.min(99, score));
  if (reasons.length === 0) {
    reasons.push(`${meetup.cohabsCategory} meetup`);
  }

  return {
    meetup,
    score: clamped,
    reasons: reasons.slice(0, 3),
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
    hybridBreakdown,
  };
}

export interface GeneratedMeetupDraft {
  meetup: Omit<MeetupRecord, "createdAt">;
  participantIds: string[];
}

export function generateProactiveMeetups(
  members: CommunityMember[],
  existingMeetups: MeetupRecord[],
  participants: MeetupParticipantRecord[],
  houses: CommunityHouse[],
  options?: {
    focusMemberId?: string;
    maxToGenerate?: number;
  },
): GeneratedMeetupDraft[] {
  const activeMembers = members.filter((m) => !m.isAwayThisWeek);
  const meetupSlotMap = new Map(existingMeetups.map((s) => [s.id, s.timeSlot]));
  const busySlotsByMember = new Map<string, Set<AvailabilitySlot>>();
  for (const p of participants) {
    if (p.status !== "joined") {
      continue;
    }
    const slot = meetupSlotMap.get(p.meetupId);
    if (!slot) {
      continue;
    }
    const set = busySlotsByMember.get(p.memberId) ?? new Set<AvailabilitySlot>();
    set.add(slot);
    busySlotsByMember.set(p.memberId, set);
  }
  const houseCityMap = new Map(houses.map((h) => [h.id, h.city]));
  const existingKeys = new Set(
    existingMeetups
      .filter((s) => s.status !== "cancelled")
      .map((s) => `${s.city.toLowerCase()}::${normalizeTag(s.activityTag)}::${s.timeSlot}`),
  );

  type Cluster = {
    city: string;
    tag: string;
    slot: AvailabilitySlot;
    memberIds: string[];
    focusIncluded: boolean;
    hasWantToTry: boolean;
    isGlobalVirtual: boolean;
  };

  const buckets = new Map<string, Cluster>();
  const focusMemberForScope = options?.focusMemberId
    ? activeMembers.find((m) => m.id === options.focusMemberId)
    : undefined;
  const globalMode = focusMemberForScope?.socialScope === "global_virtual";

  for (const member of activeMembers) {
    const memberCity = globalMode
      ? "Global"
      : (houseCityMap.get(member.houseId) ?? "Brussels");
    const memberTags = Array.from(
      new Set([
        ...member.wantToTry,
        ...member.interests,
        ...(member.clubNames ?? []),
      ]),
    );
    const busySlots = busySlotsByMember.get(member.id);
    for (const slot of member.availability) {
      if (busySlots?.has(slot)) {
        continue;
      }
      for (const tag of memberTags) {
        const key = `${memberCity.toLowerCase()}::${normalizeTag(tag)}::${slot}`;
        if (!globalMode && existingKeys.has(key)) {
          continue;
        }
        const existing = buckets.get(key) ?? {
          city: memberCity,
          tag,
          slot,
          memberIds: [],
          focusIncluded: false,
          hasWantToTry: false,
          isGlobalVirtual: globalMode,
        };
        if (!existing.memberIds.includes(member.id)) {
          existing.memberIds.push(member.id);
        }
        if (options?.focusMemberId === member.id) {
          existing.focusIncluded = true;
        }
        if (
          member.wantToTry.some((w) => normalizeTag(w) === normalizeTag(tag))
        ) {
          existing.hasWantToTry = true;
        }
        buckets.set(key, existing);
      }
    }
  }

  const focusMember = options?.focusMemberId
    ? activeMembers.find((m) => m.id === options.focusMemberId)
    : undefined;
  const declinedPairsForFocus = new Set<string>();
  if (focusMember) {
    const meetupById = new Map(existingMeetups.map((s) => [s.id, s]));
    for (const p of participants) {
      if (p.memberId === focusMember.id && p.status === "declined") {
        const sp = meetupById.get(p.meetupId);
        if (sp) {
          declinedPairsForFocus.add(
            `${normalizeTag(sp.activityTag)}::${sp.timeSlot}`,
          );
        }
      }
    }
  }

  const candidates = Array.from(buckets.values())
    .filter((cluster) => {
      if (cluster.memberIds.length < 2) {
        return false;
      }
      if (
        focusMember &&
        declinedPairsForFocus.has(
          `${normalizeTag(cluster.tag)}::${cluster.slot}`,
        )
      ) {
        return false;
      }
      if (focusMember && !cluster.focusIncluded) {
        return false;
      }
      // Check cross-house eligibility if members span houses
      const clusterMembers = cluster.memberIds
        .map((id) => activeMembers.find((m) => m.id === id))
        .filter((m): m is CommunityMember => m !== undefined);
      const uniqueHouses = new Set(clusterMembers.map((m) => m.houseId));
      if (
        uniqueHouses.size > 1 &&
        clusterMembers.every(
          (m) => m.socialScope === "house_only" || !m.openToCrossHouse,
        )
      ) {
        return false;
      }
      if (
        focusMember &&
        (focusMember.socialScope === "house_only" ||
          !focusMember.openToCrossHouse) &&
        clusterMembers.filter((m) => m.houseId === focusMember.houseId).length < 2
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.focusIncluded !== b.focusIncluded) {
        return a.focusIncluded ? -1 : 1;
      }
      if (a.hasWantToTry !== b.hasWantToTry) {
        return a.hasWantToTry ? -1 : 1;
      }
      return b.memberIds.length - a.memberIds.length;
    });

  const maxToGenerate = options?.maxToGenerate ?? 3;
  const generated: GeneratedMeetupDraft[] = [];
  const usedSlotsForFocus = new Set<AvailabilitySlot>();

  for (const cluster of candidates) {
    if (generated.length >= maxToGenerate) {
      break;
    }
    if (focusMember && usedSlotsForFocus.has(cluster.slot)) {
      continue;
    }

    const rawClusterMembers = cluster.memberIds
      .map((id) => activeMembers.find((m) => m.id === id))
      .filter((m): m is CommunityMember => m !== undefined);

    const eligibleClusterMembers =
      focusMember &&
      (focusMember.socialScope === "house_only" ||
        !focusMember.openToCrossHouse)
        ? rawClusterMembers.filter((m) => m.houseId === focusMember.houseId)
        : rawClusterMembers;

    const prioritized = [...eligibleClusterMembers].sort((a, b) => {
      if (a.optedInThisWeekend !== b.optedInThisWeekend) {
        return a.optedInThisWeekend ? -1 : 1;
      }
      return 0;
    });

    const wantsLargeGroup =
      prioritized.length >= 6 ||
      prioritized.filter((m) => m.groupSizePref === "group").length >
        prioritized.length / 2;
    const capSize = wantsLargeGroup ? 8 : 6;
    const selectedMembers = prioritized.slice(0, capSize);
    const selectedIds = selectedMembers.map((m) => m.id);
    if (selectedIds.length < 2) {
      continue;
    }
    const clusterMembers = selectedMembers;

    // Choose host house with the most members in cluster (or focus member's house)
    const houseCounts = new Map<string, number>();
    for (const m of clusterMembers) {
      houseCounts.set(m.houseId, (houseCounts.get(m.houseId) ?? 0) + 1);
    }
    let hostHouseId = focusMember?.houseId ?? clusterMembers[0].houseId;
    let bestCount = -1;
    for (const [hid, count] of houseCounts.entries()) {
      if (count > bestCount) {
        bestCount = count;
        hostHouseId = hid;
      }
    }

    const hostHouse =
      houses.find((h) => h.id === hostHouseId) ?? houses[0];
    const slotMeta = getSlotMeta(cluster.slot);
    const category = inferCategoryForTag(cluster.tag);
    const houseNamesCount = new Set(clusterMembers.map((m) => m.houseId)).size;

    const minParticipants =
      selectedIds.length >= 6
        ? 4
        : wantsLargeGroup
          ? 4
          : Math.min(3, Math.max(2, selectedIds.length - 1));
    const maxParticipants = wantsLargeGroup
      ? 8
      : Math.max(minParticipants + 1, Math.min(8, selectedIds.length + 1));

    const safeTagSlug = normalizeTag(cluster.tag).replace(/[^a-z0-9]+/g, "-");
    const id = `mtp_auto_${safeTagSlug}_${cluster.slot}_${Math.abs(
      selectedIds.join("-").length * 31 + existingMeetups.length + generated.length,
    )}`;

    const title = cluster.isGlobalVirtual
      ? `Global Virtual ${cluster.tag} Session (${slotMeta.shortLabel})`
      : buildGeneratedTitle(cluster.tag, slotMeta.shortLabel);
    const isGlobalVirtual = cluster.isGlobalVirtual;
    const videoLink = isGlobalVirtual ? generateVideoCallLink(id, title) : null;
    const scope = isGlobalVirtual
      ? ("global_virtual" as const)
      : houseNamesCount <= 1
        ? ("house_only" as const)
        : ("city" as const);
    const description = isGlobalVirtual
      ? `Global virtual meetup linking ${selectedIds.length} Cohabs residents across countries on ${slotMeta.shortLabel} (${cluster.tag}).`
      : houseNamesCount > 1
        ? `Auto-matched ${selectedIds.length} residents across ${houseNamesCount} ${cluster.city} houses free on ${slotMeta.shortLabel} who share ${cluster.tag}.`
        : `Auto-matched ${selectedIds.length} housemates in ${hostHouse?.name ?? "your house"} free on ${slotMeta.shortLabel} for ${cluster.tag}.`;

    const lowerTag = cluster.tag.toLowerCase();
    const autoKit =
      !isGlobalVirtual &&
      isFoodOrDinnerMeetup({
        title,
        activityTag: cluster.tag,
        description,
        scope,
      })
        ? createDinnerKitFromPreset(
            lowerTag.includes("sourdough") ? "sourdough" : "ramen",
            clusterMembers[0].id,
            clusterMembers[0].name,
          )
        : null;

    generated.push({
      meetup: {
        id,
        city: hostHouse?.city ?? (isGlobalVirtual ? "Brussels" : cluster.city),
        houseId: hostHouseId,
        title,
        activityTag: cluster.tag,
        cohabsCategory: category,
        description,
        timeSlot: cluster.slot,
        scheduledLabel: slotMeta.defaultScheduleLabel,
        location: isGlobalVirtual
          ? "Global Video Room (Live Link)"
          : `${hostHouse?.name ?? "Cohabs House"} Living Room`,
        minParticipants,
        maxParticipants,
        status: "suggested",
        origin: isGlobalVirtual ? "coffee_roulette" : "auto_match",
        createdByMemberId: selectedIds[0],
        finalizedPlan: "",
        dinnerKit: autoKit,
        scope,
        videoLink,
        aiWhyMatched: `Matched ${selectedIds.length} residents on ${slotMeta.shortLabel} & ${cluster.tag}.`,
        estimatedCost: "Free",
      },
      participantIds: selectedIds,
    });

    if (focusMember) {
      usedSlotsForFocus.add(cluster.slot);
    }
    existingKeys.add(`${cluster.city.toLowerCase()}::${normalizeTag(cluster.tag)}::${cluster.slot}`);
  }

  // Fallback: if a focus member was requested (e.g. isolated resident rescue) and still had 0 drafts,
  // pair them with an ambassador or top compatible resident on their first free slot.
  if (focusMember && generated.length === 0 && activeMembers.length > 1) {
    const buddyMatches = computeBuddyMatches(focusMember, activeMembers, houses);
    const topBuddy = buddyMatches[0];
    if (topBuddy) {
      const slot =
        topBuddy.sharedSlots[0] ?? focusMember.availability[0] ?? "sat_aft";
      const slotMeta = getSlotMeta(slot);
      const tag = topBuddy.suggestedActivity;
      const hostHouse =
        houses.find((h) => h.id === focusMember.houseId) ?? houses[0];

      generated.push({
        meetup: {
          id: `mtp_rescue_${focusMember.id}_${slot}_${existingMeetups.length}`,
          city: hostHouse?.city ?? "Brussels",
          houseId: focusMember.houseId,
          title: `${tag} Coffee & Intro with ${topBuddy.member.name.split(" ")[0]}`,
          activityTag: tag,
          cohabsCategory: inferCategoryForTag(tag),
          description: `Personal 2-person buddy Meetup matched around ${slotMeta.shortLabel} and shared ${tag}.`,
          timeSlot: slot,
          scheduledLabel: slotMeta.defaultScheduleLabel,
          location: `${hostHouse?.name ?? "Cohabs House"} Kitchen`,
          minParticipants: 2,
          maxParticipants: 3,
          status: "suggested",
          origin: "auto_match",
          createdByMemberId: topBuddy.member.id,
          finalizedPlan: "",
          dinnerKit: null,
        },
        participantIds: [topBuddy.member.id, focusMember.id],
      });
    }
  }

  void participants;
  return generated;
}

function buildGeneratedTitle(tag: string, shortSlot: string): string {
  const lower = tag.toLowerCase();
  if (lower.includes("run")) {
    return `${shortSlot} 5K Accountability Run`;
  }
  if (lower.includes("cook") || lower.includes("sourdough")) {
    return `${shortSlot} Shared ${tag} Table`;
  }
  if (lower.includes("padel")) {
    return `${shortSlot} Padel Small-Group Match`;
  }
  if (lower.includes("coffee") || lower.includes("founder")) {
    return `${shortSlot} Espresso & Catch-Up`;
  }
  if (lower.includes("photo")) {
    return `${shortSlot} Neighborhood Photo Stroll`;
  }
  if (lower.includes("board")) {
    return `${shortSlot} Small-Table Board Games`;
  }
  return `${shortSlot} ${tag} Micro-Meetup`;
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
    if (candidate.id === activeMember.id || candidate.isAwayThisWeek) {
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

export function computeCommunityHealth(
  houses: CommunityHouse[],
  members: CommunityMember[],
  meetups: MeetupRecord[],
  participants: MeetupParticipantRecord[],
): CommunityHealthReport {
  const joinedMeetupIdsByMember = new Map<string, Set<string>>();
  for (const p of participants) {
    if (p.status === "joined") {
      const set = joinedMeetupIdsByMember.get(p.memberId) ?? new Set<string>();
      set.add(p.meetupId);
      joinedMeetupIdsByMember.set(p.memberId, set);
    }
  }

  const activeMeetups = meetups.filter((s) => s.status !== "cancelled");
  const confirmedMeetups = activeMeetups.filter((s) => s.status === "confirmed");
  const autoMatchedMeetups = activeMeetups.filter(
    (s) => s.origin === "auto_match" || s.origin === "coffee_roulette",
  );

  const memberHouseMap = new Map(members.map((m) => [m.id, m.houseId]));
  let crossHouseLinksCount = 0;
  for (const meetup of activeMeetups) {
    const joined = participants.filter(
      (p) => p.meetupId === meetup.id && p.status === "joined",
    );
    for (const p of joined) {
      const mHouse = memberHouseMap.get(p.memberId);
      if (mHouse && mHouse !== meetup.houseId) {
        crossHouseLinksCount += 1;
      }
    }
  }

  const totalJoinedLinks = participants.filter(
    (p) => p.status === "joined",
  ).length;
  const crossHousePct =
    totalJoinedLinks > 0
      ? Math.round((crossHouseLinksCount / totalJoinedLinks) * 100)
      : 0;

  const isolatedResidents: CommunityMember[] = [];
  const houseMetrics: HouseHealthMetric[] = houses.map((house) => {
    const hMembers = members.filter((m) => m.houseId === house.id);
    const hHome = hMembers.filter((m) => !m.isAwayThisWeek);
    const engaged = hHome.filter(
      (m) => (joinedMeetupIdsByMember.get(m.id)?.size ?? 0) > 0,
    );
    const isolated = hHome.filter(
      (m) => (joinedMeetupIdsByMember.get(m.id)?.size ?? 0) === 0,
    );
    isolatedResidents.push(...isolated);

    const hMeetups = activeMeetups.filter((s) => s.houseId === house.id);
    const hConfirmed = hMeetups.filter((s) => s.status === "confirmed");

    return {
      houseId: house.id,
      houseName: house.name,
      city: house.city,
      neighborhood: house.neighborhood,
      atmosphere: house.atmosphere,
      totalMembers: hMembers.length,
      homeMembers: hHome.length,
      engagedMembers: engaged.length,
      engagementRatePct:
        hHome.length > 0 ? Math.round((engaged.length / hHome.length) * 100) : 0,
      isolatedMembers: isolated,
      activeMeetupsCount: hMeetups.length,
      confirmedMeetupsCount: hConfirmed.length,
      occupancyPct: house.occupancyPct,
      openTicketCount: house.openTicketCount,
    };
  });

  const homeMembers = members.filter((m) => !m.isAwayThisWeek);
  const engagedMembers = homeMembers.filter(
    (m) => (joinedMeetupIdsByMember.get(m.id)?.size ?? 0) > 0,
  ).length;
  const overallEngagementPct =
    homeMembers.length > 0
      ? Math.round((engagedMembers / homeMembers.length) * 100)
      : 0;

  const optedInWeekendCount = homeMembers.filter(
    (m) => m.optedInThisWeekend,
  ).length;
  const inHouseOnlyCount = members.filter(
    (m) => m.socialScope === "house_only" || !m.openToCrossHouse,
  ).length;
  const activeMeetupIdSet = new Set(activeMeetups.map((s) => s.id));
  const activeJoinedLinks = participants.filter(
    (p) => p.status === "joined" && activeMeetupIdSet.has(p.meetupId),
  );
  const lockedInCount = activeJoinedLinks.filter(
    (p) => p.commitmentStatus === "locked_in",
  ).length;
  const lockedInRatePct =
    activeJoinedLinks.length > 0
      ? Math.round((lockedInCount / activeJoinedLinks.length) * 100)
      : 0;

  // Ops Business Value estimates:
  // ~2.5h of Community Manager scheduling saved per auto-matched micro-event
  // Engaged members who stay 3 extra months at ~€950 avg rent
  const cmHoursSaved = Number((autoMatchedMeetups.length * 2.5).toFixed(1));
  const estimatedRetentionEur = engagedMembers * 950;

  // Real stay-length tracking from leases.csv (Section 3)
  const meetupUserStays: number[] = [];
  const nonUserStays: number[] = [];
  for (const m of members) {
    const stay = typeof m.stayMonths === "number" ? m.stayMonths : 6;
    const isUser = (joinedMeetupIdsByMember.get(m.id)?.size ?? 0) > 0;
    if (isUser) {
      meetupUserStays.push(stay);
    } else {
      nonUserStays.push(stay);
    }
  }
  const avg = (arr: number[]) =>
    arr.length > 0
      ? Number((arr.reduce((sum, v) => sum + v, 0) / arr.length).toFixed(1))
      : 0;
  const meetupUsersAvgStayMonths = avg(meetupUserStays);
  const nonUsersAvgStayMonths = avg(nonUserStays);
  const stayLengthLiftMonths = Number(
    (meetupUsersAvgStayMonths - nonUsersAvgStayMonths).toFixed(1),
  );
  const renewalRiskCount = isolatedResidents.filter((m) =>
    Boolean(m.leaseEndDate && m.leaseEndDate <= "2027-03-01"),
  ).length;

  return {
    totalMembers: members.length,
    homeMembers: homeMembers.length,
    engagedMembers,
    overallEngagementPct,
    isolatedResidents,
    crossHouseLinksCount,
    crossHousePct,
    autoMatchedMeetupsCount: autoMatchedMeetups.length,
    confirmedMeetupsCount: confirmedMeetups.length,
    cmHoursSaved,
    estimatedRetentionEur,
    optedInWeekendCount,
    lockedInCount,
    lockedInRatePct,
    inHouseOnlyCount,
    meetupUsersAvgStayMonths,
    nonUsersAvgStayMonths,
    stayLengthLiftMonths,
    renewalRiskCount,
    houseMetrics,
  };
}

export interface DinnerKitPreset {
  key: string;
  recipeName: string;
  totalBoxEur: number;
  items: { id: string; name: string; qty: string }[];
}

export const DINNER_KIT_PRESETS: DinnerKitPreset[] = [
  {
    key: "ramen",
    recipeName: "Homemade Miso Ramen & Crispy Tofu Kit",
    totalBoxEur: 32.0,
    items: [
      { id: "dk_1", name: "Fresh Ramen Noodles & Miso Paste", qty: "1 pack" },
      { id: "dk_2", name: "Shiitake Mushrooms & Bok Choy", qty: "500g" },
      { id: "dk_3", name: "Smoked Tofu & Free-Range Eggs", qty: "6 pcs" },
      { id: "dk_4", name: "Scallions, Sesame & Chili Crisp", qty: "1 jar" },
    ],
  },
  {
    key: "pasta",
    recipeName: "Fresh Cacio e Pepe & Burrata Night",
    totalBoxEur: 28.5,
    items: [
      { id: "dk_1", name: "Artisan Tonnarelli Pasta", qty: "800g" },
      { id: "dk_2", name: "Pecorino Romano & Black Pepper", qty: "250g" },
      { id: "dk_3", name: "Burrata & Cherry Tomatoes", qty: "2 packs" },
      { id: "dk_4", name: "Sourdough Baguette & Olive Oil", qty: "2 loaves" },
    ],
  },
  {
    key: "sourdough",
    recipeName: "Sourdough & Roasted Tomato Soup Kit",
    totalBoxEur: 24.0,
    items: [
      { id: "dk_1", name: "Organic Bread Flour & Starter", qty: "1.5kg" },
      { id: "dk_2", name: "San Marzano Tomatoes & Garlic", qty: "3 tins" },
      { id: "dk_3", name: "Fresh Basil & Plant Cream", qty: "1 bunch" },
    ],
  },
  {
    key: "tacos",
    recipeName: "Brussels Veggie Tacos & Guac Fiesta",
    totalBoxEur: 29.5,
    items: [
      { id: "dk_1", name: "Corn Tortillas & Black Beans", qty: "2 packs" },
      { id: "dk_2", name: "Avocados, Lime & Cilantro", qty: "4 pcs" },
      { id: "dk_3", name: "Smoky Chipotle Mushrooms & Peppers", qty: "600g" },
      { id: "dk_4", name: "Feta / Plant Cheese & Salsa", qty: "1 jar" },
    ],
  },
];

export function createDinnerKitFromPreset(
  presetKey: string,
  hostMemberId?: string | null,
  hostMemberName?: string | null,
): DinnerKitConfig {
  const preset =
    DINNER_KIT_PRESETS.find((p) => p.key === presetKey) ?? DINNER_KIT_PRESETS[0];
  const hostFirst = hostMemberName ? hostMemberName.split(" ")[0] : null;
  return {
    enabled: true,
    mode: "bring_items",
    recipeName: preset.recipeName,
    totalBoxEur: preset.totalBoxEur,
    items: preset.items.map((item, idx) => ({
      id: item.id,
      name: item.name,
      qty: item.qty,
      claimedByMemberId: idx === 0 && hostMemberId ? hostMemberId : null,
      claimedByName: idx === 0 && hostFirst ? hostFirst : null,
    })),
  };
}

function distributeEvenCents(totalCents: number, count: number): number[] {
  if (count <= 0) return [];
  const base = Math.floor(totalCents / count);
  const remainder = totalCents - base * count;
  return Array.from({ length: count }, (_, idx) =>
    idx < remainder ? base + 1 : base,
  );
}

export interface DinnerKitLogisticsSummary {
  headcount: number;
  totalEur: number;
  perPersonSharesEur: number[];
  perPersonLabel: string;
  claimedCount: number;
  totalItems: number;
  dietaryAlerts: string[];
  whatsAppShoppingText: string;
}

export function computeDinnerKitLogistics(
  kit: DinnerKitConfig,
  joinedMembers: CommunityMember[],
  meetupTitle?: string,
): DinnerKitLogisticsSummary {
  const headcount = Math.max(1, joinedMembers.length);
  const totalCents = Math.round(kit.totalBoxEur * 100);
  const centShares = distributeEvenCents(totalCents, headcount);
  const perPersonSharesEur = centShares.map((c) => Number((c / 100).toFixed(2)));
  const minShare = perPersonSharesEur[perPersonSharesEur.length - 1] ?? kit.totalBoxEur;
  const maxShare = perPersonSharesEur[0] ?? kit.totalBoxEur;
  const perPersonLabel =
    minShare === maxShare
      ? `€${minShare.toFixed(2)}/person`
      : `€${minShare.toFixed(2)}–€${maxShare.toFixed(2)}/person`;

  const veganCount = joinedMembers.filter((m) => m.dietary === "vegan").length;
  const vegCount = joinedMembers.filter((m) => m.dietary === "vegetarian").length;
  const pescCount = joinedMembers.filter((m) => m.dietary === "pescetarian").length;

  const dietaryAlerts: string[] = [];
  if (veganCount > 0) {
    dietaryAlerts.push(`${veganCount} Vegan — plant-based protein & dairy swap included`);
  }
  if (vegCount > 0) {
    dietaryAlerts.push(`${vegCount} Vegetarian — meat-free prep`);
  }
  if (pescCount > 0) {
    dietaryAlerts.push(`${pescCount} Pescetarian`);
  }

  const claimedCount = kit.items.filter((i) => Boolean(i.claimedByMemberId)).length;
  const lines = [
    `🍽️ *Cohabs HelloFresh Kit: ${kit.recipeName}*`,
    ...(meetupTitle ? [`✨ Event: ${meetupTitle}`] : []),
    `👥 Crew: ${headcount} (${perPersonLabel} · Total €${kit.totalBoxEur.toFixed(2)})`,
    ...(dietaryAlerts.length > 0 ? [`🥗 Dietary: ${dietaryAlerts.join(" · ")}`] : []),
    kit.mode === "cohabs_box"
      ? "📦 Mode: Shared Cohabs Dinner Box (delivered to kitchen)"
      : "🛒 Mode: Split Ingredients (Who Brings What):",
    ...kit.items.map(
      (i) =>
        `• ${i.name} (${i.qty}) — ${i.claimedByName ? `✅ ${i.claimedByName}` : "⬜ Open"}`,
    ),
  ];

  return {
    headcount,
    totalEur: kit.totalBoxEur,
    perPersonSharesEur,
    perPersonLabel,
    claimedCount,
    totalItems: kit.items.length,
    dietaryAlerts,
    whatsAppShoppingText: lines.join("\n"),
  };
}

export function buildMeetupWhatsAppText(
  meetup: MeetupRecord,
  hostHouseName: string,
  participantNames: string[],
): string {
  const lines = [
    `✨ *Cohabs Meetups: ${meetup.title}*`,
    `🏷️ Pillar: ${meetup.cohabsCategory} · ${meetup.activityTag}`,
    `🗓️ When: ${meetup.scheduledLabel}`,
    `📍 Where: ${meetup.location} (${hostHouseName})`,
    `👥 Crew (${participantNames.length}/${meetup.maxParticipants}): ${participantNames.join(", ") || "Open"}`,
    "",
    meetup.description,
  ];
  return lines.join("\n");
}

export function buildMeetupIcs(
  meetup: MeetupRecord,
  hostHouseName: string,
): string {
  const now = new Date();
  const start = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  start.setUTCHours(10, 0, 0, 0);
  const end = new Date(start.getTime() + 60 * 60 * 1000);

  const fmt = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");

  const escape = (val: string) =>
    val.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Cohabs Meetups//Brussels Community//EN",
    "BEGIN:VEVENT",
    `UID:${meetup.id}@cohabs-meetup`,
    `DTSTAMP:${fmt(now)}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${escape(meetup.title)}`,
    `LOCATION:${escape(`${meetup.location} (${hostHouseName})`)}`,
    `DESCRIPTION:${escape(`${meetup.scheduledLabel} - ${meetup.description}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
