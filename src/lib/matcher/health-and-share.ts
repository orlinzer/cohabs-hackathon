import type {
  CommunityHealthReport,
  CommunityHouse,
  CommunityMember,
  HouseHealthMetric,
  MeetupParticipantRecord,
  MeetupRecord,
} from "../community-types.ts";

export function computeCommunityHealth(
  houses: CommunityHouse[],
  members: CommunityMember[],
  meetups: MeetupRecord[],
  participants: MeetupParticipantRecord[],
): CommunityHealthReport {
  const realHouses = houses.filter(
    (h) => !/maison\s+louise/i.test(h.name) && !/maison-louise/i.test(h.id),
  );
  const realHouseIds = new Set(realHouses.map((h) => h.id));
  const realMembers = members.filter((m) => realHouseIds.has(m.houseId));

  const joinedMeetupIdsByMember = new Map<string, Set<string>>();
  for (const p of participants) {
    if (p.status === "joined") {
      const set = joinedMeetupIdsByMember.get(p.memberId) ?? new Set<string>();
      set.add(p.meetupId);
      joinedMeetupIdsByMember.set(p.memberId, set);
    }
  }

  const activeMeetups = meetups.filter((s) => s.status !== "cancelled");
  const confirmedMeetups = activeMeetups.filter((s) => s.status === "confirmed");
  const autoMatchedMeetups = activeMeetups.filter(
    (s) => s.origin === "auto_match" || s.origin === "coffee_roulette",
  );

  const memberHouseMap = new Map(realMembers.map((m) => [m.id, m.houseId]));
  let crossHouseLinksCount = 0;
  for (const meetup of activeMeetups) {
    const joined = participants.filter(
      (p) => p.meetupId === meetup.id && p.status === "joined",
    );
    for (const p of joined) {
      const mHouse = memberHouseMap.get(p.memberId);
      if (mHouse && mHouse !== meetup.houseId) {
        crossHouseLinksCount += 1;
      }
    }
  }

  const totalJoinedLinks = participants.filter(
    (p) => p.status === "joined",
  ).length;
  const crossHousePct =
    totalJoinedLinks > 0
      ? Math.round((crossHouseLinksCount / totalJoinedLinks) * 100)
      : 0;

  const isolatedResidents: CommunityMember[] = [];
  const houseMetrics: HouseHealthMetric[] = realHouses.map((house) => {
    const hMembers = realMembers.filter((m) => m.houseId === house.id);
    const hHome = hMembers.filter((m) => !m.isAwayThisWeek);
    const engaged = hMembers.filter(
      (m) => (joinedMeetupIdsByMember.get(m.id)?.size ?? 0) > 0,
    );
    const isolated = hHome.filter(
      (m) => (joinedMeetupIdsByMember.get(m.id)?.size ?? 0) === 0,
    );
    isolatedResidents.push(...isolated);

    const hMeetups = activeMeetups.filter((s) => s.houseId === house.id);
    const hConfirmed = hMeetups.filter((s) => s.status === "confirmed");

    return {
      houseId: house.id,
      houseName: house.name,
      city: house.city,
      neighborhood: house.neighborhood,
      atmosphere: house.atmosphere,
      totalMembers: hMembers.length,
      homeMembers: hMembers.length,
      engagedMembers: engaged.length,
      engagementRatePct:
        hMembers.length > 0 ? Math.round((engaged.length / hMembers.length) * 100) : 0,
      isolatedMembers: isolated,
      activeMeetupsCount: hMeetups.length,
      confirmedMeetupsCount: hConfirmed.length,
      occupancyPct: house.occupancyPct,
      openTicketCount: house.openTicketCount,
    };
  });

  // Sort watchlist so leases ending <= 60 days appear at the very top
  isolatedResidents.sort((a, b) => {
    const aEnding = Boolean(a.leaseEndDate && a.leaseEndDate <= "2027-02-10");
    const bEnding = Boolean(b.leaseEndDate && b.leaseEndDate <= "2027-02-10");
    if (aEnding !== bEnding) {
      return aEnding ? -1 : 1;
    }
    const aDate = a.leaseEndDate ?? "9999-12-31";
    const bDate = b.leaseEndDate ?? "9999-12-31";
    return aDate.localeCompare(bDate);
  });

  const homeMembers = realMembers.filter((m) => !m.isAwayThisWeek);
  const engagedMembers = realMembers.filter(
    (m) => (joinedMeetupIdsByMember.get(m.id)?.size ?? 0) > 0,
  ).length;
  const overallEngagementPct =
    realMembers.length > 0
      ? Math.round((engagedMembers / realMembers.length) * 100)
      : 0;
  const activeLast30DaysPct = overallEngagementPct;

  const optedInWeekendCount = homeMembers.filter(
    (m) => m.optedInThisWeekend,
  ).length;
  const inHouseOnlyCount = realMembers.filter(
    (m) => m.socialScope === "house_only" || !m.openToCrossHouse,
  ).length;
  const activeMeetupIdSet = new Set(activeMeetups.map((s) => s.id));
  const activeJoinedLinks = participants.filter(
    (p) => p.status === "joined" && activeMeetupIdSet.has(p.meetupId),
  );
  const lockedInCount = activeJoinedLinks.filter(
    (p) => p.commitmentStatus === "locked_in",
  ).length;
  const lockedInRatePct =
    activeJoinedLinks.length > 0
      ? Math.round((lockedInCount / activeJoinedLinks.length) * 100)
      : 0;

  const cmHoursSaved = Number((autoMatchedMeetups.length * 2.5).toFixed(1));
  const estimatedRetentionEur = engagedMembers * 950;

  // Compute stay months directly from (move-out date or today) minus move-in date
  const todayMs = Date.now();
  const computeStayMonths = (m: CommunityMember): number => {
    if (m.moveInDate) {
      const startMs = Date.parse(m.moveInDate);
      const endMs = m.moveOutDate ? Date.parse(m.moveOutDate) : todayMs;
      if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs) {
        return Number(((endMs - startMs) / (1000 * 60 * 60 * 24 * 30.4375)).toFixed(1));
      }
    }
    return typeof m.stayMonths === "number" ? m.stayMonths : 6;
  };

  const allStays: number[] = [];
  const meetupUserStays: number[] = [];
  const nonUserStays: number[] = [];
  for (const m of realMembers) {
    const stay = computeStayMonths(m);
    allStays.push(stay);
    const isUser = (joinedMeetupIdsByMember.get(m.id)?.size ?? 0) > 0;
    if (isUser) {
      meetupUserStays.push(stay);
    } else {
      nonUserStays.push(stay);
    }
  }
  const avg = (arr: number[]) =>
    arr.length > 0
      ? Number((arr.reduce((sum, v) => sum + v, 0) / arr.length).toFixed(1))
      : 0;
  const avgStayMonths = avg(allStays);
  const meetupUsersAvgStayMonths = avg(meetupUserStays);
  const nonUsersAvgStayMonths = avg(nonUserStays);
  const stayLengthLiftMonths = Number(
    (meetupUsersAvgStayMonths - nonUsersAvgStayMonths).toFixed(1),
  );
  const renewalRiskCount = isolatedResidents.filter((m) =>
    Boolean(m.leaseEndDate && m.leaseEndDate <= "2027-02-10"),
  ).length;

  return {
    totalMembers: realMembers.length,
    homeMembers: homeMembers.length,
    engagedMembers,
    overallEngagementPct,
    activeLast30DaysPct,
    avgStayMonths,
    isolatedResidents,
    crossHouseLinksCount,
    crossHousePct,
    autoMatchedMeetupsCount: autoMatchedMeetups.length,
    confirmedMeetupsCount: confirmedMeetups.length,
    cmHoursSaved,
    estimatedRetentionEur,
    optedInWeekendCount,
    lockedInCount,
    lockedInRatePct,
    inHouseOnlyCount,
    meetupUsersAvgStayMonths,
    nonUsersAvgStayMonths,
    stayLengthLiftMonths,
    renewalRiskCount,
    houseMetrics,
  };
}

