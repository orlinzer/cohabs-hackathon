import "server-only";

import { randomUUID } from "node:crypto";
import { and, asc, count, desc, eq, isNull, like, sql } from "drizzle-orm";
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
import { COHABS_PERKS_CATALOG } from "./cohabs-perks";
import { COMMUNITY_SEED_DATA } from "./community-seed";
import type {
  AvailabilitySlot,
  CohabsCategory,
  CommunityHouse,
  CommunityMember,
  CommunitySnapshot,
  DinnerKitConfig,
  GroupSizePref,
  NotificationDelivery,
  PartnerRecord,
  SocialScope,
  MeetupMessageRecord,
  MeetupOrigin,
  MeetupParticipantRecord,
  MeetupRecord,
} from "./community-types";
import {
  computeCommunityHealth,
  createDinnerKitFromPreset,
  generateProactiveMeetups,
  generateVideoCallLink,
} from "./matcher";
import { deriveInitials } from "./remembered-accounts";

const DEFAULT_HOUSE_ID = COMMUNITY_SEED_DATA.defaultHouseId;
const SEED_HOUSE_META = new Map(
  COMMUNITY_SEED_DATA.houses.map((h) => [h.id, h]),
);
const SEED_MEMBER_BIRTHDATE = new Map(
  COMMUNITY_SEED_DATA.members.map((m) => [m.id, m.birthDate ?? null]),
);

export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "true";
}

