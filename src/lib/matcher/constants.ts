import type {
  AvailabilitySlot,
  AvailabilitySlotMeta,
  BudgetPref,
  CohabsCategory,
  CommunityMember,
  MeetupRecord,
  SuggestionBudgetStatus,
} from "../community-types.ts";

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

export const TAG_SYNONYMS: Record<string, string[]> = {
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


export const CONCEPT_AXES: string[][] = [
  ["running", "run", "5k", "padel", "climbing", "bouldering", "yoga", "sport", "bike", "gym", "wellness"],
  ["cooking", "sourdough", "baking", "dinner", "ramen", "pasta", "tacos", "butter", "food"],
  ["coffee", "espresso", "matcha", "cafe", "pastry", "pasteis", "brunch", "rolls"],
  ["board games", "board game strategy", "darts", "arcade", "quiz", "trivia", "game", "social"],
  ["photography", "film photography", "art", "pottery", "cinema", "theater", "improv", "concert", "music", "jazz"],
  ["tech", "founder", "cowork", "remote", "books", "reading", "language exchange", "travel"],
];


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

export function normalizeTag(value: string): string {
  return value.trim().toLowerCase();
}