export function buildMeetupWhatsAppText(
  meetup: MeetupRecord,
  hostHouseName: string,
  participantNames: string[],
): string {
  const lines = [
    `✨ *Cohabs Meetups: ${meetup.title}*`,
    `🏷️ Pillar: ${meetup.cohabsCategory} · ${meetup.activityTag}`,
    `🗓️ When: ${meetup.scheduledLabel}`,
    `📍 Where: ${meetup.location} (${hostHouseName})`,
    `👥 Crew (${participantNames.length}/${meetup.maxParticipants}): ${participantNames.join(", ") || "Open"}`,
    "",
    meetup.description,
  ];
  return lines.join("\n");
}

export function buildMeetupIcs(
  meetup: MeetupRecord,
  hostHouseName: string,
): string {
  const now = new Date();
  const start = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  start.setUTCHours(10, 0, 0, 0);
  const end = new Date(start.getTime() + 60 * 60 * 1000);

  const fmt = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");

  const escape = (val: string) =>
    val.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Cohabs Meetups//Brussels Community//EN",
    "BEGIN:VEVENT",
    `UID:${meetup.id}@cohabs-meetup`,
    `DTSTAMP:${fmt(now)}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${escape(meetup.title)}`,
    `LOCATION:${escape(`${meetup.location} (${hostHouseName})`)}`,
    `DESCRIPTION:${escape(`${meetup.scheduledLabel} - ${meetup.description}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
