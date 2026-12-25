import "server-only";

import { and, asc, count, eq, isNull, like, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  houseMembers,
  houses,
  partners,
  meetupMessages,
  meetupParticipants,
  meetups,
  type PublicUser,
} from "@/db/schema";
import { COHABS_PERKS_CATALOG } from "../cohabs-perks";
import { COMMUNITY_SEED_DATA } from "../community-seed";
import { deriveInitials } from "../remembered-accounts";
import { SEED_HOUSE_META, chunkArray } from "./mappers";

const COMMUNITY_SEED_LOCK_ID = 74839202;

let isCommunitySeedVerified = false;
let communitySeedInFlight: Promise<void> | null = null;

export async function ensureCommunitySeeded(): Promise<void> {
  if (isCommunitySeedVerified) {
    return;
  }
  if (communitySeedInFlight) {
    return communitySeedInFlight;
  }

  communitySeedInFlight = runEnsureCommunitySeeded()
    .then(() => {
      isCommunitySeedVerified = true;
    })
    .finally(() => {
      communitySeedInFlight = null;
    });

  return communitySeedInFlight;
}

async function runEnsureCommunitySeeded(): Promise<void> {
  const db = getDb();
  const [
    [{ houseCount }],
    [{ memberCount }],
    [{ meetupCount }],
    [{ partnerCount }],
    [{ globalVirtualCount }],
  ] = await Promise.all([
    db.select({ houseCount: count() }).from(houses),
    db.select({ memberCount: count() }).from(houseMembers),
    db.select({ meetupCount: count() }).from(meetups),
    db.select({ partnerCount: count() }).from(partners),
    db
      .select({ globalVirtualCount: count() })
      .from(meetups)
      .where(eq(meetups.scope, "global_virtual")),
  ]);

  if (
    houseCount >= 20 &&
    memberCount >= 100 &&
    meetupCount >= 10 &&
    partnerCount >= 22 &&
    globalVirtualCount > 0
  ) {
    return;
  }

  await db.transaction(async (tx) => {
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(${COMMUNITY_SEED_LOCK_ID});`,
    );

    // Clean up older 4-house starter rows if upgrading to the full 24-house mock dataset
    if (houseCount > 0 && houseCount < 20) {
      await tx.delete(meetups).where(like(meetups.id, "mtp_%"));
      await tx
        .delete(houseMembers)
        .where(
          and(like(houseMembers.id, "cm_%"), isNull(houseMembers.userId)),
        );
    }

    for (const batch of chunkArray(COMMUNITY_SEED_DATA.houses, 50)) {
      await tx
        .insert(houses)
        .values(
          batch.map((h) => ({
            id: h.id,
            name: h.name,
            neighborhood: h.neighborhood,
            city: h.city,
            atmosphere: h.atmosphere,
            energyClass: h.energyClass,
            inviteCode: h.inviteCode ?? `${h.id.toUpperCase()}-2026`,
          })),
        )
        .onConflictDoNothing();
    }

    const indexedMembers = COMMUNITY_SEED_DATA.members.map((m, idx) => ({
      id: m.id,
      houseId: m.houseId,
      name: m.name,
      room: m.room,
      avatarInitials: m.avatarInitials,
      dietary: m.dietary,
      isAwayThisWeek: m.isAwayThisWeek,
      interests: m.interests,
      wantToTry: m.wantToTry,
      availability: m.availability,
      groupSizePref: m.groupSizePref,
      job: m.job,
      nationality: m.nationality,
      bio: m.bio,
      isHouseAmbassador: m.isHouseAmbassador,
      openToCrossHouse: m.openToCrossHouse,
      optedInThisWeekend: m.optedInThisWeekend,
      weekendNote: m.weekendNote,
      socialScope: m.socialScope,
      clubNames: m.clubNames ?? [],
      moveInDate: m.moveInDate ?? null,
      moveOutDate: m.moveOutDate ?? null,
      leaseEndDate: m.leaseEndDate ?? null,
      stayMonths: m.stayMonths ?? 6,
      eventsAttendedCount: m.eventsAttendedCount ?? 0,
      weeklySuggestionCap: m.weeklySuggestionCap ?? 3,
      suggestionsPaused: m.suggestionsPaused ?? false,
      weeklyNotificationCap: m.weeklyNotificationCap ?? 3,
      notificationDelivery: m.notificationDelivery ?? "batched_digest",
      quietHoursStart: m.quietHoursStart ?? "22:00",
      quietHoursEnd: m.quietHoursEnd ?? "09:00",
      suggestionsSentThisWeek: m.suggestionsSentThisWeek ?? 0,
      notificationsSentThisWeek: m.notificationsSentThisWeek ?? 0,
      sortOrder: idx,
    }));

    for (const batch of chunkArray(indexedMembers, 100)) {
      await tx.insert(houseMembers).values(batch).onConflictDoNothing();
    }

    for (const batch of chunkArray(COMMUNITY_SEED_DATA.meetups, 50)) {
      await tx
        .insert(meetups)
        .values(
          batch.map((s) => ({
            id: s.id,
            city: s.city,
            houseId: s.houseId,
            title: s.title,
            activityTag: s.activityTag,
            cohabsCategory: s.cohabsCategory,
            description: s.description,
            timeSlot: s.timeSlot,
            scheduledLabel: s.scheduledLabel,
            location: s.location,
            minParticipants: s.minParticipants,
            maxParticipants: s.maxParticipants,
            status: s.status,
            origin: s.origin,
            createdByMemberId: s.createdByMemberId,
            finalizedPlan: s.finalizedPlan,
            scope: s.scope ?? "city",
            videoLink: s.videoLink ?? null,
            partnerPerkId: s.partnerPerkId ?? null,
            aiWhyMatched: s.aiWhyMatched ?? "",
            createdAt: new Date(s.createdAt),
          })),
        )
        .onConflictDoNothing();
    }

    const seedPartners = COHABS_PERKS_CATALOG.map((perk) => ({
      id: perk.id,
      name: perk.name,
      category: perk.category,
      city: perk.city,
      offerHeadline: perk.offerHeadline,
      description: perk.description,
      offerTerms: perk.offerTerms,
      promoCode: perk.promoCode ?? null,
      websiteUrl: perk.websiteUrl,
      isFeaturedSponsor: false,
    }));

    for (const batch of chunkArray(seedPartners, 50)) {
      await tx.insert(partners).values(batch).onConflictDoNothing();
    }

    for (const batch of chunkArray(COMMUNITY_SEED_DATA.participants, 100)) {
      await tx
        .insert(meetupParticipants)
        .values(
          batch.map((p) => ({
            meetupId: p.meetupId,
            memberId: p.memberId,
            status: p.status,
            commitmentStatus: p.commitmentStatus,
            joinedAt: new Date(p.joinedAt),
          })),
        )
        .onConflictDoNothing();
    }

    // Backfill v0.9.0 leases/clubs fields onto existing seeded members when upgrading in-place
    if (houseCount >= 20 && globalVirtualCount === 0) {
      const backfillPayload = COMMUNITY_SEED_DATA.members
        .filter(
          (m) =>
            (m.clubNames && m.clubNames.length > 0) ||
            Boolean(m.leaseEndDate) ||
            typeof m.stayMonths === "number",
        )
        .map((m) => ({
          id: m.id,
          club_names: m.clubNames ?? [],
          move_in_date: m.moveInDate ?? null,
          move_out_date: m.moveOutDate ?? null,
          lease_end_date: m.leaseEndDate ?? null,
          stay_months: m.stayMonths ?? 6,
          events_attended_count: m.eventsAttendedCount ?? 0,
        }));

      if (backfillPayload.length > 0) {
        const jsonPayload = JSON.stringify(backfillPayload);
        await tx.execute(sql`
          UPDATE house_members AS hm
          SET
            club_names = COALESCE(v.club_names, '[]'::jsonb),
            move_in_date = v.move_in_date,
            move_out_date = v.move_out_date,
            lease_end_date = v.lease_end_date,
            stay_months = COALESCE(v.stay_months, 6),
            events_attended_count = COALESCE(v.events_attended_count, 0)
          FROM jsonb_to_recordset(${jsonPayload}::jsonb) AS v(
            id text,
            club_names jsonb,
            move_in_date text,
            move_out_date text,
            lease_end_date text,
            stay_months double precision,
            events_attended_count integer
          )
          WHERE hm.id = v.id AND hm.user_id IS NULL;
        `);
      }
    }

    const [{ existingMsgs }] = await tx
      .select({ existingMsgs: count() })
      .from(meetupMessages);
    if (existingMsgs === 0 && COMMUNITY_SEED_DATA.messages.length > 0) {
      await tx.insert(meetupMessages).values(
        COMMUNITY_SEED_DATA.messages.map((msg) => ({
          meetupId: msg.meetupId,
          memberId: msg.memberId,
          memberName: msg.memberName,
          body: msg.body,
          createdAt: new Date(msg.createdAt),
        })),
      );
    }
  });
}

export async function ensureLinkedCommunityMember(
  user: PublicUser,
  houseId: string,
): Promise<string> {
  const db = getDb();
  const houseMemberRows = await db
    .select()
    .from(houseMembers)
    .where(eq(houseMembers.houseId, houseId))
    .orderBy(asc(houseMembers.sortOrder));

  const alreadyLinked = houseMemberRows.find((m) => m.userId === user.id);
  if (alreadyLinked) {
    return alreadyLinked.id;
  }

  const firstName = user.name.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
  const unlinkedMatch = houseMemberRows.find(
    (m) =>
      !m.userId &&
      (m.name.trim().toLowerCase() === user.name.trim().toLowerCase() ||
        (firstName.length >= 2 &&
          m.name.trim().split(/\s+/)[0]?.toLowerCase() === firstName)),
  );

  if (unlinkedMatch) {
    await db
      .update(houseMembers)
      .set({ userId: user.id, updatedAt: new Date() })
      .where(eq(houseMembers.id, unlinkedMatch.id));
    return unlinkedMatch.id;
  }

  // Also check if user already has a member profile in another house so we copy their interests
  const anyUserMember = await db
    .select()
    .from(houseMembers)
    .where(eq(houseMembers.userId, user.id))
    .limit(1);

  const memberId = `cm-${user.id.slice(0, 8)}-${houseId.slice(0, 6)}`;
  const existingById = houseMemberRows.find((m) => m.id === memberId);
  if (existingById) {
    await db
      .update(houseMembers)
      .set({ userId: user.id, updatedAt: new Date() })
      .where(eq(houseMembers.id, existingById.id));
    return existingById.id;
  }

  const baseProfile = anyUserMember[0];
  const displayName = user.name.trim() || "Cohabs Resident";
  const totalRooms = SEED_HOUSE_META.get(houseId)?.totalRooms ?? 15;
  const boundedRoom = (houseMemberRows.length % totalRooms) + 1;

  await db
    .insert(houseMembers)
    .values({
      id: memberId,
      houseId,
      userId: user.id,
      name: displayName,
      room: `Room ${boundedRoom}`,
      avatarInitials: deriveInitials(displayName),
      dietary: baseProfile?.dietary ?? "none",
      isAwayThisWeek: baseProfile?.isAwayThisWeek ?? false,
      interests:
        baseProfile && Array.isArray(baseProfile.interests) && baseProfile.interests.length > 0
          ? baseProfile.interests
          : ["Cooking", "Coffee", "Running"],
      wantToTry:
        baseProfile && Array.isArray(baseProfile.wantToTry) && baseProfile.wantToTry.length > 0
          ? baseProfile.wantToTry
          : ["Padel", "Sourdough Baking"],
      availability:
        baseProfile &&
        Array.isArray(baseProfile.availability) &&
        baseProfile.availability.length > 0
          ? baseProfile.availability
          : ["fri_eve", "sat_morn", "sun_aft"],
      groupSizePref: baseProfile?.groupSizePref ?? "small",
      job: baseProfile?.job ?? "Resident",
      nationality: baseProfile?.nationality ?? "BE",
      bio: baseProfile?.bio ?? "Excited to meet neighbors across Brussels!",
      isHouseAmbassador: false,
      openToCrossHouse: baseProfile?.openToCrossHouse ?? true,
      socialScope: baseProfile?.socialScope ?? "city",
      socialScopes: baseProfile?.socialScopes ?? ["city"],
      preferredTimeWindow: baseProfile?.preferredTimeWindow ?? "18:00-22:00",
      sortOrder: houseMemberRows.length,
    })
    .onConflictDoNothing();

  return memberId;
}

/**
 * Immediately assigns a brand-new registered user randomly to Flagey 10 or Jourdan 20
 * on account creation (only when they have not already been linked to a house).
 */

export async function resetCommunitySeedData(): Promise<void> {
  isCommunitySeedVerified = false;
  const db = getDb();
  await db.transaction(async (tx) => {
    await tx.delete(meetupMessages);
    await tx.delete(meetupParticipants);
    await tx.delete(meetups);
    await tx.delete(partners);
    await tx.delete(houseMembers);
    await tx.delete(houses);
  });
  await ensureCommunitySeeded();
}

