import type {
  AvailabilitySlot,
  AvailabilitySlotMeta,
  BudgetPref,
  BuddyMatch,
  CohabsCategory,
  CommunityHealthReport,
  CommunityHouse,
  CommunityMember,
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
    defaultScheduleLabel: "Wed 16 Dec · 07:30",
  },
  {
    id: "lunch_break",
    label: "Weekday Lunch Break (12:30)",
    shortLabel: "Weekday Lunch",
    defaultScheduleLabel: "Thu 17 Dec · 12:30",
  },
  {
    id: "weekday_eve",
    label: "Weekday Evenings (19:00)",
    shortLabel: "Weekday Evenings",
    defaultScheduleLabel: "Wed 16 Dec · 19:00",
  },
  {
    id: "fri_eve",
    label: "Friday Evening (19:30)",
    shortLabel: "Friday Evening",
    defaultScheduleLabel: "Fri 18 Dec · 19:30",
  },
  {
    id: "sat_morn",
    label: "Saturday Morning (10:00)",
    shortLabel: "Saturday Morning",
    defaultScheduleLabel: "Sat 19 Dec · 10:00",
  },
  {
    id: "sat_aft",
    label: "Saturday Afternoon (15:00)",
    shortLabel: "Saturday Afternoon",
    defaultScheduleLabel: "Sat 19 Dec · 15:00",
  },
  {
    id: "sat_eve",
    label: "Saturday Evening (20:00)",
    shortLabel: "Saturday Evening",
    defaultScheduleLabel: "Sat 19 Dec · 20:00",
  },
  {
    id: "sun_morn",
    label: "Sunday Morning (10:30)",
    shortLabel: "Sunday Morning",
    defaultScheduleLabel: "Sun 20 Dec · 10:30",
  },
  {
    id: "sun_aft",
    label: "Sunday Afternoon (15:00)",
    shortLabel: "Sunday Afternoon",
    defaultScheduleLabel: "Sun 20 Dec · 15:00",
  },
  {
    id: "sun_eve",
    label: "Sunday Evening (18:30)",
    shortLabel: "Sunday Evening",
    defaultScheduleLabel: "Sun 20 Dec · 18:30",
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
  ["cooking", "sourdough", "baking", "dinner", "ramen", "pasta", "tacos", "butter", "food"],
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

const PERK_DEFAULT_COST_EUR: Record<string, number> = {
  "animo-studios": 15,
  "bar-and-beurre": 6,
  buddy: 0,
  "chouette-canette": 6,
  "comic-sans": 8,
  "cups-and-rolls": 5,
  darts: 8,
  forcado: 5,
  gringo: 12,
  "happy-hours-market": 4,
  "la-source-beer-co": 9,
  "la-tricoterie": 7,
  "le-17-45": 16,
  "olive-oil-from-the-sea": 8,
  "paname-kebab": 10,
  "share-and-fun": 8,
  soon: 5,
  swapfiets: 0,
  tanto: 14,
  "tero-padel": 10,
  "the-unusual": 10,
  "woodpecker-family": 8,
};

export function getBudgetLimitEur(pref?: BudgetPref): number {
  if (pref === "free") {
    return 0;
  }
  if (pref === "up_to_15") {
    return 15;
  }
  return Number.POSITIVE_INFINITY;
}

export function formatEstimatedCostLabel(costEur?: number): string {
  if (!costEur || costEur <= 0) {
    return "Free";
  }
  return `~€${Math.round(costEur)} p.p.`;
}

export function formatScheduledWithDate(
  scheduledLabel: string,
  timeSlot: AvailabilitySlot,
): string {
  const trimmed = scheduledLabel.trim();
  if (/\d{1,2}\s+[A-Za-z]{3}/.test(trimmed)) {
    return trimmed;
  }
  const slotDatePrefix = getSlotMeta(timeSlot).defaultScheduleLabel.split(" · ")[0];
  const timeMatch = trimmed.match(/(\d{1,2}:\d{2})/);
  return timeMatch
    ? `${slotDatePrefix} · ${timeMatch[1]}`
    : getSlotMeta(timeSlot).defaultScheduleLabel;
}

export function inferMeetupCostEur(
  meetup: Pick<
    MeetupRecord,
    "activityTag" | "partnerPerkId" | "estimatedCostEur" | "scope" | "title"
  >,
): number {
  if (
    typeof meetup.estimatedCostEur === "number" &&
    meetup.estimatedCostEur >= 0
  ) {
    return meetup.estimatedCostEur;
  }
  if (meetup.scope === "global_virtual") {
    return 0;
  }
  if (meetup.partnerPerkId && meetup.partnerPerkId in PERK_DEFAULT_COST_EUR) {
    return PERK_DEFAULT_COST_EUR[meetup.partnerPerkId];
  }
  const tag = `${meetup.activityTag} ${meetup.title}`.toLowerCase();
  if (
    tag.includes("run") ||
    tag.includes("walk") ||
    tag.includes("language") ||
    tag.includes("book") ||
    tag.includes("founder") ||
    tag.includes("virtual")
  ) {
    return 0;
  }
  if (tag.includes("padel") || tag.includes("climb")) {
    return 12;
  }
  if (
    tag.includes("cook") ||
    tag.includes("dinner") ||
    tag.includes("sourdough")
  ) {
    return 8;
  }
  if (
    tag.includes("coffee") ||
    tag.includes("espresso") ||
    tag.includes("brunch")
  ) {
    return 5;
  }
  if (
    tag.includes("cinema") ||
    tag.includes("art") ||
    tag.includes("pottery")
  ) {
    return 10;
  }
  return 6;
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
    const minBudgetLimit = Math.min(
      ...clusterMembers.map((m) => getBudgetLimitEur(m.budgetPref)),
    );
    const rawInferredCost = inferMeetupCostEur({
      activityTag: cluster.tag,
      partnerPerkId: null,
      estimatedCostEur: undefined,
      scope: cluster.isGlobalVirtual ? "global_virtual" : "city",
      title: cluster.tag,
    });
    if (
      !cluster.isGlobalVirtual &&
      Number.isFinite(minBudgetLimit) &&
      rawInferredCost > minBudgetLimit
    ) {
      continue;
    }
    const inferredLocation = cluster.isGlobalVirtual
      ? "Global Video Room (Live Link)"
      : getLocationForActivity(
          cluster.tag,
          hostHouse?.name ?? "Cohabs House",
          hostHouse?.neighborhood ?? hostHouse?.city ?? "Brussels",
        );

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
        location: inferredLocation,
        minParticipants,
        maxParticipants,
        status: "suggested",
        origin: isGlobalVirtual ? "coffee_roulette" : "auto_match",
        createdByMemberId: selectedIds[0],
        finalizedPlan: "",
        scope,
        videoLink,
        estimatedCostEur: rawInferredCost,
        aiWhyMatched: `Matched ${selectedIds.length} residents on ${slotMeta.shortLabel} & ${cluster.tag}.`,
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
        },
        participantIds: [topBuddy.member.id, focusMember.id],
      });
    }
  }

  void participants;
  return generated;
}

