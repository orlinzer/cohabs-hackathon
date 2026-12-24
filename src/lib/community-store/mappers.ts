import "server-only";

import {
  houseMembers,
  houses,
  partners,
  meetupMessages,
  meetupParticipants,
  meetups,
} from "@/db/schema";
import { COMMUNITY_SEED_DATA } from "../community-seed";
import type {
  CommunityHouse,
  CommunityMember,
  MeetupMessageRecord,
  MeetupParticipantRecord,
  MeetupRecord,
  PartnerRecord,
} from "../community-types";

export const DEFAULT_HOUSE_ID = COMMUNITY_SEED_DATA.defaultHouseId;
export const SEED_HOUSE_META = new Map(
  COMMUNITY_SEED_DATA.houses.map((h) => [h.id, h]),
);
export const SEED_MEMBER_BIRTHDATE = new Map(
  COMMUNITY_SEED_DATA.members.map((m) => [m.id, m.birthDate ?? null]),
);

export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "true";
}

export function mapHouseRow(row: typeof houses.$inferSelect): CommunityHouse {
  const seedMeta = SEED_HOUSE_META.get(row.id);
  return {
    id: row.id,
    name: row.name,
    neighborhood: row.neighborhood,
    city: row.city,
    atmosphere: row.atmosphere,
    energyClass: row.energyClass,
    inviteCode: row.inviteCode,
    totalRooms: seedMeta?.totalRooms,
    occupiedRooms: seedMeta?.occupiedRooms,
    occupancyPct: seedMeta?.occupancyPct,
    avgRentEur: seedMeta?.avgRentEur,
    openTicketCount: seedMeta?.openTicketCount,
    avgSolveHours: seedMeta?.avgSolveHours,
  };
}

export function mapMemberRow(row: typeof houseMembers.$inferSelect): CommunityMember {
  return {
    id: row.id,
    houseId: row.houseId,
    userId: row.userId,
    name: row.name,
    room: row.room,
    avatarInitials: row.avatarInitials,
    birthDate: SEED_MEMBER_BIRTHDATE.get(row.id) ?? null,
    dietary: row.dietary,
    isAwayThisWeek: row.isAwayThisWeek,
    interests: Array.isArray(row.interests) ? row.interests : [],
    wantToTry: Array.isArray(row.wantToTry) ? row.wantToTry : [],
    availability: Array.isArray(row.availability) ? row.availability : [],
    groupSizePref: row.groupSizePref ?? "small",
    groupSizePrefs:
      Array.isArray(row.groupSizePrefs) && row.groupSizePrefs.length > 0
        ? row.groupSizePrefs
        : [row.groupSizePref ?? "small"],
    budgetPref: row.budgetPref ?? "any",
    job: row.job,
    nationality: row.nationality,
    bio: row.bio,
    isHouseAmbassador: row.isHouseAmbassador,
    openToCrossHouse: row.openToCrossHouse,
    optedInThisWeekend: row.optedInThisWeekend,
    weekendNote: row.weekendNote,
    socialScope: row.socialScope ?? "city",
    socialScopes:
      Array.isArray(row.socialScopes) && row.socialScopes.length > 0
        ? row.socialScopes
        : [row.socialScope ?? "city"],
    preferredTimeWindow: row.preferredTimeWindow ?? "18:00-22:00",
    clubNames: Array.isArray(row.clubNames) ? row.clubNames : [],
    moveInDate: row.moveInDate ?? null,
    moveOutDate: row.moveOutDate ?? null,
    leaseEndDate: row.leaseEndDate ?? null,
    stayMonths: row.stayMonths ?? 6,
    eventsAttendedCount: row.eventsAttendedCount ?? 0,
    weeklySuggestionCap: row.weeklySuggestionCap ?? 3,
    suggestionsPaused: row.suggestionsPaused ?? false,
    weeklyNotificationCap: row.weeklyNotificationCap ?? 3,
    notificationDelivery: row.notificationDelivery ?? "batched_digest",
    quietHoursStart: row.quietHoursStart ?? "22:00",
    quietHoursEnd: row.quietHoursEnd ?? "09:00",
    suggestionsSentThisWeek: row.suggestionsSentThisWeek ?? 0,
    notificationsSentThisWeek: row.notificationsSentThisWeek ?? 0,
  };
}

export function mapMeetupRow(row: typeof meetups.$inferSelect): MeetupRecord {
  return {
    id: row.id,
    city: row.city,
    houseId: row.houseId,
    title: row.title,
    activityTag: row.activityTag,
    cohabsCategory: row.cohabsCategory,
    description: row.description,
    timeSlot: row.timeSlot,
    scheduledLabel: row.scheduledLabel,
    location: row.location,
    minParticipants: row.minParticipants,
    maxParticipants: row.maxParticipants,
    status: row.status,
    origin: row.origin,
    createdByMemberId: row.createdByMemberId,
    finalizedPlan: row.finalizedPlan,
    scope: row.scope ?? "city",
    videoLink: row.videoLink ?? null,
    partnerPerkId: row.partnerPerkId ?? null,
    estimatedCostEur: row.estimatedCostEur ?? -1,
    aiWhyMatched: row.aiWhyMatched ?? "",
    createdAt: row.createdAt.toISOString(),
  };
}

export function mapPartnerRow(row: typeof partners.$inferSelect): PartnerRecord {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    city: row.city,
    offerHeadline: row.offerHeadline,
    description: row.description,
    offerTerms: Array.isArray(row.offerTerms) ? row.offerTerms : [],
    promoCode: row.promoCode ?? null,
    websiteUrl: row.websiteUrl,
    isFeaturedSponsor: row.isFeaturedSponsor,
  };
}


export function mapParticipantRow(
  row: typeof meetupParticipants.$inferSelect,
): MeetupParticipantRecord {
  return {
    id: row.id,
    meetupId: row.meetupId,
    memberId: row.memberId,
    status: row.status,
    commitmentStatus: row.commitmentStatus ?? "tentative",
    joinedAt: row.joinedAt.toISOString(),
  };
}

export function mapMessageRow(
  row: typeof meetupMessages.$inferSelect,
): MeetupMessageRecord {
  return {
    id: row.id,
    meetupId: row.meetupId,
    memberId: row.memberId,
    memberName: row.memberName,
    body: row.body,
    createdAt: row.createdAt.toISOString(),
  };
}

export function chunkArray<T>(items: T[], size = 100): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

