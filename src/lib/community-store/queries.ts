import "server-only";

import { randomInt } from "node:crypto";
import { asc, desc, eq } from "drizzle-orm";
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
import { COMMUNITY_SEED_DATA } from "../community-seed";
import {
  DEMO_ASSIGNMENT_HOUSE_IDS,
  pickRandomDemoHouseId,
  type CommunitySnapshot,
} from "../community-types";
import { computeCommunityHealth } from "../matcher";
import {
  DEFAULT_HOUSE_ID,
  isDemoMode,
  mapHouseRow,
  mapMeetupRow,
  mapMemberRow,
  mapMessageRow,
  mapParticipantRow,
  mapPartnerRow,
} from "./mappers";
import { ensureCommunitySeeded, ensureLinkedCommunityMember } from "./seed";

export async function listAllHouseMembers() {
  await ensureCommunitySeeded();
  const db = getDb();
  const rows = await db
    .select({
      id: houseMembers.id,
      houseId: houseMembers.houseId,
      userId: houseMembers.userId,
      name: houseMembers.name,
      room: houseMembers.room,
    })
    .from(houseMembers)
    .orderBy(asc(houseMembers.sortOrder));
  return rows;
}


export async function assignRandomDemoHouseToNewUser(
  user: PublicUser,
): Promise<{ houseId: string; memberId: string }> {
  await ensureCommunitySeeded();
  const db = getDb();

  const existing = await db
    .select({
      id: houseMembers.id,
      houseId: houseMembers.houseId,
    })
    .from(houseMembers)
    .where(eq(houseMembers.userId, user.id))
    .limit(1);

  if (existing.length > 0) {
    return { houseId: existing[0].houseId, memberId: existing[0].id };
  }

  const candidateHouseId = pickRandomDemoHouseId(
    randomInt(0, DEMO_ASSIGNMENT_HOUSE_IDS.length),
  );
  const matchingHouses = await db
    .select({ id: houses.id })
    .from(houses)
    .where(eq(houses.id, candidateHouseId))
    .limit(1);
  const resolvedHouseId =
    matchingHouses.length > 0 ? candidateHouseId : DEFAULT_HOUSE_ID;
  const memberId = await ensureLinkedCommunityMember(user, resolvedHouseId);
  return { houseId: resolvedHouseId, memberId };
}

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
      const randomHouseId = pickRandomDemoHouseId(
        randomInt(0, DEMO_ASSIGNMENT_HOUSE_IDS.length),
      );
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
    if (assignedRow && assignedRow.houseId === selectedHouse.id) {
      currentMemberId = assignedRow.id;
    } else {
      currentMemberId = await ensureLinkedCommunityMember(user, selectedHouse.id);
      finalMemberRows = await db
        .select()
        .from(houseMembers)
        .orderBy(asc(houseMembers.sortOrder));
    }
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
