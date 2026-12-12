import { z } from "zod";
import { AVAILABILITY_SLOTS } from "./community-types";

export const dietaryTagSchema = z.enum([
  "vegan",
  "vegetarian",
  "pescetarian",
  "none",
]);

const availabilityEnumValues = AVAILABILITY_SLOTS.map((s) => s.id) as [
  (typeof AVAILABILITY_SLOTS)[number]["id"],
  ...(typeof AVAILABILITY_SLOTS)[number]["id"][],
];

export const availabilitySlotSchema = z.enum(availabilityEnumValues);
export const cohabsCategorySchema = z.enum(["Move", "Create", "Connect"]);
export const groupSizePrefSchema = z.enum(["buddy", "small", "group", "any"]);
export const budgetPrefSchema = z.enum(["free", "up_to_15", "15_plus", "any"]);

export const socialScopeSchema = z.enum(["house_only", "city", "global_virtual"]);
export const notificationDeliverySchema = z.enum([
  "instant",
  "batched_digest",
  "in_app_only",
]);

export const updateProfileSchema = z
  .object({
    interests: z.array(z.string().trim().min(1).max(40)).max(16).optional(),
    wantToTry: z.array(z.string().trim().min(1).max(40)).max(16).optional(),
    clubNames: z.array(z.string().trim().min(1).max(60)).max(12).optional(),
    availability: z.array(availabilitySlotSchema).max(10).optional(),
    groupSizePref: groupSizePrefSchema.optional(),
    groupSizePrefs: z.array(groupSizePrefSchema).min(1).max(4).optional(),
    budgetPref: budgetPrefSchema.optional(),
    isAwayThisWeek: z.boolean().optional(),
    openToCrossHouse: z.boolean().optional(),
    optedInThisWeekend: z.boolean().optional(),
    weekendNote: z.string().trim().max(160).optional(),
    socialScope: socialScopeSchema.optional(),
    socialScopes: z.array(socialScopeSchema).min(1).max(3).optional(),
    preferredTimeWindow: z.string().trim().max(40).optional(),
    dietary: dietaryTagSchema.optional(),
    job: z.string().trim().min(1).max(60).optional(),
    bio: z.string().trim().max(240).optional(),
    weeklySuggestionCap: z.number().int().min(1).max(10).optional(),
    suggestionsPaused: z.boolean().optional(),
    weeklyNotificationCap: z.number().int().min(1).max(14).optional(),
    notificationDelivery: notificationDeliverySchema.optional(),
    quietHoursStart: z
      .string()
      .regex(/^\d{2}:\d{2}$/)
      .optional(),
    quietHoursEnd: z
      .string()
      .regex(/^\d{2}:\d{2}$/)
      .optional(),
    notificationsSentThisWeek: z.number().int().min(0).max(50).optional(),
  })
  .refine(
    (data) =>
      data.interests !== undefined ||
      data.wantToTry !== undefined ||
      data.clubNames !== undefined ||
      data.availability !== undefined ||
      data.groupSizePref !== undefined ||
      data.groupSizePrefs !== undefined ||
      data.budgetPref !== undefined ||
      data.isAwayThisWeek !== undefined ||
      data.openToCrossHouse !== undefined ||
      data.optedInThisWeekend !== undefined ||
      data.weekendNote !== undefined ||
      data.socialScope !== undefined ||
      data.socialScopes !== undefined ||
      data.preferredTimeWindow !== undefined ||
      data.dietary !== undefined ||
      data.job !== undefined ||
      data.bio !== undefined ||
      data.weeklySuggestionCap !== undefined ||
      data.suggestionsPaused !== undefined ||
      data.weeklyNotificationCap !== undefined ||
      data.notificationDelivery !== undefined ||
      data.quietHoursStart !== undefined ||
      data.quietHoursEnd !== undefined ||
      data.notificationsSentThisWeek !== undefined,
    "Provide at least one profile field to update.",
  );

export const respondMeetupSchema = z.object({
  action: z.enum(["join", "pass", "leave", "lock_in", "tentative"]),
});

export const finalizePlanSchema = z.object({
  finalizedPlan: z.string().trim().min(3).max(240),
});

export const createMeetupSchema = z.object({
  title: z.string().trim().min(3).max(90),
  activityTag: z.string().trim().min(2).max(40),
  cohabsCategory: cohabsCategorySchema.default("Connect"),
  description: z.string().trim().min(4).max(320),
  timeSlot: availabilitySlotSchema,
  scheduledLabel: z.string().trim().min(3).max(50),
  location: z.string().trim().min(2).max(90),
  houseId: z.string().trim().min(1).default("flagey-10"),
  minParticipants: z.number().int().min(2).max(8).default(2),
  maxParticipants: z.number().int().min(2).max(12).default(5),
  origin: z
    .enum(["auto_match", "member_meetup", "ambassador", "coffee_roulette"])
    .default("member_meetup"),
  inviteMemberId: z.string().trim().min(1).optional(),
  scope: socialScopeSchema.optional(),
  videoLink: z.string().trim().max(240).optional(),
  partnerPerkId: z.string().trim().max(80).optional(),
  estimatedCostEur: z.number().int().min(0).max(500).optional(),
  aiWhyMatched: z.string().trim().max(400).optional(),
});

export const createMessageSchema = z.object({
  body: z.string().trim().min(1).max(500),
});

export const runMatchmakerSchema = z.object({
  houseId: z.string().trim().min(1).optional(),
  targetMemberId: z.string().trim().min(1).optional(),
  adHocVibe: z.string().trim().max(160).optional(),
  scope: socialScopeSchema.optional(),
  scopes: z.array(socialScopeSchema).min(1).max(3).optional(),
  preferredTimeWindow: z.string().trim().max(40).optional(),
  groupSizePref: groupSizePrefSchema.optional(),
  groupSizePrefs: z.array(groupSizePrefSchema).min(1).max(4).optional(),
  budgetPref: budgetPrefSchema.optional(),
  dietary: dietaryTagSchema.optional(),
  wantToTry: z.array(z.string().trim().min(1).max(40)).max(16).optional(),
});

export const joinCommunityHouseSchema = z.object({
  inviteCode: z.string().trim().min(3).max(32),
  name: z.string().trim().min(2).max(60),
  room: z.string().trim().min(1).max(30).default("Room 1"),
  interests: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
  availability: z.array(availabilitySlotSchema).max(10).optional(),
});

export const createCommunityHouseSchema = z.object({
  name: z.string().trim().min(2).max(80),
  neighborhood: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(40).default("Brussels"),
  atmosphere: z.string().trim().min(2).max(30).default("Lively"),
  energyClass: z.string().trim().min(1).max(4).default("B"),
});
