import type {
  AvailabilitySlot,
  CommunityHouse,
  CommunityMember,
  MeetupParticipantRecord,
  MeetupRecord,
} from "../community-types.ts";
import {
  generateVideoCallLink,
  getBudgetLimitEur,
  getSlotMeta,
  inferCategoryForTag,
  inferMeetupCostEur,
  normalizeTag,
} from "./constants.ts";
import { computeBuddyMatches } from "./scoring.ts";

export interface GeneratedMeetupDraft {
  meetup: Omit<MeetupRecord, "createdAt">;
  participantIds: string[];
}

export function generateProactiveMeetups(
  members: CommunityMember[],
  existingMeetups: MeetupRecord[],
  participants: MeetupParticipantRecord[],
  houses: CommunityHouse[],
  options?: {
    focusMemberId?: string;
    maxToGenerate?: number;
  },
): GeneratedMeetupDraft[] {
  const activeMembers = members.filter((m) => !m.isAwayThisWeek);
  const meetupSlotMap = new Map(existingMeetups.map((s) => [s.id, s.timeSlot]));
  const busySlotsByMember = new Map<string, Set<AvailabilitySlot>>();
  for (const p of participants) {
    if (p.status !== "joined") {
      continue;
    }
    const slot = meetupSlotMap.get(p.meetupId);
    if (!slot) {
      continue;
    }
    const set = busySlotsByMember.get(p.memberId) ?? new Set<AvailabilitySlot>();
    set.add(slot);
    busySlotsByMember.set(p.memberId, set);
  }
  const houseCityMap = new Map(houses.map((h) => [h.id, h.city]));
  const existingKeys = new Set(
    existingMeetups
      .filter((s) => s.status !== "cancelled")
      .map((s) => `${s.city.toLowerCase()}::${normalizeTag(s.activityTag)}::${s.timeSlot}`),
  );

  type Cluster = {
    city: string;
    tag: string;
    slot: AvailabilitySlot;
    memberIds: string[];
    focusIncluded: boolean;
    hasWantToTry: boolean;
    isGlobalVirtual: boolean;
  };

  const buckets = new Map<string, Cluster>();
  const focusMemberForScope = options?.focusMemberId
    ? activeMembers.find((m) => m.id === options.focusMemberId)
    : undefined;
  const globalMode = focusMemberForScope?.socialScope === "global_virtual";

  for (const member of activeMembers) {
    const memberCity = globalMode
      ? "Global"
      : (houseCityMap.get(member.houseId) ?? "Brussels");
    const memberTags = Array.from(
      new Set([
        ...member.wantToTry,
        ...member.interests,
        ...(member.clubNames ?? []),
      ]),
    );
    const busySlots = busySlotsByMember.get(member.id);
    for (const slot of member.availability) {
      if (busySlots?.has(slot)) {
        continue;
      }
      for (const tag of memberTags) {
        const key = `${memberCity.toLowerCase()}::${normalizeTag(tag)}::${slot}`;
        if (!globalMode && existingKeys.has(key)) {
          continue;
        }
        const existing = buckets.get(key) ?? {
          city: memberCity,
          tag,
          slot,
          memberIds: [],
          focusIncluded: false,
          hasWantToTry: false,
          isGlobalVirtual: globalMode,
        };
        if (!existing.memberIds.includes(member.id)) {
          existing.memberIds.push(member.id);
        }
        if (options?.focusMemberId === member.id) {
          existing.focusIncluded = true;
        }
        if (
          member.wantToTry.some((w) => normalizeTag(w) === normalizeTag(tag))
        ) {
          existing.hasWantToTry = true;
        }
        buckets.set(key, existing);
      }
    }
  }

  const focusMember = options?.focusMemberId
    ? activeMembers.find((m) => m.id === options.focusMemberId)
    : undefined;
  const declinedPairsForFocus = new Set<string>();
  if (focusMember) {
    const meetupById = new Map(existingMeetups.map((s) => [s.id, s]));
    for (const p of participants) {
      if (p.memberId === focusMember.id && p.status === "declined") {
        const sp = meetupById.get(p.meetupId);
        if (sp) {
          declinedPairsForFocus.add(
            `${normalizeTag(sp.activityTag)}::${sp.timeSlot}`,
          );
        }
      }
    }
  }

  const candidates = Array.from(buckets.values())
    .filter((cluster) => {
      if (cluster.memberIds.length < 2) {
        return false;
      }
      if (
        focusMember &&
        declinedPairsForFocus.has(
          `${normalizeTag(cluster.tag)}::${cluster.slot}`,
        )
      ) {
        return false;
      }
      if (focusMember && !cluster.focusIncluded) {
        return false;
      }
      // Check cross-house eligibility if members span houses
      const clusterMembers = cluster.memberIds
        .map((id) => activeMembers.find((m) => m.id === id))
        .filter((m): m is CommunityMember => m !== undefined);
      const uniqueHouses = new Set(clusterMembers.map((m) => m.houseId));
      if (
        uniqueHouses.size > 1 &&
        clusterMembers.every(
          (m) => m.socialScope === "house_only" || !m.openToCrossHouse,
        )
      ) {
        return false;
      }
      if (
        focusMember &&
        (focusMember.socialScope === "house_only" ||
          !focusMember.openToCrossHouse) &&
        clusterMembers.filter((m) => m.houseId === focusMember.houseId).length < 2
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.focusIncluded !== b.focusIncluded) {
        return a.focusIncluded ? -1 : 1;
      }
      if (a.hasWantToTry !== b.hasWantToTry) {
        return a.hasWantToTry ? -1 : 1;
      }
      return b.memberIds.length - a.memberIds.length;
    });

  const maxToGenerate = options?.maxToGenerate ?? 3;
  const generated: GeneratedMeetupDraft[] = [];
  const usedSlotsForFocus = new Set<AvailabilitySlot>();

  for (const cluster of candidates) {
    if (generated.length >= maxToGenerate) {
      break;
    }
    if (focusMember && usedSlotsForFocus.has(cluster.slot)) {
      continue;
    }

    const rawClusterMembers = cluster.memberIds
      .map((id) => activeMembers.find((m) => m.id === id))
      .filter((m): m is CommunityMember => m !== undefined);

    const eligibleClusterMembers =
      focusMember &&
      (focusMember.socialScope === "house_only" ||
        !focusMember.openToCrossHouse)
        ? rawClusterMembers.filter((m) => m.houseId === focusMember.houseId)
        : rawClusterMembers;

    const prioritized = [...eligibleClusterMembers].sort((a, b) => {
      if (a.optedInThisWeekend !== b.optedInThisWeekend) {
        return a.optedInThisWeekend ? -1 : 1;
      }
      return 0;
    });

    const wantsLargeGroup =
      prioritized.length >= 6 ||
      prioritized.filter((m) => m.groupSizePref === "group").length >
        prioritized.length / 2;
    const capSize = wantsLargeGroup ? 8 : 6;
    const selectedMembers = prioritized.slice(0, capSize);
    const selectedIds = selectedMembers.map((m) => m.id);
    if (selectedIds.length < 2) {
      continue;
    }
    const clusterMembers = selectedMembers;

    // Choose host house with the most members in cluster (or focus member's house)
    const houseCounts = new Map<string, number>();
    for (const m of clusterMembers) {
      houseCounts.set(m.houseId, (houseCounts.get(m.houseId) ?? 0) + 1);
    }
    let hostHouseId = focusMember?.houseId ?? clusterMembers[0].houseId;
    let bestCount = -1;
    for (const [hid, count] of houseCounts.entries()) {
      if (count > bestCount) {
        bestCount = count;
        hostHouseId = hid;
      }
    }

    const hostHouse =
      houses.find((h) => h.id === hostHouseId) ?? houses[0];
    const slotMeta = getSlotMeta(cluster.slot);
    const category = inferCategoryForTag(cluster.tag);
    const houseNamesCount = new Set(clusterMembers.map((m) => m.houseId)).size;
    const minBudgetLimit = Math.min(
      ...clusterMembers.map((m) => getBudgetLimitEur(m.budgetPref)),
    );
    const rawInferredCost = inferMeetupCostEur({
      activityTag: cluster.tag,
      partnerPerkId: null,
      estimatedCostEur: undefined,
      scope: cluster.isGlobalVirtual ? "global_virtual" : "city",
      title: cluster.tag,
    });
    if (
      !cluster.isGlobalVirtual &&
      Number.isFinite(minBudgetLimit) &&
      rawInferredCost > minBudgetLimit
    ) {
      continue;
    }
    const inferredLocation = cluster.isGlobalVirtual
      ? "Global Video Room (Live Link)"
      : getLocationForActivity(
          cluster.tag,
          hostHouse?.name ?? "Cohabs House",
          hostHouse?.neighborhood ?? hostHouse?.city ?? "Brussels",
        );

    const minParticipants =
      selectedIds.length >= 6
        ? 4
        : wantsLargeGroup
          ? 4
          : Math.min(3, Math.max(2, selectedIds.length - 1));
    const maxParticipants = wantsLargeGroup
      ? 8
      : Math.max(minParticipants + 1, Math.min(8, selectedIds.length + 1));

    const safeTagSlug = normalizeTag(cluster.tag).replace(/[^a-z0-9]+/g, "-");
    const id = `mtp_auto_${safeTagSlug}_${cluster.slot}_${Math.abs(
      selectedIds.join("-").length * 31 + existingMeetups.length + generated.length,
    )}`;

    const title = cluster.isGlobalVirtual
      ? `Global Virtual ${cluster.tag} Session (${slotMeta.shortLabel})`
      : buildGeneratedTitle(cluster.tag, slotMeta.shortLabel);
    const isGlobalVirtual = cluster.isGlobalVirtual;
    const videoLink = isGlobalVirtual ? generateVideoCallLink(id, title) : null;
    const scope = isGlobalVirtual
      ? ("global_virtual" as const)
      : houseNamesCount <= 1
        ? ("house_only" as const)
        : ("city" as const);
    const description = isGlobalVirtual
      ? `Global virtual meetup linking ${selectedIds.length} Cohabs residents across countries on ${slotMeta.shortLabel} (${cluster.tag}).`
      : houseNamesCount > 1
        ? `Auto-matched ${selectedIds.length} residents across ${houseNamesCount} ${cluster.city} houses free on ${slotMeta.shortLabel} who share ${cluster.tag}.`
        : `Auto-matched ${selectedIds.length} housemates in ${hostHouse?.name ?? "your house"} free on ${slotMeta.shortLabel} for ${cluster.tag}.`;

    generated.push({
      meetup: {
        id,
        city: hostHouse?.city ?? (isGlobalVirtual ? "Brussels" : cluster.city),
        houseId: hostHouseId,
        title,
        activityTag: cluster.tag,
        cohabsCategory: category,
        description,
        timeSlot: cluster.slot,
        scheduledLabel: slotMeta.defaultScheduleLabel,
        location: inferredLocation,
        minParticipants,
        maxParticipants,
        status: "suggested",
        origin: isGlobalVirtual ? "coffee_roulette" : "auto_match",
        createdByMemberId: selectedIds[0],
        finalizedPlan: "",
        scope,
        videoLink,
        estimatedCostEur: rawInferredCost,
        aiWhyMatched: `Matched ${selectedIds.length} residents on ${slotMeta.shortLabel} & ${cluster.tag}.`,
      },
      participantIds: selectedIds,
    });

    if (focusMember) {
      usedSlotsForFocus.add(cluster.slot);
    }
    existingKeys.add(`${cluster.city.toLowerCase()}::${normalizeTag(cluster.tag)}::${cluster.slot}`);
  }

  // Fallback: if a focus member was requested (e.g. isolated resident rescue) and still had 0 drafts,
  // pair them with an ambassador or top compatible resident on their first free slot.
  if (focusMember && generated.length === 0 && activeMembers.length > 1) {
    const buddyMatches = computeBuddyMatches(focusMember, activeMembers, houses);
    const topBuddy = buddyMatches[0];
    if (topBuddy) {
      const slot =
        topBuddy.sharedSlots[0] ?? focusMember.availability[0] ?? "sat_aft";
      const slotMeta = getSlotMeta(slot);
      const tag = topBuddy.suggestedActivity;
      const hostHouse =
        houses.find((h) => h.id === focusMember.houseId) ?? houses[0];

      generated.push({
        meetup: {
          id: `mtp_rescue_${focusMember.id}_${slot}_${existingMeetups.length}`,
          city: hostHouse?.city ?? "Brussels",
          houseId: focusMember.houseId,
          title: `${tag} Coffee & Intro with ${topBuddy.member.name.split(" ")[0]}`,
          activityTag: tag,
          cohabsCategory: inferCategoryForTag(tag),
          description: `Personal 2-person buddy Meetup matched around ${slotMeta.shortLabel} and shared ${tag}.`,
          timeSlot: slot,
          scheduledLabel: slotMeta.defaultScheduleLabel,
          location: `${hostHouse?.name ?? "Cohabs House"} Kitchen`,
          minParticipants: 2,
          maxParticipants: 3,
          status: "suggested",
          origin: "auto_match",
          createdByMemberId: topBuddy.member.id,
          finalizedPlan: "",
        },
        participantIds: [topBuddy.member.id, focusMember.id],
      });
    }
  }

  void participants;
  return generated;
}

