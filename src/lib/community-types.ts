export type DietaryTag = "vegan" | "vegetarian" | "pescetarian" | "none";

export type CohabsCategory = "Move" | "Create" | "Connect";

export type AvailabilitySlot =
  | "weekday_morn"
  | "lunch_break"
  | "weekday_eve"
  | "fri_eve"
  | "sat_morn"
  | "sat_aft"
  | "sat_eve"
  | "sun_morn"
  | "sun_aft"
  | "sun_eve";

export type GroupSizePref = "buddy" | "small" | "group" | "any";

export type BudgetPref = "free" | "up_to_15" | "15_plus" | "any";

export const BUDGET_OPTIONS: { id: BudgetPref; label: string }[] = [
  { id: "free", label: "Free" },
  { id: "up_to_15", label: "Up to €15" },
  { id: "15_plus", label: "€15+" },
  { id: "any", label: "Any" },
];

export type MeetupStatus = "suggested" | "confirmed" | "completed" | "cancelled";

export type MeetupOrigin =
  | "auto_match"
  | "member_meetup"
  | "ambassador"
  | "coffee_roulette";

export type ParticipantStatus = "invited" | "joined" | "declined";

export type SocialScope = "house_only" | "city" | "global_virtual";

export type NotificationDelivery = "instant" | "batched_digest" | "in_app_only";

export interface PartnerRecord {
  id: string;
  name: string;
  category: string;
  city: string;
  offerHeadline: string;
  description: string;
  offerTerms: string[];
  promoCode?: string | null;
  websiteUrl: string;
  isFeaturedSponsor: boolean;
}

export interface SuggestionBudgetStatus {
  canSuggest: boolean;
  remainingSuggestions: number;
  canNotify: boolean;
  remainingNotifications: number;
  inQuietHours: boolean;
  suppressReason: string | null;
}

export interface HybridScoreBreakdown {
  interestEmbedding: number;
  availability: number;
  perkFit: number;
  novelty: number;
  total: number;
}

export interface GeminiMatchProposal {
  title: string;
  suggested_venue_or_perk: string;
  time_slot: AvailabilitySlot;
  scheduled_label: string;
  short_pitch: string;
  why_you_matched: string;
  activity_tag: string;
  cohabs_category: CohabsCategory;
  partner_perk_id: string | null;
  hybrid_score: HybridScoreBreakdown;
  matched_member_ids: string[];
  video_link: string | null;
}

export type GeminiMatchEngineMode =
  | "gemini_live"
  | "deterministic_fallback"
  | "suppressed";

export type CommitmentStatus = "tentative" | "locked_in";

export interface AvailabilitySlotMeta {
  id: AvailabilitySlot;
  label: string;
  shortLabel: string;
  defaultScheduleLabel: string;
}