function mapHouseRow(row: typeof houses.$inferSelect): CommunityHouse {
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

function mapMemberRow(row: typeof houseMembers.$inferSelect): CommunityMember {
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

function mapMeetupRow(row: typeof meetups.$inferSelect): MeetupRecord {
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
    dinnerKit: row.dinnerKit ?? null,
    scope: row.scope ?? "city",
    videoLink: row.videoLink ?? null,
    partnerPerkId: row.partnerPerkId ?? null,
    aiWhyMatched: row.aiWhyMatched ?? "",
    estimatedCost: row.estimatedCost ?? "Free",
    createdAt: row.createdAt.toISOString(),
  };
}

function mapPartnerRow(row: typeof partners.$inferSelect): PartnerRecord {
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

function mapParticipantRow(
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

function mapMessageRow(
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

function chunkArray<T>(items: T[], size = 100): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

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
    [{ ramenKitCount }],
    [{ partnerCount }],
    [{ globalVirtualCount }],
  ] = await Promise.all([
    db.select({ houseCount: count() }).from(houses),
    db.select({ memberCount: count() }).from(houseMembers),
    db.select({ meetupCount: count() }).from(meetups),
    db
      .select({ ramenKitCount: count() })
      .from(meetups)
      .where(eq(meetups.title, "Flagey 10 Friday Ramen & Dinner Kit")),
    db.select({ partnerCount: count() }).from(partners),
    db
      .select({ globalVirtualCount: count() })
      .from(meetups)
      .where(eq(meetups.scope, "global_virtual")),
  ]);

  if (
    houseCount >= 20 &&
    memberCount >= 100 &&
    meetupCount > 0 &&
    ramenKitCount > 0 &&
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
            dinnerKit: s.dinnerKit,
            scope: s.scope ?? "city",
            videoLink: s.videoLink ?? null,
            partnerPerkId: s.partnerPerkId ?? null,
            aiWhyMatched: s.aiWhyMatched ?? "",
            estimatedCost: s.estimatedCost ?? "Free",
            createdAt: new Date(s.createdAt),
          })),
        )
        .onConflictDoNothing();
    }

    const seedPartners = [
      {
        id: "hellofresh-featured",
        name: "HelloFresh",
        category: "Food & Drinks",
        city: "Global",
        offerHeadline: "Cohabs House Dinner Kits — up to 35% off group boxes",
        description:
          "Official Cohabs coliving sponsor powering shared Ramen, Tacos, and Risotto house dinner kits across all 24 houses.",
        offerTerms: [
          "Delivered straight to your Cohabs kitchen",
          "Supports Bring Items or Split Box €9.50/member",
        ],
        promoCode: "COHABS-FRESH35",
        websiteUrl: "https://www.hellofresh.com",
        isFeaturedSponsor: true,
      },
      ...COHABS_PERKS_CATALOG.map((perk) => ({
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
      })),
    ];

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

    // Backfill v0.6.0 fields onto existing v0.5.0 seeded rows if upgrading in-place
    if (houseCount >= 20 && ramenKitCount === 0) {
      for (const m of COMMUNITY_SEED_DATA.members.filter(
        (entry) => entry.optedInThisWeekend || entry.socialScope === "house_only",
      )) {
        await tx
          .update(houseMembers)
          .set({
            optedInThisWeekend: m.optedInThisWeekend,
            weekendNote: m.weekendNote,
            socialScope: m.socialScope,
          })
          .where(and(eq(houseMembers.id, m.id), isNull(houseMembers.userId)));
      }
      for (const s of COMMUNITY_SEED_DATA.meetups.filter(
        (entry) => Boolean(entry.dinnerKit) || Boolean(entry.finalizedPlan),
      )) {
        await tx
          .update(meetups)
          .set({
            finalizedPlan: s.finalizedPlan,
            dinnerKit: s.dinnerKit,
          })
          .where(eq(meetups.id, s.id));
      }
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

async function ensureLinkedCommunityMember(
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

  await db
    .insert(houseMembers)
    .values({
      id: memberId,
      houseId,
      userId: user.id,
      name: displayName,
      room: `Room ${houseMemberRows.length + 1}`,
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

const DEMO_DEFAULT_HOUSE_IDS = ["flagey-10", "jourdan-20"] as const;

export async function getCommunitySnapshot(
  requestedHouseId?: string,
  user?: PublicUser | null,
): Promise<CommunitySnapshot> {
  await ensureCommunitySeeded();
  const db = getDb();

  const [
    allHouseRows,
    allMemberRows,
    meetupRows,
    participantRows,
    messageRows,
    partnerRows,
  ] = await Promise.all([
    db.select().from(houses).orderBy(asc(houses.createdAt)),
    db.select().from(houseMembers).orderBy(asc(houseMembers.sortOrder)),
    db.select().from(meetups).orderBy(desc(meetups.createdAt)),
    db.select().from(meetupParticipants).orderBy(asc(meetupParticipants.joinedAt)),
    db.select().from(meetupMessages).orderBy(asc(meetupMessages.createdAt)),
    db
      .select()
      .from(partners)
      .orderBy(desc(partners.isFeaturedSponsor), asc(partners.name)),
  ]);

  const mappedHouses = allHouseRows.map(mapHouseRow);
  const assignedRow = user
    ? allMemberRows.find((m) => m.userId === user.id)
    : undefined;

  let resolvedHouseId = DEFAULT_HOUSE_ID;
  if (user) {
    if (assignedRow) {
      resolvedHouseId =
        user.role === "admin" && requestedHouseId
          ? requestedHouseId
          : assignedRow.houseId;
    } else if (user.role === "admin" && requestedHouseId) {
      resolvedHouseId = requestedHouseId;
    } else {
      // Demo: randomly assign brand-new signed-up accounts to Flagey 10 or Jourdan 20
      const randomHouseId =
        DEMO_DEFAULT_HOUSE_IDS[
          Math.floor(Math.random() * DEMO_DEFAULT_HOUSE_IDS.length)
        ];
      resolvedHouseId = mappedHouses.some((h) => h.id === randomHouseId)
        ? randomHouseId
        : DEFAULT_HOUSE_ID;
    }
  } else if (requestedHouseId) {
    resolvedHouseId = requestedHouseId;
  }

  const selectedHouse =
    mappedHouses.find((h) => h.id === resolvedHouseId) ??
    mappedHouses.find((h) => h.id === DEFAULT_HOUSE_ID) ??
    mappedHouses[0] ??
    COMMUNITY_SEED_DATA.houses[0];

  let currentMemberId: string | null = null;
  let finalMemberRows = allMemberRows;
  if (user) {
    currentMemberId = await ensureLinkedCommunityMember(user, selectedHouse.id);
    finalMemberRows = await db
      .select()
      .from(houseMembers)
      .orderBy(asc(houseMembers.sortOrder));
  } else {
    const houseMembersList = allMemberRows.filter(
      (m) => m.houseId === selectedHouse.id,
    );
    currentMemberId = houseMembersList[0]?.id ?? allMemberRows[0]?.id ?? null;
  }

  const mappedMembers = finalMemberRows.map(mapMemberRow);
  const mappedMeetups = meetupRows.map(mapMeetupRow);
  const mappedParticipants = participantRows.map(mapParticipantRow);
  const mappedMessages = messageRows.map(mapMessageRow);
  const mappedPartners = partnerRows.map(mapPartnerRow);

  // Scope resident payload to the selected house's city (plus inter-city Coffee Roulette & Global Virtual)
  const cityHouseIds = new Set(
    mappedHouses
      .filter((h) => h.city === selectedHouse.city)
      .map((h) => h.id),
  );
  const cityMembers = mappedMembers.filter((m) => cityHouseIds.has(m.houseId));
  const cityMeetups = mappedMeetups.filter(
    (s) =>
      s.city === selectedHouse.city ||
      s.origin === "coffee_roulette" ||
      s.scope === "global_virtual",
  );
  const cityMeetupIds = new Set(cityMeetups.map((s) => s.id));
  const cityParticipants = mappedParticipants.filter((p) =>
    cityMeetupIds.has(p.meetupId),
  );
  const cityMessages = mappedMessages.filter((m) =>
    cityMeetupIds.has(m.meetupId),
  );
  const cityHouses = mappedHouses.filter((h) => h.city === selectedHouse.city);
  const cityClubs = (COMMUNITY_SEED_DATA.clubs ?? []).filter(
    (c) => c.city.toLowerCase() === selectedHouse.city.toLowerCase(),
  );
  const houseTickets = (COMMUNITY_SEED_DATA.houseTickets ?? []).filter(
    (t) => t.houseId === selectedHouse.id,
  );

  const health = computeCommunityHealth(
    cityHouses,
    cityMembers,
    cityMeetups,
    cityParticipants,
  );

  return {
    house: selectedHouse,
    houses: mappedHouses,
    members: cityMembers,
    meetups: cityMeetups,
    participants: cityParticipants,
    messages: cityMessages,
    partners: mappedPartners,
    clubs: cityClubs,
    houseTickets,
    health,
    demoMode: isDemoMode(),
    currentUser: user
      ? {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        }
      : null,
    currentMemberId,
  };
}

export async function updateMemberProfile(
  memberId: string,
  updates: {
    interests?: string[];
    wantToTry?: string[];
    clubNames?: string[];
    availability?: AvailabilitySlot[];
    groupSizePref?: GroupSizePref;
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
      ...(updates.groupSizePref !== undefined
        ? { groupSizePref: updates.groupSizePref }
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
  aiWhyMatched?: string;
  estimatedCost?: string;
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
      aiWhyMatched: input.aiWhyMatched ?? "",
      estimatedCost: input.estimatedCost ?? "Free",
    })
    .returning();

  await db
    .insert(meetupParticipants)
    .values({
      meetupId: id,
      memberId: input.createdByMemberId,
      status: "joined",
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
    `Starter Plan: Meet ${input.scheduledLabel} at ${input.location}${
      input.estimatedCost && input.estimatedCost !== "Free"
        ? ` (~${input.estimatedCost})`
        : ""
    }. Tap Lock In once you're confirmed!`;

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

export async function updateMeetupDinnerKit(
  meetupId: string,
  memberId: string,
  memberName: string,
  payload:
    | { action: "enable"; presetKey: string }
    | { action: "set_mode"; mode: "bring_items" | "cohabs_box" }
    | { action: "claim_item"; itemId: string }
    | { action: "disable" },
): Promise<MeetupRecord | null> {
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

  let nextKit: DinnerKitConfig | null = meetupRow.dinnerKit ?? null;
  const firstName = memberName.trim().split(/\s+/)[0] || memberName;

  if (payload.action === "enable") {
    nextKit = createDinnerKitFromPreset(payload.presetKey, memberId, memberName);
  } else if (payload.action === "disable") {
    nextKit = null;
  } else if (payload.action === "set_mode" && nextKit) {
    nextKit = { ...nextKit, mode: payload.mode };
  } else if (payload.action === "claim_item" && nextKit) {
    nextKit = {
      ...nextKit,
      items: nextKit.items.map((item) => {
        if (item.id !== payload.itemId) {
          return item;
        }
        const alreadyClaimedByMe = item.claimedByMemberId === memberId;
        return {
          ...item,
          claimedByMemberId: alreadyClaimedByMe ? null : memberId,
          claimedByName: alreadyClaimedByMe ? null : firstName,
        };
      }),
    };
  }

  const [updated] = await db
    .update(meetups)
    .set({ dinnerKit: nextKit, updatedAt: new Date() })
    .where(eq(meetups.id, meetupId))
    .returning();

  return updated ? mapMeetupRow(updated) : null;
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

export async function getAdminCommunityOverview() {
  await ensureCommunitySeeded();
  const db = getDb();

  const [allHouseRows, allMemberRows, meetupRows, participantRows] =
    await Promise.all([
      db.select().from(houses).orderBy(asc(houses.createdAt)),
      db.select().from(houseMembers).orderBy(asc(houseMembers.sortOrder)),
      db.select().from(meetups).orderBy(desc(meetups.createdAt)),
      db.select().from(meetupParticipants).orderBy(asc(meetupParticipants.joinedAt)),
    ]);

  const mappedHouses = allHouseRows.map(mapHouseRow);
  const mappedMembers = allMemberRows.map(mapMemberRow);
  const mappedMeetups = meetupRows.map(mapMeetupRow);
  const mappedParticipants = participantRows.map(mapParticipantRow);

  const health = computeCommunityHealth(
    mappedHouses,
    mappedMembers,
    mappedMeetups,
    mappedParticipants,
  );

  return {
    houses: mappedHouses,
    members: mappedMembers,
    meetups: mappedMeetups,
    participants: mappedParticipants,
    health,
  };
}
