# Data Model — Cohabs Meetups

## Core TypeScript Interfaces (`src/lib/community-types.ts`)

```ts
export type DietaryTag = "vegan" | "vegetarian" | "pescetarian" | "none";
export type SocialScope = "house_only" | "city" | "global_virtual";
export type NotificationDelivery = "instant" | "batched_digest" | "in_app_only";
export type AvailabilitySlot =
  | "mon_eve"
  | "tue_eve"
  | "wed_eve"
  | "thu_eve"
  | "fri_eve"
  | "sat_morn"
  | "sat_aft"
  | "sat_eve"
  | "sun_morn"
  | "sun_aft"
  | "sun_eve"
  | "lunch_break";

export interface CommunityHouse {
  id: string;
  name: string;
  neighborhood: string;
  city: string;
  atmosphere: string;
  energyClass: string;
  inviteCode: string;
  occupancyPct?: number;
  totalRooms?: number;
  avgRentEur?: number;
}

export interface CommunityMember {
  id: string;
  houseId: string;
  userId?: string | null;
  name: string;
  room: string;
  avatarInitials: string;
  dietary: DietaryTag;
  isAwayThisWeek: boolean;
  interests: string[];
  wantToTry: string[];
  availability: AvailabilitySlot[];
  groupSizePref: "buddy" | "small" | "group" | "any";
  socialScope: SocialScope;
  socialScopes?: SocialScope[];
  preferredTimeWindow?: string;
  weeklySuggestionCap?: number;
  suggestionsPaused?: boolean;
  weeklyNotificationCap?: number;
  notificationDelivery?: NotificationDelivery;
  quietHoursStart?: string;
  quietHoursEnd?: string;
}

export interface MeetupRecord {
  id: string;
  city: string;
  houseId: string;
  title: string;
  activityTag: string;
  cohabsCategory: "Move" | "Create" | "Connect";
  description: string;
  timeSlot: AvailabilitySlot;
  scheduledLabel: string;
  location: string;
  minParticipants: number;
  maxParticipants: number;
  status: "suggested" | "confirmed" | "completed" | "cancelled";
  origin: "auto_match" | "member_meetup" | "ambassador" | "coffee_roulette";
  createdByMemberId: string;
  finalizedPlan: string;
  scope?: SocialScope;
  videoLink?: string | null;
  partnerPerkId?: string | null;
  aiWhyMatched?: string;
}
```

## Pure Matchmaking & Formatting Rules (`src/lib/matcher.ts`)

1. **Hybrid Fit Formula:**
   `score = round(100 * (0.40 * interestSimilarity + 0.30 * availabilityOverlap + 0.20 * perkFit + 0.10 * novelty))`
2. **Respectful Notification Guardrails (`checkMemberSuggestionBudget`):**
   - `canSuggest`: enabled unless `suggestionsPaused === true` (in-app matching stays unlocked).
   - `canNotify`: requires `!suggestionsPaused`, `notificationDelivery !== "in_app_only"`, outside `[quietHoursStart, quietHoursEnd]`, and `notificationsSentThisWeek < weeklyNotificationCap`.
3. **ICS & WhatsApp Plan Share (`buildMeetupIcs`, `buildMeetupWhatsAppText`):**
   Exports meetup title, category, schedule, location, and participant list without payment or cost-splitting calculations.
