import type {
  AvailabilitySlot,
  CohabsCategory,
  CommunityHouse,
  CommunityMember,
  DietaryTag,
  GroupSizePref,
  MeetupOrigin,
  MeetupParticipantRecord,
  MeetupRecord,
  NotificationDelivery,
  SocialScope,
} from "@/lib/community-types";
import { generateProactiveMeetups, generateVideoCallLink } from "@/lib/matcher";

export type ProfileUpdates = {
  interests?: string[];
  wantToTry?: string[];
  clubNames?: string[];
  availability?: AvailabilitySlot[];
  groupSizePref?: GroupSizePref;
  groupSizePrefs?: GroupSizePref[];
  budgetPref?: import("@/lib/community-types").BudgetPref;
  isAwayThisWeek?: boolean;
  openToCrossHouse?: boolean;
  optedInThisWeekend?: boolean;
  weekendNote?: string;
  socialScope?: SocialScope;
  socialScopes?: SocialScope[];
  preferredTimeWindow?: string;
  dietary?: DietaryTag;
  job?: string;
  bio?: string;
  weeklySuggestionCap?: number;
  suggestionsPaused?: boolean;
  weeklyNotificationCap?: number;
  notificationDelivery?: NotificationDelivery;
  quietHoursStart?: string;
  quietHoursEnd?: string;
  notificationsSentThisWeek?: number;
};

export function normalizeProfileUpdates(updates: ProfileUpdates): ProfileUpdates {
  const normalized: ProfileUpdates = { ...updates };
  if (updates.socialScopes && updates.socialScopes.length > 0) {
    normalized.socialScope = updates.socialScopes.includes("city")
      ? "city"
      : updates.socialScopes.includes("global_virtual")
        ? "global_virtual"
        : "house_only";
    normalized.openToCrossHouse = updates.socialScopes.some((s) => s !== "house_only");
  } else if (updates.socialScope !== undefined && updates.openToCrossHouse === undefined) {
    normalized.openToCrossHouse = updates.socialScope !== "house_only";
    normalized.socialScopes = [updates.socialScope];
  } else if (updates.openToCrossHouse !== undefined && updates.socialScope === undefined) {
    const fallbackScope: SocialScope = updates.openToCrossHouse ? "city" : "house_only";
    normalized.socialScope = fallbackScope;
    normalized.socialScopes = [fallbackScope];
  }
  return normalized;
}

export function applyOptimisticRespond(
  meetups: MeetupRecord[],
  participants: MeetupParticipantRecord[],
  meetupId: string,
  memberId: string,
  action: "join" | "pass" | "leave" | "lock_in" | "tentative",
): { nextMeetups: MeetupRecord[]; nextParticipants: MeetupParticipantRecord[]; nextStatus: "confirmed" | "suggested" } | null {
  const targetMeetup = meetups.find((s) => s.id === meetupId);
  if (!targetMeetup) return null;
  let nextParticipants = [...participants];
  if (action === "leave") {
    nextParticipants = nextParticipants.filter(
      (p) => !(p.meetupId === meetupId && p.memberId === memberId),
    );
  } else {
    const pStatus = action === "pass" ? "declined" : "joined";
    const nextCommitment = action === "lock_in" ? "locked_in" : action === "tentative" ? "tentative" : undefined;
    const idx = nextParticipants.findIndex(
      (p) => p.meetupId === meetupId && p.memberId === memberId,
    );
    if (idx >= 0) {
      nextParticipants[idx] = {
        ...nextParticipants[idx],
        status: pStatus,
        ...(nextCommitment ? { commitmentStatus: nextCommitment } : {}),
      };
    } else {
      nextParticipants.push({
        id: `opt-${meetupId}-${memberId}`,
        meetupId,
        memberId,
        status: pStatus,
        commitmentStatus: nextCommitment ?? "tentative",
        joinedAt: new Date().toISOString(),
      });
    }
  }
  const joinedCount = nextParticipants.filter(
    (p) => p.meetupId === meetupId && p.status === "joined",
  ).length;
  const nextStatus = joinedCount >= targetMeetup.minParticipants ? "confirmed" : "suggested";
  const nextMeetups = meetups.map((s) =>
    s.id === meetupId ? { ...s, status: nextStatus } : s,
  ) as MeetupRecord[];
  return { nextMeetups, nextParticipants, nextStatus };
}

export function buildLocalMeetup(
  input: {
    title: string;
    activityTag: string;
    cohabsCategory: CohabsCategory;
    description: string;
    timeSlot: AvailabilitySlot;
    scheduledLabel: string;
    location: string;
    houseId: string;
    minParticipants: number;
    maxParticipants: number;
    origin?: MeetupOrigin;
    scope?: SocialScope;
    videoLink?: string;
    partnerPerkId?: string;
    estimatedCostEur?: number;
    aiWhyMatched?: string;
  },
  city: string,
  memberId: string,
): { localMeetup: MeetupRecord; participant: MeetupParticipantRecord } {
  const localId = `spk_local_${Date.now()}`;
  const scope = input.scope ?? "city";
  const localMeetup: MeetupRecord = {
    id: localId,
    city: scope === "global_virtual" ? "Global" : city,
    houseId: input.houseId,
    title: input.title,
    activityTag: input.activityTag,
    cohabsCategory: input.cohabsCategory,
    description: input.description,
    timeSlot: input.timeSlot,
    scheduledLabel: input.scheduledLabel,
    location: input.location,
    minParticipants: input.minParticipants,
    maxParticipants: input.maxParticipants,
    status: "suggested",
    origin: input.origin ?? "member_meetup",
    createdByMemberId: memberId,
    finalizedPlan: "",
    scope,
    videoLink:
      input.videoLink ??
      (scope === "global_virtual" ? generateVideoCallLink(localId, input.title) : null),
    partnerPerkId: input.partnerPerkId ?? null,
    estimatedCostEur: input.estimatedCostEur ?? -1,
    aiWhyMatched: input.aiWhyMatched ?? "",
    createdAt: new Date().toISOString(),
  };
  const participant: MeetupParticipantRecord = {
    id: `sp_${Date.now()}`,
    meetupId: localMeetup.id,
    memberId,
    status: "joined",
    commitmentStatus: "locked_in",
    joinedAt: new Date().toISOString(),
  };
  return { localMeetup, participant };
}

export function buildLocalFallbackMatches(
  members: CommunityMember[],
  meetups: MeetupRecord[],
  participants: MeetupParticipantRecord[],
  houses: CommunityHouse[],
  focusMemberId: string,
): { createdMeetups: MeetupRecord[]; createdParts: MeetupParticipantRecord[] } {
  const drafts = generateProactiveMeetups(members, meetups, participants, houses, {
    focusMemberId,
    maxToGenerate: 2,
  });
  const createdMeetups = drafts.map((d) => ({
    ...d.meetup,
    createdAt: new Date().toISOString(),
  }));
  const createdParts: MeetupParticipantRecord[] = drafts.flatMap((d) =>
    d.participantIds.map((mId, idx) => ({
      id: `sp_${d.meetup.id}_${mId}`,
      meetupId: d.meetup.id,
      memberId: mId,
      status: idx === 0 ? ("joined" as const) : ("invited" as const),
      commitmentStatus: idx === 0 ? ("locked_in" as const) : ("tentative" as const),
      joinedAt: new Date().toISOString(),
    })),
  );
  return { createdMeetups, createdParts };
}