export const AVAILABILITY_SLOTS: AvailabilitySlotMeta[] = [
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

export const INTEREST_EMOJIS: Record<string, string> = {
  Cooking: "🍳",
  Running: "🏃",
  Climbing: "🧗",
  "Board games": "🎲",
  Photography: "📸",
  Tech: "💻",
  Yoga: "🧘",
  Books: "📚",
  Music: "🎵",
  Cinema: "🎬",
  Art: "🎨",
  Travel: "✈️",
  Coffee: "☕",
  Padel: "🎾",
};

export const WANT_TO_TRY_EMOJIS: Record<string, string> = {
  Padel: "🎾",
  Pottery: "🏺",
  "Sourdough Baking": "🥖",
  Bouldering: "🧗",
  "Language Exchange": "🗣️",
  "Film Photography": "🎞️",
  "Run Club 5K": "👟",
  "Board Game Strategy": "♟️",
  "Jazz Jam": "🎷",
  "Founder Pitching": "🚀",
};

export function formatInterestLabel(tag: string): string {
  const emoji = INTEREST_EMOJIS[tag];
  return emoji ? `${emoji} ${tag}` : tag;
}

export function formatWantToTryLabel(tag: string): string {
  const emoji = WANT_TO_TRY_EMOJIS[tag];
  return emoji ? `${emoji} ${tag}` : tag;
}

export const INTEREST_OPTIONS: string[] = [
  "Cooking",
  "Running",
  "Climbing",
  "Board games",
  "Photography",
  "Tech",
  "Yoga",
  "Books",
  "Music",
  "Cinema",
  "Art",
  "Travel",
  "Coffee",
  "Padel",
];

export const WANT_TO_TRY_OPTIONS: string[] = [
  "Padel",
  "Pottery",
  "Sourdough Baking",
  "Bouldering",
  "Language Exchange",
  "Film Photography",
  "Run Club 5K",
  "Board Game Strategy",
  "Jazz Jam",
  "Founder Pitching",
];

export interface HouseTicketRecord {
  id: string;
  houseId: string;
  category: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  scope: string;
  createdAt: string;
}

export interface CommunityClubRecord {
  id: string;
  city: string;
  name: string;
  category: string;
  description: string;
  capacity: number;
  memberCount: number;
}

export interface CommunityHouse {
  id: string;
  name: string;
  neighborhood: string;
  city: string;
  atmosphere: string;
  energyClass: string;
  inviteCode?: string;
  totalRooms?: number;
  occupiedRooms?: number;
  occupancyPct?: number;
  avgRentEur?: number;
  openTicketCount?: number;
  avgSolveHours?: number;
}

export interface CommunityMember {
  id: string;
  houseId: string;
  userId?: string | null;
  name: string;
  room: string;
  avatarInitials: string;
  birthDate?: string | null;
  dietary: DietaryTag;
  isAwayThisWeek: boolean;
  interests: string[];
  wantToTry: string[];
  availability: AvailabilitySlot[];
  groupSizePref: GroupSizePref;
  groupSizePrefs?: GroupSizePref[];
  budgetPref?: BudgetPref;
  job: string;
  nationality: string;
  bio: string;
  isHouseAmbassador: boolean;
  openToCrossHouse: boolean;
  optedInThisWeekend: boolean;
  weekendNote: string;
  socialScope: SocialScope;
  socialScopes?: SocialScope[];
  preferredTimeWindow?: string;
  clubNames?: string[];
  moveInDate?: string | null;
  moveOutDate?: string | null;
  leaseEndDate?: string | null;
  stayMonths?: number;
  eventsAttendedCount?: number;
  weeklySuggestionCap?: number;
  suggestionsPaused?: boolean;
  weeklyNotificationCap?: number;
  notificationDelivery?: NotificationDelivery;
  quietHoursStart?: string;
  quietHoursEnd?: string;
  suggestionsSentThisWeek?: number;
  notificationsSentThisWeek?: number;
}

export interface MeetupRecord {
  id: string;
  city: string;
  houseId: string;
  title: string;
  activityTag: string;
  cohabsCategory: CohabsCategory;
  description: string;
  timeSlot: AvailabilitySlot;
  scheduledLabel: string;
  location: string;
  minParticipants: number;
  maxParticipants: number;
  status: MeetupStatus;
  origin: MeetupOrigin;
  createdByMemberId: string;
  finalizedPlan: string;
  scope?: SocialScope;
  videoLink?: string | null;
  partnerPerkId?: string | null;
  estimatedCostEur?: number;
  aiWhyMatched?: string;
  createdAt: string;
}

export interface MeetupParticipantRecord {
  id: string;
  meetupId: string;
  memberId: string;
  status: ParticipantStatus;
  commitmentStatus: CommitmentStatus;
  joinedAt: string;
}

export interface MeetupMessageRecord {
  id: string;
  meetupId: string;
  memberId: string;
  memberName: string;
  body: string;
  createdAt: string;
}

export interface MeetupMatchScore {
  meetup: MeetupRecord;
  score: number;
  reasons: string[];
  joinedCount: number;
  lockedInCount: number;
  invitedCount: number;
  spotsLeft: number;
  neededForQuorum: number;
  myStatus: ParticipantStatus | null;
  myCommitmentStatus: CommitmentStatus | null;
  joinedMemberIds: string[];
  lockedInMemberIds: string[];
  invitedMemberIds: string[];
  isCrossHouse: boolean;
  isAllSameHouse?: boolean;
  estimatedCostEur?: number;
  hasPerkBudgetBoost?: boolean;
  hybridBreakdown?: HybridScoreBreakdown;
}

export interface BuddyMatch {
  member: CommunityMember;
  houseName: string;
  score: number;
  sharedInterests: string[];
  sharedWantToTry: string[];
  sharedSlots: AvailabilitySlot[];
  suggestedActivity: string;
  suggestedCategory: CohabsCategory;
}

export interface HouseHealthMetric {
  houseId: string;
  houseName: string;
  city: string;
  neighborhood: string;
  atmosphere: string;
  totalMembers: number;
  homeMembers: number;
  engagedMembers: number;
  engagementRatePct: number;
  isolatedMembers: CommunityMember[];
  activeMeetupsCount: number;
  confirmedMeetupsCount: number;
  occupancyPct?: number;
  openTicketCount?: number;
}

export interface CommunityHealthReport {
  totalMembers: number;
  homeMembers: number;
  engagedMembers: number;
  overallEngagementPct: number;
  isolatedResidents: CommunityMember[];
  crossHouseLinksCount: number;
  crossHousePct: number;
  autoMatchedMeetupsCount: number;
  confirmedMeetupsCount: number;
  cmHoursSaved: number;
  estimatedRetentionEur: number;
  optedInWeekendCount: number;
  lockedInCount: number;
  lockedInRatePct: number;
  inHouseOnlyCount: number;
  meetupUsersAvgStayMonths?: number;
  nonUsersAvgStayMonths?: number;
  stayLengthLiftMonths?: number;
  renewalRiskCount?: number;
  avgStayMonths?: number;
  activeLast30DaysPct?: number;
  houseMetrics: HouseHealthMetric[];
}

export interface AuthUserSummary {
  id: string;
  name: string;
  email: string;
  role: "member" | "admin";
}

export interface CommunitySnapshot {
  house: CommunityHouse;
  houses: CommunityHouse[];
  members: CommunityMember[];
  meetups: MeetupRecord[];
  participants: MeetupParticipantRecord[];
  messages: MeetupMessageRecord[];
  partners?: PartnerRecord[];
  clubs?: CommunityClubRecord[];
  houseTickets?: HouseTicketRecord[];
  health: CommunityHealthReport;
  demoMode: boolean;
  currentUser: AuthUserSummary | null;
  currentMemberId: string | null;
}

export interface CommunitySeedData {
  defaultHouseId: string;
  houses: CommunityHouse[];
  members: CommunityMember[];
  meetups: MeetupRecord[];
  participants: MeetupParticipantRecord[];
  messages: MeetupMessageRecord[];
  clubs?: CommunityClubRecord[];
  houseTickets?: HouseTicketRecord[];
}

export const DEMO_ASSIGNMENT_HOUSE_IDS = ["flagey-10", "jourdan-20"] as const;
export type DemoAssignmentHouseId = (typeof DEMO_ASSIGNMENT_HOUSE_IDS)[number];

/**
 * Picks one of the two active Brussels demo houses uniformly at random
 * (or deterministically by optional index in unit tests).
 */
export function pickRandomDemoHouseId(
  randomIndex?: number,
): DemoAssignmentHouseId {
  if (
    typeof randomIndex === "number" &&
    Number.isInteger(randomIndex) &&
    randomIndex >= 0 &&
    randomIndex < DEMO_ASSIGNMENT_HOUSE_IDS.length
  ) {
    return DEMO_ASSIGNMENT_HOUSE_IDS[randomIndex];
  }
  const idx = Math.floor(Math.random() * DEMO_ASSIGNMENT_HOUSE_IDS.length);
  return DEMO_ASSIGNMENT_HOUSE_IDS[idx];
}