function getLocationForActivity(
  tag: string,
  houseName: string,
  neighborhood: string,
): string {
  const lower = tag.toLowerCase();
  if (lower.includes("run")) {
    return `Meet outside ${houseName} · ${neighborhood}`;
  }
  if (
    lower.includes("cook") ||
    lower.includes("sourdough") ||
    lower.includes("board")
  ) {
    return `${houseName} Kitchen & Dining Room`;
  }
  if (lower.includes("padel")) {
    return `Tero Padel Louise (${neighborhood})`;
  }
  if (lower.includes("climb") || lower.includes("boulder")) {
    return `Arkose / Bouldering Gym (${neighborhood})`;
  }
  if (lower.includes("coffee") || lower.includes("book")) {
    return `Neighborhood Café near ${houseName}`;
  }
  if (lower.includes("photo") || lower.includes("art")) {
    return `${neighborhood} Studio Walk`;
  }
  return `${houseName} Living Room`;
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

export function computeCommunityHealth(
  houses: CommunityHouse[],
  members: CommunityMember[],
  meetups: MeetupRecord[],
  participants: MeetupParticipantRecord[],
): CommunityHealthReport {
  const realHouses = houses.filter(
    (h) => !/maison\s+louise/i.test(h.name) && !/maison-louise/i.test(h.id),
  );
  const realHouseIds = new Set(realHouses.map((h) => h.id));
  const realMembers = members.filter((m) => realHouseIds.has(m.houseId));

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

  const memberHouseMap = new Map(realMembers.map((m) => [m.id, m.houseId]));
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
  const houseMetrics: HouseHealthMetric[] = realHouses.map((house) => {
    const hMembers = realMembers.filter((m) => m.houseId === house.id);
    const hHome = hMembers.filter((m) => !m.isAwayThisWeek);
    const engaged = hMembers.filter(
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
      homeMembers: hMembers.length,
      engagedMembers: engaged.length,
      engagementRatePct:
        hMembers.length > 0 ? Math.round((engaged.length / hMembers.length) * 100) : 0,
      isolatedMembers: isolated,
      activeMeetupsCount: hMeetups.length,
      confirmedMeetupsCount: hConfirmed.length,
      occupancyPct: house.occupancyPct,
      openTicketCount: house.openTicketCount,
    };
  });

  // Sort watchlist so leases ending <= 60 days appear at the very top
  isolatedResidents.sort((a, b) => {
    const aEnding = Boolean(a.leaseEndDate && a.leaseEndDate <= "2027-02-10");
    const bEnding = Boolean(b.leaseEndDate && b.leaseEndDate <= "2027-02-10");
    if (aEnding !== bEnding) {
      return aEnding ? -1 : 1;
    }
    const aDate = a.leaseEndDate ?? "9999-12-31";
    const bDate = b.leaseEndDate ?? "9999-12-31";
    return aDate.localeCompare(bDate);
  });

  const homeMembers = realMembers.filter((m) => !m.isAwayThisWeek);
  const engagedMembers = realMembers.filter(
    (m) => (joinedMeetupIdsByMember.get(m.id)?.size ?? 0) > 0,
  ).length;
  const overallEngagementPct =
    realMembers.length > 0
      ? Math.round((engagedMembers / realMembers.length) * 100)
      : 0;
  const activeLast30DaysPct = overallEngagementPct;

  const optedInWeekendCount = homeMembers.filter(
    (m) => m.optedInThisWeekend,
  ).length;
  const inHouseOnlyCount = realMembers.filter(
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

  const cmHoursSaved = Number((autoMatchedMeetups.length * 2.5).toFixed(1));
  const estimatedRetentionEur = engagedMembers * 950;

  // Compute stay months directly from (move-out date or today) minus move-in date
  const todayMs = Date.now();
  const computeStayMonths = (m: CommunityMember): number => {
    if (m.moveInDate) {
      const startMs = Date.parse(m.moveInDate);
      const endMs = m.moveOutDate ? Date.parse(m.moveOutDate) : todayMs;
      if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs) {
        return Number(((endMs - startMs) / (1000 * 60 * 60 * 24 * 30.4375)).toFixed(1));
      }
    }
    return typeof m.stayMonths === "number" ? m.stayMonths : 6;
  };

  const allStays: number[] = [];
  const meetupUserStays: number[] = [];
  const nonUserStays: number[] = [];
  for (const m of realMembers) {
    const stay = computeStayMonths(m);
    allStays.push(stay);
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
  const avgStayMonths = avg(allStays);
  const meetupUsersAvgStayMonths = avg(meetupUserStays);
  const nonUsersAvgStayMonths = avg(nonUserStays);
  const stayLengthLiftMonths = Number(
    (meetupUsersAvgStayMonths - nonUsersAvgStayMonths).toFixed(1),
  );
  const renewalRiskCount = isolatedResidents.filter((m) =>
    Boolean(m.leaseEndDate && m.leaseEndDate <= "2027-02-10"),
  ).length;

  return {
    totalMembers: realMembers.length,
    homeMembers: homeMembers.length,
    engagedMembers,
    overallEngagementPct,
    activeLast30DaysPct,
    avgStayMonths,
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