function getLocationForActivity(
  tag: string,
  houseName: string,
  neighborhood: string,
): string {
  const lower = tag.toLowerCase();
  if (lower.includes("run")) {
    return `Meet outside ${houseName} · ${neighborhood}`;
  }
  if (
    lower.includes("cook") ||
    lower.includes("sourdough") ||
    lower.includes("board")
  ) {
    return `${houseName} Kitchen & Dining Room`;
  }
  if (lower.includes("padel")) {
    return `Tero Padel Louise (${neighborhood})`;
  }
  if (lower.includes("climb") || lower.includes("boulder")) {
    return `Arkose / Bouldering Gym (${neighborhood})`;
  }
  if (lower.includes("coffee") || lower.includes("book")) {
    return `Neighborhood Café near ${houseName}`;
  }
  if (lower.includes("photo") || lower.includes("art")) {
    return `${neighborhood} Studio Walk`;
  }
  return `${houseName} Living Room`;
}

function buildGeneratedTitle(tag: string, shortSlot: string): string {
  const lower = tag.toLowerCase();
  if (lower.includes("run")) {
    return `${shortSlot} 5K Accountability Run`;
  }
  if (lower.includes("cook") || lower.includes("sourdough")) {
    return `${shortSlot} Shared ${tag} Table`;
  }
  if (lower.includes("padel")) {
    return `${shortSlot} Padel Small-Group Match`;
  }
  if (lower.includes("coffee") || lower.includes("founder")) {
    return `${shortSlot} Espresso & Catch-Up`;
  }
  if (lower.includes("photo")) {
    return `${shortSlot} Neighborhood Photo Stroll`;
  }
  if (lower.includes("board")) {
    return `${shortSlot} Small-Table Board Games`;
  }
  return `${shortSlot} ${tag} Micro-Meetup`;
}

