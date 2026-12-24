import "server-only";

import { randomUUID } from "node:crypto";
import { and, count, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  houseMembers,
  houses,
  meetupMessages,
  meetupParticipants,
  meetups,
  type PublicUser,
} from "@/db/schema";
import type {
  AvailabilitySlot,
  BudgetPref,
  CohabsCategory,
  CommunityHouse,
  CommunityMember,
  GroupSizePref,
  MeetupMessageRecord,
  MeetupOrigin,
  MeetupParticipantRecord,
  MeetupRecord,
  NotificationDelivery,
  SocialScope,
} from "../community-types";
import { generateProactiveMeetups, generateVideoCallLink } from "../matcher";
import { deriveInitials } from "../remembered-accounts";
import {
  mapHouseRow,
  mapMeetupRow,
  mapMemberRow,
  mapMessageRow,
  mapParticipantRow,
} from "./mappers";
import { ensureCommunitySeeded } from "./seed";

export async function updateMemberProfile(
  memberId: string,
  updates: {
    interests?: string[];
    wantToTry?: string[];
    clubNames?: string[];
    availability?: AvailabilitySlot[];
    groupSizePref?: GroupSizePref;
    groupSizePrefs?: GroupSizePref[];
    budgetPref?: BudgetPref;
    isAwayThisWeek?: boolean;
    openToCrossHouse?: boolean;
    optedInThisWeekend?: boolean;
    weekendNote?: string;
    socialScope?: SocialScope;
    socialScopes?: SocialScope[];
    preferredTimeWindow?: string;
    dietary?: CommunityMember["dietary"];
    job?: string;
    bio?: string;
    weeklySuggestionCap?: number;
    suggestionsPaused?: boolean;
    weeklyNotificationCap?: number;
    notificationDelivery?: NotificationDelivery;
    quietHoursStart?: string;
    quietHoursEnd?: string;
    notificationsSentThisWeek?: number;
  },
): Promise<CommunityMember | null> {
  await ensureCommunitySeeded();
  const db = getDb();

  const resolvedScopes = updates.socialScopes;
  const resolvedScope =
    updates.socialScope ??
    (resolvedScopes && resolvedScopes.length > 0
      ? resolvedScopes.includes("city")
        ? "city"
        : resolvedScopes.includes("global_virtual")
          ? "global_virtual"
          : "house_only"
      : updates.openToCrossHouse !== undefined
        ? updates.openToCrossHouse
          ? "city"
          : "house_only"
        : undefined);
  const resolvedCrossHouse =
    updates.openToCrossHouse ??
    (resolvedScopes
      ? resolvedScopes.some((s) => s !== "house_only")
      : updates.socialScope !== undefined
        ? updates.socialScope !== "house_only"
        : undefined);

  const [updated] = await db
    .update(houseMembers)
    .set({
      ...(updates.interests !== undefined
        ? { interests: updates.interests }
        : {}),
      ...(updates.wantToTry !== undefined
        ? { wantToTry: updates.wantToTry }
        : {}),
      ...(updates.clubNames !== undefined
        ? { clubNames: updates.clubNames }
        : {}),
      ...(updates.availability !== undefined
        ? { availability: updates.availability }
        : {}),
      ...(updates.groupSizePrefs !== undefined
        ? {
            groupSizePrefs: updates.groupSizePrefs,
            groupSizePref:
              updates.groupSizePref ?? updates.groupSizePrefs[0] ?? "small",
          }
        : updates.groupSizePref !== undefined
          ? {
              groupSizePref: updates.groupSizePref,
              groupSizePrefs: [updates.groupSizePref],
            }
          : {}),
      ...(updates.budgetPref !== undefined
        ? { budgetPref: updates.budgetPref }
        : {}),
      ...(updates.isAwayThisWeek !== undefined
        ? { isAwayThisWeek: updates.isAwayThisWeek }
        : {}),
      ...(resolvedCrossHouse !== undefined
        ? { openToCrossHouse: resolvedCrossHouse }
        : {}),
      ...(updates.optedInThisWeekend !== undefined
        ? { optedInThisWeekend: updates.optedInThisWeekend }
        : {}),
      ...(updates.weekendNote !== undefined
        ? { weekendNote: updates.weekendNote }
        : {}),
      ...(resolvedScope !== undefined ? { socialScope: resolvedScope } : {}),
      ...(resolvedScopes !== undefined
        ? { socialScopes: resolvedScopes }
        : resolvedScope !== undefined
          ? { socialScopes: [resolvedScope] }
          : {}),
      ...(updates.preferredTimeWindow !== undefined
        ? { preferredTimeWindow: updates.preferredTimeWindow }
        : {}),
      ...(updates.dietary !== undefined ? { dietary: updates.dietary } : {}),
      ...(updates.job !== undefined ? { job: updates.job } : {}),
      ...(updates.bio !== undefined ? { bio: updates.bio } : {}),
      ...(updates.weeklySuggestionCap !== undefined
        ? { weeklySuggestionCap: updates.weeklySuggestionCap }
        : {}),
      ...(updates.suggestionsPaused !== undefined
        ? { suggestionsPaused: updates.suggestionsPaused }
        : {}),
      ...(updates.weeklyNotificationCap !== undefined
        ? { weeklyNotificationCap: updates.weeklyNotificationCap }
        : {}),
      ...(updates.notificationDelivery !== undefined
        ? { notificationDelivery: updates.notificationDelivery }
        : {}),
      ...(updates.quietHoursStart !== undefined
        ? { quietHoursStart: updates.quietHoursStart }
        : {}),
      ...(updates.quietHoursEnd !== undefined
        ? { quietHoursEnd: updates.quietHoursEnd }
        : {}),
      ...(updates.notificationsSentThisWeek !== undefined
        ? { notificationsSentThisWeek: updates.notificationsSentThisWeek }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(houseMembers.id, memberId))
    .returning();

  return updated ? mapMemberRow(updated) : null;
}

export async function incrementMemberSuggestionCounters(
  memberId: string,
  suggestionsAdded: number,
  notificationsAdded: number,
): Promise<void> {
  if (suggestionsAdded <= 0 && notificationsAdded <= 0) {
    return;
  }
  const db = getDb();
  await db
    .update(houseMembers)
    .set({
      suggestionsSentThisWeek: sql`${houseMembers.suggestionsSentThisWeek} + ${suggestionsAdded}`,
      notificationsSentThisWeek: sql`${houseMembers.notificationsSentThisWeek} + ${notificationsAdded}`,
      updatedAt: new Date(),
    })
    .where(eq(houseMembers.id, memberId));
}

export async function respondToMeetup(
  meetupId: string,
  memberId: string,
  action: "join" | "pass" | "leave" | "lock_in" | "tentative",
): Promise<{
  meetup: MeetupRecord;
  participant: MeetupParticipantRecord | null;
} | null> {
  await ensureCommunitySeeded();
  const db = getDb();

  const [meetupRow] = await db
    .select()
    .from(meetups)
    .where(eq(meetups.id, meetupId))
    .limit(1);
  if (!meetupRow) {
    return null;
  }

  let participantRow: typeof meetupParticipants.$inferSelect | null = null;

  if (action === "leave") {
    await db
      .delete(meetupParticipants)
      .where(
        and(
          eq(meetupParticipants.meetupId, meetupId),
          eq(meetupParticipants.memberId, memberId),
        ),
      );
  } else {
    const nextStatus = action === "pass" ? "declined" : "joined";
    const nextCommitment =
      action === "lock_in"
        ? "locked_in"
        : action === "tentative"
          ? "tentative"
          : undefined;

    const [existing] = await db
      .select()
      .from(meetupParticipants)
      .where(
        and(
          eq(meetupParticipants.meetupId, meetupId),
          eq(meetupParticipants.memberId, memberId),
        ),
      )
      .limit(1);

    if (existing) {
      const [updated] = await db
        .update(meetupParticipants)
        .set({
          status: nextStatus,
          ...(nextCommitment ? { commitmentStatus: nextCommitment } : {}),
          joinedAt: new Date(),
        })
        .where(eq(meetupParticipants.id, existing.id))
        .returning();
      participantRow = updated ?? null;
    } else {
      const [inserted] = await db
        .insert(meetupParticipants)
        .values({
          meetupId,
          memberId,
          status: nextStatus,
          commitmentStatus: nextCommitment ?? "tentative",
        })
        .returning();
      participantRow = inserted ?? null;
    }
  }

  // Recompute quorum status
  const [{ joinedCount }] = await db
    .select({ joinedCount: count() })
    .from(meetupParticipants)
    .where(
      and(
        eq(meetupParticipants.meetupId, meetupId),
        eq(meetupParticipants.status, "joined"),
      ),
    );

  const nextMeetupStatus =
    meetupRow.status === "cancelled"
      ? "cancelled"
      : joinedCount >= meetupRow.minParticipants
        ? "confirmed"
        : "suggested";

  const [updatedMeetup] = await db
    .update(meetups)
    .set({ status: nextMeetupStatus, updatedAt: new Date() })
    .where(eq(meetups.id, meetupId))
    .returning();

  return {
    meetup: mapMeetupRow(updatedMeetup ?? meetupRow),
    participant: participantRow ? mapParticipantRow(participantRow) : null,
  };
}

export async function createMeetup(input: {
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
  origin: MeetupOrigin;
  createdByMemberId: string;
  inviteMemberId?: string;
  scope?: SocialScope;
  videoLink?: string;
  partnerPerkId?: string;
  estimatedCostEur?: number;
  aiWhyMatched?: string;
  starterPlanNote?: string;
  participantIds?: string[];
}): Promise<MeetupRecord> {
  await ensureCommunitySeeded();
  const db = getDb();

  const [houseRow] = await db
    .select()
    .from(houses)
    .where(eq(houses.id, input.houseId))
    .limit(1);

  const id = `mtp_${randomUUID().slice(0, 8)}`;
  const resolvedScope: SocialScope = input.scope ?? "city";
  const resolvedVideoLink =
    input.videoLink?.trim() ||
    (resolvedScope === "global_virtual"
      ? generateVideoCallLink(id, input.title)
      : null);

  const [inserted] = await db
    .insert(meetups)
    .values({
      id,
      city: resolvedScope === "global_virtual" ? "Global" : (houseRow?.city ?? "Brussels"),
      houseId: input.houseId,
      title: input.title,
      activityTag: input.activityTag,
      cohabsCategory: input.cohabsCategory,
      description: input.description,
      timeSlot: input.timeSlot,
      scheduledLabel: input.scheduledLabel,
      location:
        resolvedScope === "global_virtual" && resolvedVideoLink
          ? input.location || "Global Virtual Room (Jitsi)"
          : input.location,
      minParticipants: Math.min(input.minParticipants, input.maxParticipants),
      maxParticipants: Math.max(input.minParticipants, input.maxParticipants),
      status: "suggested",
      origin: input.origin,
      createdByMemberId: input.createdByMemberId,
      scope: resolvedScope,
      videoLink: resolvedVideoLink,
      partnerPerkId: input.partnerPerkId ?? null,
      estimatedCostEur:
        typeof input.estimatedCostEur === "number" ? input.estimatedCostEur : -1,
      aiWhyMatched: input.aiWhyMatched ?? "",
    })
    .returning();

  await db
    .insert(meetupParticipants)
    .values({
      meetupId: id,
      memberId: input.createdByMemberId,
      status: input.origin === "auto_match" ? "invited" : "joined",
    })
    .onConflictDoNothing();

  if (input.inviteMemberId && input.inviteMemberId !== input.createdByMemberId) {
    await db
      .insert(meetupParticipants)
      .values({
        meetupId: id,
        memberId: input.inviteMemberId,
        status: "invited",
      })
      .onConflictDoNothing();
  }

  if (input.participantIds && input.participantIds.length > 0) {
    for (const mId of input.participantIds) {
      if (mId === input.createdByMemberId || mId === input.inviteMemberId) {
        continue;
      }
      await db
        .insert(meetupParticipants)
        .values({
          meetupId: id,
          memberId: mId,
          status: "invited",
        })
        .onConflictDoNothing();
    }
  }

  const starterMsg =
    input.starterPlanNote?.trim() ||
    `Starter Plan: Meet ${input.scheduledLabel} at ${input.location}. Tap Lock In once you're confirmed!`;

  await db.insert(meetupMessages).values({
    meetupId: id,
    memberId: "system_meetup",
    memberName: "Cohabs Meetups",
    body: starterMsg,
  });

  return mapMeetupRow(inserted);
}

export async function finalizeMeetupPlan(
  meetupId: string,
  memberId: string,
  memberName: string,
  finalizedPlan: string,
): Promise<MeetupRecord | null> {
  await ensureCommunitySeeded();
  const db = getDb();

  const [updated] = await db
    .update(meetups)
    .set({
      finalizedPlan: finalizedPlan.trim(),
      status: "confirmed",
      updatedAt: new Date(),
    })
    .where(eq(meetups.id, meetupId))
    .returning();

  if (!updated) {
    return null;
  }

  await db.insert(meetupMessages).values({
    meetupId,
    memberId,
    memberName,
    body: `✅ Locked final plan: ${finalizedPlan.trim()}`,
  });

  return mapMeetupRow(updated);
}

export async function addMeetupMessage(input: {
  meetupId: string;
  memberId: string;
  memberName: string;
  body: string;
}): Promise<MeetupMessageRecord | null> {
  await ensureCommunitySeeded();
  const db = getDb();

  const [meetupRow] = await db
    .select()
    .from(meetups)
    .where(eq(meetups.id, input.meetupId))
    .limit(1);
  if (!meetupRow) {
    return null;
  }

  const [inserted] = await db
    .insert(meetupMessages)
    .values({
      meetupId: input.meetupId,
      memberId: input.memberId,
      memberName: input.memberName,
      body: input.body,
    })
    .returning();

  return mapMessageRow(inserted);
}

export async function runProactiveMatchmaker(options?: {
  focusMemberId?: string;
  maxToGenerate?: number;
}): Promise<MeetupRecord[]> {
  await ensureCommunitySeeded();
  const db = getDb();

  const [allHouseRows, allMemberRows, meetupRows, participantRows] =
    await Promise.all([
      db.select().from(houses),
      db.select().from(houseMembers),
      db.select().from(meetups),
      db.select().from(meetupParticipants),
    ]);

  const drafts = generateProactiveMeetups(
    allMemberRows.map(mapMemberRow),
    meetupRows.map(mapMeetupRow),
    participantRows.map(mapParticipantRow),
    allHouseRows.map(mapHouseRow),
    {
      focusMemberId: options?.focusMemberId,
      maxToGenerate: options?.maxToGenerate ?? 3,
    },
  );

  const created: MeetupRecord[] = [];
  for (const draft of drafts) {
    const [inserted] = await db
      .insert(meetups)
      .values({
        ...draft.meetup,
        id: `${draft.meetup.id}_${randomUUID().slice(0, 4)}`,
      })
      .returning();

    for (let idx = 0; idx < draft.participantIds.length; idx++) {
      const mId = draft.participantIds[idx];
      await db
        .insert(meetupParticipants)
        .values({
          meetupId: inserted.id,
          memberId: mId,
          status: idx === 0 ? "joined" : "invited",
        })
        .onConflictDoNothing();
    }

    created.push(mapMeetupRow(inserted));
  }

  return created;
}

export async function createCommunityHouse(input: {
  name: string;
  neighborhood: string;
  city?: string;
  atmosphere?: string;
  energyClass?: string;
}): Promise<CommunityHouse> {
  await ensureCommunitySeeded();
  const db = getDb();

  const slug = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 24);
  const id = `${slug || "house"}-${randomUUID().slice(0, 4)}`;
  const inviteCode = `${(slug || "COHABS").slice(0, 8).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

  const [inserted] = await db
    .insert(houses)
    .values({
      id,
      name: input.name,
      neighborhood: input.neighborhood,
      city: input.city ?? "Brussels",
      atmosphere: input.atmosphere ?? "Lively",
      energyClass: input.energyClass ?? "B",
      inviteCode,
    })
    .returning();

  return mapHouseRow(inserted);
}

export async function joinCommunityHouse(input: {
  inviteCode: string;
  name: string;
  room: string;
  interests?: string[];
  availability?: AvailabilitySlot[];
  user?: PublicUser | null;
}): Promise<{ house: CommunityHouse; member: CommunityMember } | null> {
  await ensureCommunitySeeded();
  const db = getDb();

  const normalizedCode = input.inviteCode.trim().toUpperCase();
  const [houseRow] = await db
    .select()
    .from(houses)
    .where(eq(houses.inviteCode, normalizedCode))
    .limit(1);

  if (!houseRow) {
    return null;
  }

  const existingMembers = await db
    .select()
    .from(houseMembers)
    .where(eq(houseMembers.houseId, houseRow.id));

  if (input.user) {
    const existingForUser = existingMembers.find(
      (m) => m.userId === input.user?.id,
    );
    if (existingForUser) {
      return {
        house: mapHouseRow(houseRow),
        member: mapMemberRow(existingForUser),
      };
    }
  }

  const memberId = `cm_${randomUUID().slice(0, 8)}`;
  const [inserted] = await db
    .insert(houseMembers)
    .values({
      id: memberId,
      houseId: houseRow.id,
      userId: input.user?.id ?? null,
      name: input.name.trim(),
      room: input.room.trim() || "Room 1",
      avatarInitials: deriveInitials(input.name),
      dietary: "none",
      isAwayThisWeek: false,
      interests:
        input.interests && input.interests.length > 0
          ? input.interests
          : ["Cooking", "Coffee", "Running"],
      wantToTry: ["Padel", "Sourdough Baking"],
      availability:
        input.availability && input.availability.length > 0
          ? input.availability
          : ["fri_eve", "sat_morn", "sun_aft"],
      groupSizePref: "small",
      job: "Resident",
      nationality: "BE",
      bio: `Joined ${houseRow.name} via invite code!`,
      isHouseAmbassador: false,
      openToCrossHouse: true,
      sortOrder: existingMembers.length,
    })
    .returning();

  return {
    house: mapHouseRow(houseRow),
    member: mapMemberRow(inserted),
  };
}

export async function cancelOrDeleteMeetup(meetupId: string): Promise<boolean> {
  await ensureCommunitySeeded();
  const db = getDb();
  const deleted = await db
    .delete(meetups)
    .where(eq(meetups.id, meetupId))
    .returning({ id: meetups.id });
  return deleted.length > 0;
}

