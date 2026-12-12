import "server-only";

import { GoogleGenAI } from "@google/genai";
import { asc, desc } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  houseMembers,
  houses,
  partners,
  meetupParticipants,
  meetups,
} from "@/db/schema";
import {
  COHABS_PERKS_CATALOG,
  getPerkEstimatedCostEur,
  getPerksForCity,
} from "./cohabs-perks";
import {
  createMeetup,
  ensureCommunitySeeded,
  incrementMemberSuggestionCounters,
} from "./community-store";
import type {
  AvailabilitySlot,
  BudgetPref,
  CohabsCategory,
  CommunityHouse,
  CommunityMember,
  DietaryTag,
  GroupSizePref,
  HybridScoreBreakdown,
  PartnerRecord,
  SocialScope,
  MeetupParticipantRecord,
  MeetupRecord,
  SuggestionBudgetStatus,
} from "./community-types";
import { extractJsonObjectText, resolveGeminiConfig } from "./gemini-config";
import {
  buildDeterministicInterestVector,
  checkMemberSuggestionBudget,
  computeHybridScore,
  cosineSimilarity,
  generateProactiveMeetups,
  generateVideoCallLink,
  getBudgetLimitEur,
  getSlotMeta,
  inferCategoryForTag,
  inferMeetupCostEur,
} from "./matcher";

export interface GeminiMatchProposal {
  title: string;
  suggested_venue_or_perk: string;
  time_slot: AvailabilitySlot;
  scheduled_label: string;
  short_pitch: string;
  why_you_matched: string;
  activity_tag: string;
  cohabs_category: CohabsCategory;
  partner_perk_id: string | null;
  estimated_cost_eur: number;
  hybrid_score: HybridScoreBreakdown;
  matched_member_ids: string[];
  video_link: string | null;
}

export interface GeminiMatchPipelineResult {
  created: MeetupRecord[];
  proposals: GeminiMatchProposal[];
  engineMode: "gemini_live" | "deterministic_fallback" | "suppressed";
  usedLiveEmbedding: boolean;
  usedModel: string | null;
  budgetStatus: SuggestionBudgetStatus;
  suppressedReason?: string | null;
}

const VALID_SLOTS = new Set<AvailabilitySlot>([
  "weekday_morn",
  "lunch_break",
  "weekday_eve",
  "fri_eve",
  "sat_morn",
  "sat_aft",
  "sat_eve",
  "sun_morn",
  "sun_aft",
  "sun_eve",
]);

const geminiProposalSchema = z.object({
  proposals: z
    .array(
      z.object({
        title: z.string().trim().min(3).max(90),
        suggested_venue_or_perk: z.string().trim().min(2).max(120),
        time_slot: z.string().trim(),
        short_pitch: z.string().trim().min(8).max(260),
        why_you_matched: z.string().trim().min(8).max(320),
        activity_tag: z.string().trim().min(2).max(40).default("Social"),
        cohabs_category: z.enum(["Move", "Create", "Connect"]).default("Connect"),
        partner_perk_id: z.string().trim().nullable().optional(),
        estimated_cost_eur: z.number().int().min(0).max(200).optional(),
      }),
    )
    .min(1)
    .max(3),
});

function buildMemberSemanticText(
  member: CommunityMember,
  adHocVibe?: string,
): string {
  return [
    ...member.interests,
    ...member.wantToTry,
    ...(member.clubNames ?? []),
    member.weekendNote,
    adHocVibe ?? "",
  ]
    .filter(Boolean)
    .join(", ");
}

function getBusySlotsByMember(
  meetupsList: MeetupRecord[],
  participantsList: MeetupParticipantRecord[],
): Map<string, Set<AvailabilitySlot>> {
  const meetupMap = new Map(meetupsList.map((s) => [s.id, s]));
  const busy = new Map<string, Set<AvailabilitySlot>>();

  for (const p of participantsList) {
    if (p.status !== "joined") {
      continue;
    }
    const meetup = meetupMap.get(p.meetupId);
    if (!meetup || meetup.status === "cancelled" || meetup.status === "completed") {
      continue;
    }
    const set = busy.get(p.memberId) ?? new Set<AvailabilitySlot>();
    set.add(meetup.timeSlot);
    busy.set(p.memberId, set);
  }
  return busy;
}

function findMatchingPerk(
  tags: string[],
  city: string,
  partnerRows: PartnerRecord[],
  maxBudgetEur = Number.POSITIVE_INFINITY,
): PartnerRecord | null {
  const lowerTags = tags.map((t) => t.trim().toLowerCase()).filter(Boolean);
  if (lowerTags.length === 0) {
    return null;
  }
  const cityPerks = getPerksForCity(city);
  const perkMatch = cityPerks.find((perk) => {
    if (getPerkEstimatedCostEur(perk) > maxBudgetEur) {
      return false;
    }
    const perkTags = [
      ...perk.suggestedMeetup.matchingInterests,
      ...perk.suggestedMeetup.matchingWantToTry,
      perk.suggestedMeetup.activityTag,
      perk.category,
    ].map((kw) => kw.toLowerCase());
    return perkTags.some((kw) =>
      lowerTags.some((tag) => kw === tag || kw.includes(tag) || tag.includes(kw)),
    );
  });

  if (!perkMatch) {
    return null;
  }

  return (
    partnerRows.find((p) => p.id === perkMatch.id) ?? {
      id: perkMatch.id,
      name: perkMatch.name,
      category: perkMatch.category,
      city: perkMatch.city,
      offerHeadline: perkMatch.offerHeadline,
      description: perkMatch.description,
      offerTerms: perkMatch.offerTerms,
      promoCode: perkMatch.promoCode ?? null,
      websiteUrl: perkMatch.websiteUrl,
      isFeaturedSponsor: false,
    }
  );
}

async function computePairwiseInterestSimilarity(
  ai: GoogleGenAI | null,
  embeddingModels: string[],
  focusText: string,
  candidateTexts: string[],
  focusFallbackTags: string[],
  candidateFallbackTagsList: string[][],
): Promise<{ scores: number[]; usedLiveEmbedding: boolean }> {
  if (ai && candidateTexts.length > 0) {
    for (const model of embeddingModels) {
      try {
        const res = await ai.models.embedContent({
          model,
          contents: [focusText, ...candidateTexts],
          config: { outputDimensionality: 64 },
        });
        const embeddings = res.embeddings ?? [];
        const focusVec = embeddings[0]?.values;
        if (focusVec && focusVec.length > 0) {
          const scores = candidateTexts.map((_, idx) => {
            const cVec = embeddings[idx + 1]?.values;
            if (!cVec || cVec.length === 0) {
              return cosineSimilarity(
                buildDeterministicInterestVector(focusFallbackTags),
                buildDeterministicInterestVector(
                  candidateFallbackTagsList[idx] ?? [],
                ),
              );
            }
            return cosineSimilarity(focusVec, cVec);
          });
          return { scores, usedLiveEmbedding: true };
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "unknown error";
        console.warn(
          `Gemini embedding model ${model} failed, trying fallback:`,
          message,
        );
      }
    }
  }

  const focusVec = buildDeterministicInterestVector(focusFallbackTags);
  return {
    scores: candidateFallbackTagsList.map((tags) =>
      cosineSimilarity(focusVec, buildDeterministicInterestVector(tags)),
    ),
    usedLiveEmbedding: false,
  };
}

export async function runGeminiMatchPipeline(options: {
  focusMemberId?: string;
  houseId?: string;
  adHocVibe?: string;
  scope?: SocialScope;
  scopes?: SocialScope[];
  preferredTimeWindow?: string;
  groupSizePref?: GroupSizePref;
  groupSizePrefs?: GroupSizePref[];
  budgetPref?: BudgetPref;
  dietary?: DietaryTag;
  wantToTry?: string[];
  maxToGenerate?: number;
}): Promise<GeminiMatchPipelineResult> {
  await ensureCommunitySeeded();
  const db = getDb();

  const [houseRows, memberRows, meetupRows, participantRows, partnerRows] =
    await Promise.all([
      db.select().from(houses).orderBy(asc(houses.createdAt)),
      db.select().from(houseMembers).orderBy(asc(houseMembers.sortOrder)),
      db.select().from(meetups).orderBy(desc(meetups.createdAt)),
      db.select().from(meetupParticipants),
      db
        .select()
        .from(partners)
        .orderBy(desc(partners.isFeaturedSponsor), asc(partners.name)),
    ]);

  const mappedHouses: CommunityHouse[] = houseRows.map((r) => ({
    id: r.id,
    name: r.name,
    neighborhood: r.neighborhood,
    city: r.city,
    atmosphere: r.atmosphere,
    energyClass: r.energyClass,
    inviteCode: r.inviteCode,
  }));

  const mappedMembers: CommunityMember[] = memberRows.map((r) => ({
    id: r.id,
    houseId: r.houseId,
    userId: r.userId,
    name: r.name,
    room: r.room,
    avatarInitials: r.avatarInitials,
    dietary: r.dietary,
    isAwayThisWeek: r.isAwayThisWeek,
    interests: Array.isArray(r.interests) ? r.interests : [],
    wantToTry: Array.isArray(r.wantToTry) ? r.wantToTry : [],
    availability: Array.isArray(r.availability) ? r.availability : [],
    groupSizePref: r.groupSizePref ?? "small",
    groupSizePrefs:
      Array.isArray(r.groupSizePrefs) && r.groupSizePrefs.length > 0
        ? r.groupSizePrefs
        : [r.groupSizePref ?? "small"],
    budgetPref: r.budgetPref ?? "any",
    job: r.job,
    nationality: r.nationality,
    bio: r.bio,
    isHouseAmbassador: r.isHouseAmbassador,
    openToCrossHouse: r.openToCrossHouse,
    optedInThisWeekend: r.optedInThisWeekend,
    weekendNote: r.weekendNote,
    socialScope: r.socialScope ?? "city",
    socialScopes:
      Array.isArray(r.socialScopes) && r.socialScopes.length > 0
        ? r.socialScopes
        : [r.socialScope ?? "city"],
    preferredTimeWindow: r.preferredTimeWindow ?? "18:00-22:00",
    clubNames: Array.isArray(r.clubNames) ? r.clubNames : [],
    moveInDate: r.moveInDate ?? null,
    moveOutDate: r.moveOutDate ?? null,
    leaseEndDate: r.leaseEndDate ?? null,
    stayMonths: r.stayMonths ?? 6,
    eventsAttendedCount: r.eventsAttendedCount ?? 0,
    weeklySuggestionCap: r.weeklySuggestionCap ?? 3,
    suggestionsPaused: r.suggestionsPaused ?? false,
    weeklyNotificationCap: r.weeklyNotificationCap ?? 3,
    notificationDelivery: r.notificationDelivery ?? "batched_digest",
    quietHoursStart: r.quietHoursStart ?? "22:00",
    quietHoursEnd: r.quietHoursEnd ?? "09:00",
    suggestionsSentThisWeek: r.suggestionsSentThisWeek ?? 0,
    notificationsSentThisWeek: r.notificationsSentThisWeek ?? 0,
  }));

  const mappedMeetups: MeetupRecord[] = meetupRows.map((r) => ({
    id: r.id,
    city: r.city,
    houseId: r.houseId,
    title: r.title,
    activityTag: r.activityTag,
    cohabsCategory: r.cohabsCategory,
    description: r.description,
    timeSlot: r.timeSlot,
    scheduledLabel: r.scheduledLabel,
    location: r.location,
    minParticipants: r.minParticipants,
    maxParticipants: r.maxParticipants,
    status: r.status,
    origin: r.origin,
    createdByMemberId: r.createdByMemberId,
    finalizedPlan: r.finalizedPlan,
    scope: r.scope ?? "city",
    videoLink: r.videoLink ?? null,
    partnerPerkId: r.partnerPerkId ?? null,
    estimatedCostEur: r.estimatedCostEur ?? -1,
    aiWhyMatched: r.aiWhyMatched ?? "",
    createdAt: r.createdAt.toISOString(),
  }));

  const mappedParticipants: MeetupParticipantRecord[] = participantRows.map(
    (p) => ({
      id: p.id,
      meetupId: p.meetupId,
      memberId: p.memberId,
      status: p.status,
      commitmentStatus: p.commitmentStatus ?? "tentative",
      joinedAt: p.joinedAt.toISOString(),
    }),
  );

  const mappedPartners: PartnerRecord[] = partnerRows.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    city: p.city,
    offerHeadline: p.offerHeadline,
    description: p.description,
    offerTerms: Array.isArray(p.offerTerms) ? p.offerTerms : [],
    promoCode: p.promoCode ?? null,
    websiteUrl: p.websiteUrl,
    isFeaturedSponsor: p.isFeaturedSponsor,
  }));

  const focusMember =
    (options.focusMemberId
      ? mappedMembers.find((m) => m.id === options.focusMemberId)
      : undefined) ??
    (options.houseId
      ? mappedMembers.find((m) => m.houseId === options.houseId)
      : undefined) ??
    mappedMembers[0];

  if (!focusMember) {
    return {
      created: [],
      proposals: [],
      engineMode: "suppressed",
      usedLiveEmbedding: false,
      usedModel: null,
      budgetStatus: {
        canSuggest: false,
        remainingSuggestions: 0,
        canNotify: false,
        remainingNotifications: 0,
        inQuietHours: false,
        suppressReason: "No focus resident available",
      },
      suppressedReason: "No focus resident available",
    };
  }

  // Stage 1: Enforce Pause/Snooze for in-app generation; push caps & quiet hours apply strictly to notifications
  const budgetStatus = checkMemberSuggestionBudget(focusMember);
  if (!budgetStatus.canSuggest) {
    return {
      created: [],
      proposals: [],
      engineMode: "suppressed",
      usedLiveEmbedding: false,
      usedModel: null,
      budgetStatus,
      suppressedReason: budgetStatus.suppressReason,
    };
  }

  const focusHouse =
    mappedHouses.find((h) => h.id === focusMember.houseId) ?? mappedHouses[0];
  const activeScopes: SocialScope[] =
    options.scopes && options.scopes.length > 0
      ? options.scopes
      : options.scope
        ? [options.scope]
        : Array.isArray(focusMember.socialScopes) &&
            focusMember.socialScopes.length > 0
          ? focusMember.socialScopes
          : [focusMember.socialScope ?? "city"];
  const activeScope: SocialScope = activeScopes.includes("city")
    ? "city"
    : activeScopes.includes("global_virtual")
      ? "global_virtual"
      : "house_only";
  const maxAllowed = Math.max(1, Math.min(3, options.maxToGenerate ?? 3));

  const busySlotsByMember = getBusySlotsByMember(
    mappedMeetups,
    mappedParticipants,
  );
  const focusBusySlots =
    busySlotsByMember.get(focusMember.id) ?? new Set<AvailabilitySlot>();
  const meetupById = new Map(mappedMeetups.map((s) => [s.id, s]));
  const declinedTags = new Set(
    mappedParticipants
      .filter((p) => p.memberId === focusMember.id && p.status === "declined")
      .map((p) => meetupById.get(p.meetupId)?.activityTag.toLowerCase())
      .filter((t): t is string => Boolean(t)),
  );
  const houseCityMap = new Map(mappedHouses.map((h) => [h.id, h.city]));

  const scopedCandidates = mappedMembers
    .filter((m) => {
      if (m.id === focusMember.id || m.isAwayThisWeek) {
        return false;
      }
      const inSameHouse = m.houseId === focusMember.houseId;
      const inSameCity =
        houseCityMap.get(m.houseId) === focusHouse?.city &&
        (inSameHouse || m.openToCrossHouse);
      const allowsVirtual =
        m.openToCrossHouse ||
        m.socialScope === "global_virtual" ||
        (m.socialScopes ?? []).includes("global_virtual");

      if (activeScopes.includes("global_virtual") && allowsVirtual) {
        return true;
      }
      if (activeScopes.includes("city") && inSameCity) {
        return true;
      }
      if (activeScopes.includes("house_only") && inSameHouse) {
        return true;
      }
      return false;
    })
    .slice(0, 18);

  const geminiConfig = resolveGeminiConfig();
  const ai = geminiConfig.apiKey
    ? new GoogleGenAI({ apiKey: geminiConfig.apiKey })
    : null;

  const vibeWords = (options.adHocVibe ?? "")
    .split(/[\s,;]+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3);

  const focusTags = [
    ...focusMember.interests,
    ...(options.wantToTry ?? focusMember.wantToTry),
    ...(focusMember.clubNames ?? []),
    ...vibeWords,
  ];
  const effectiveBudgetPref = options.budgetPref ?? focusMember.budgetPref ?? "any";
  const effectiveDietary = options.dietary ?? focusMember.dietary ?? "none";
  const focusBudgetLimitEur = getBudgetLimitEur(effectiveBudgetPref);
  const cityPartners = mappedPartners.filter(
    (p) =>
      p.city.toLowerCase() === (focusHouse?.city ?? "Brussels").toLowerCase() ||
      p.city === "All Cities",
  );
  const focusText = buildMemberSemanticText(
    {
      ...focusMember,
      wantToTry: options.wantToTry ?? focusMember.wantToTry,
      dietary: effectiveDietary,
      budgetPref: effectiveBudgetPref,
    },
    options.adHocVibe,
  );
  const candidateTexts = scopedCandidates.map((c) => buildMemberSemanticText(c));
  const candidateTagLists = scopedCandidates.map((c) => [
    ...c.interests,
    ...c.wantToTry,
    ...(c.clubNames ?? []),
  ]);

  // Stage 2: Embedding similarity + Hybrid scoring
  const { scores: simScores, usedLiveEmbedding } =
    await computePairwiseInterestSimilarity(
      ai,
      geminiConfig.embeddingModels,
      focusText,
      candidateTexts,
      focusTags,
      candidateTagLists,
    );

  const focusAvail =
    focusMember.availability.length > 0
      ? focusMember.availability
      : (["sat_aft"] as AvailabilitySlot[]);
  const openSlots = focusAvail.filter((slot) => !focusBusySlots.has(slot));
  const candidateSlots = openSlots.length > 0 ? openSlots : focusAvail;

  const rankedCandidates = scopedCandidates
    .map((candidate, idx) => {
      const candidateBusy =
        busySlotsByMember.get(candidate.id) ?? new Set<AvailabilitySlot>();
      const sharedFreeSlots = candidateSlots.filter(
        (slot) =>
          candidate.availability.includes(slot) && !candidateBusy.has(slot),
      );
      const availabilityScore =
        sharedFreeSlots.length > 0 ? 1 : candidate.optedInThisWeekend ? 0.65 : 0.35;
      const perkFitScore = findMatchingPerk(
        [...focusTags, ...candidate.interests],
        focusHouse?.city ?? "Brussels",
        cityPartners,
        focusBudgetLimitEur,
      )
        ? 0.9
        : 0.45;
      const crossHouseNovelty =
        candidate.houseId !== focusMember.houseId ? 0.9 : 0.65;

      const breakdown = computeHybridScore({
        interestSimilarity: simScores[idx] ?? 0.5,
        availabilityScore,
        perkFitScore,
        noveltyScore: crossHouseNovelty,
      });

      return {
        member: candidate,
        breakdown,
        sharedFreeSlots,
      };
    })
    .sort((a, b) => b.breakdown.total - a.breakdown.total);

  // Target optimal group sizing of 6–8 residents
  const topCluster = rankedCandidates.slice(0, 7);
  const clusterIds = [
    focusMember.id,
    ...topCluster.map((entry) => entry.member.id),
  ];

  const dominantSlot: AvailabilitySlot =
    topCluster.find((c) => c.sharedFreeSlots.length > 0)?.sharedFreeSlots[0] ??
    candidateSlots[0] ??
    "sat_aft";
  const slotMeta = getSlotMeta(dominantSlot);

  const clusterMeanHybrid: HybridScoreBreakdown =
    topCluster.length > 0
      ? {
          interestEmbedding: Math.round(
            topCluster.reduce((s, c) => s + c.breakdown.interestEmbedding, 0) /
              topCluster.length,
          ),
          availability: Math.round(
            topCluster.reduce((s, c) => s + c.breakdown.availability, 0) /
              topCluster.length,
          ),
          perkFit: Math.round(
            topCluster.reduce((s, c) => s + c.breakdown.perkFit, 0) /
              topCluster.length,
          ),
          novelty: Math.round(
            topCluster.reduce((s, c) => s + c.breakdown.novelty, 0) /
              topCluster.length,
          ),
          total: Math.round(
            topCluster.reduce((s, c) => s + c.breakdown.total, 0) /
              topCluster.length,
          ),
        }
      : {
          interestEmbedding: 84,
          availability: 90,
          perkFit: 85,
          novelty: 75,
          total: 85,
        };

  const clusterMembersAll = [focusMember, ...topCluster.map((c) => c.member)];
  const groupMaxBudgetEur = Math.min(
    focusBudgetLimitEur,
    ...topCluster.map((c) => getBudgetLimitEur(c.member.budgetPref)),
  );
  const affordablePerks = cityPartners.filter((p) => {
    const cost = getPerkEstimatedCostEur({ id: p.id });
    return cost <= groupMaxBudgetEur;
  });

  const localPerksSummary = (affordablePerks.length > 0 ? affordablePerks : cityPartners)
    .slice(0, 8)
    .map(
      (p) =>
        `${p.id} | ${p.name} (${p.city}, ${p.category}, ~€${getPerkEstimatedCostEur({ id: p.id })} p.p.) -> ${p.offerHeadline}`,
    )
    .join("\n");

  const clusterSummary = clusterMembersAll
    .map(
      (m) =>
        `- ${m.name} (${m.houseId}, diet=${m.id === focusMember.id ? effectiveDietary : m.dietary}): interests=[${m.interests.join(", ")}], want_to_try=[${(m.id === focusMember.id ? options.wantToTry ?? m.wantToTry : m.wantToTry).join(", ")}], clubs=[${(m.clubNames ?? []).join(", ")}], slots=[${m.availability.join(", ")}]${m.weekendNote ? `, note="${m.weekendNote}"` : ""}`,
    )
    .join("\n");

  let proposals: GeminiMatchProposal[] = [];
  let engineMode: GeminiMatchPipelineResult["engineMode"] =
    "deterministic_fallback";
  let usedModel: string | null = null;
  const maxCostInstruction =
    activeScope === "global_virtual"
      ? "0 (virtual free hangout)"
      : Number.isFinite(groupMaxBudgetEur)
        ? `<= €${groupMaxBudgetEur} p.p. (HARD BUDGET LIMIT using lowest member budget)`
        : "realistic €0–€25 p.p.";

  // Stage 3: Gemini Structured Proposal Generation
  if (ai) {
    const prompt = `You are Alfred by Cohabs Meetups for coliving residents.
Generate ${Math.min(maxAllowed, 3)} hyper-specific, ready-to-RSVP group event proposals (target group size 6-8) in JSON format.

CRITICAL RULES:
- Match venue strictly to the activity (e.g. NEVER put baking/cooking/coffee at a gym like Animo; use a fitting venue or the house kitchen/living room).
- Budget hard filter: every proposal's estimated_cost_eur MUST be ${maxCostInstruction}.
- If Cooking / Sourdough Baking is in interests or want_to_try, include a Cooking or house dinner meetup respecting dietary constraints (${effectiveDietary}).
- Never reuse unrelated sports copy when building from the resident's mood/note.

Scope: ${activeScope} (${activeScope === "global_virtual" ? "Global Virtual remote hangout via Jitsi across cities" : activeScope === "house_only" ? `Strictly inside ${focusHouse?.name ?? focusMember.houseId}` : `Cross-house in ${focusHouse?.city ?? "Brussels"}`})
Resident's ad-hoc mood: "${options.adHocVibe || focusMember.weekendNote || "Open to meeting neighbors for food, sport, or creative hangs"}"

Resident Cluster:
${clusterSummary}

Eligible City Partner Perks (only attach a partner_perk_id if it genuinely fits the activity):
${localPerksSummary || "None matching current city/budget — suggest authentic free or local venues"}

Allowed time_slot enum values: weekday_morn, lunch_break, weekday_eve, fri_eve, sat_morn, sat_aft, sat_eve, sun_morn, sun_aft, sun_eve.

Return strict JSON matching:
{
  "proposals": [
    {
      "title": "short catchy title built from the activity (max 80 chars)",
      "suggested_venue_or_perk": "fitting venue or matching Cohabs perk name",
      "time_slot": "one allowed enum",
      "short_pitch": "1-2 inviting sentences matching the title & activity",
      "why_you_matched": "concise explanation referencing shared interests/clubs/perk/free slot/diet/budget",
      "activity_tag": "1-2 word tag e.g. Cooking, Running, Board games",
      "cohabs_category": "Move | Create | Connect",
      "partner_perk_id": "matching partner id from list above or null",
      "estimated_cost_eur": 0
    }
  ]
}`;

    for (const model of geminiConfig.proposalModels) {
      try {
        const res = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            temperature: 0.65,
          },
        });
        const rawText = res.text?.trim();
        if (!rawText) {
          continue;
        }
        const parsedJson: unknown = JSON.parse(extractJsonObjectText(rawText));
        const validated = geminiProposalSchema.safeParse(parsedJson);
        if (!validated.success) {
          continue;
        }

        proposals = validated.data.proposals.slice(0, maxAllowed).map((item) => {
          const validSlot: AvailabilitySlot = VALID_SLOTS.has(
            item.time_slot as AvailabilitySlot,
          )
            ? (item.time_slot as AvailabilitySlot)
            : dominantSlot;
          const validSlotMeta = getSlotMeta(validSlot);
          const matchingPartner = item.partner_perk_id
            ? cityPartners.find((p) => p.id === item.partner_perk_id) ?? null
            : null;
          const rawCost =
            activeScope === "global_virtual"
              ? 0
              : typeof item.estimated_cost_eur === "number"
                ? item.estimated_cost_eur
                : matchingPartner
                  ? getPerkEstimatedCostEur({ id: matchingPartner.id })
                  : inferMeetupCostEur({
                      activityTag: item.activity_tag,
                      partnerPerkId: null,
                      estimatedCostEur: undefined,
                      scope: activeScope,
                      title: item.title,
                    });
          const clampedCost =
            activeScope === "global_virtual"
              ? 0
              : Number.isFinite(groupMaxBudgetEur)
                ? Math.min(rawCost, groupMaxBudgetEur)
                : rawCost;
          return {
            title: item.title,
            suggested_venue_or_perk:
              matchingPartner?.name ?? item.suggested_venue_or_perk,
            time_slot: validSlot,
            scheduled_label: validSlotMeta.defaultScheduleLabel,
            short_pitch: item.short_pitch,
            why_you_matched: item.why_you_matched,
            activity_tag: item.activity_tag,
            cohabs_category: item.cohabs_category,
            partner_perk_id: matchingPartner?.id ?? null,
            estimated_cost_eur: clampedCost,
            hybrid_score: clusterMeanHybrid,
            matched_member_ids: clusterIds,
            video_link:
              activeScope === "global_virtual"
                ? generateVideoCallLink("virtual", item.title)
                : null,
          };
        });
        if (proposals.length > 0) {
          engineMode = "gemini_live";
          usedModel = model;
          break;
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "unknown error";
        console.warn(
          `Gemini proposal model ${model} failed, trying fallback:`,
          message,
        );
      }
    }
  }

  // Deterministic Perk-Aware Fallback when GEMINI_API_KEY is unset or unavailable
  if (proposals.length === 0) {
    const matchedPerk = findMatchingPerk(
      focusTags,
      focusHouse?.city ?? "Brussels",
      cityPartners,
      groupMaxBudgetEur,
    );
    const scopedMembersForFallback = mappedMembers.map((m) =>
      m.id === focusMember.id
        ? {
            ...m,
            socialScope: activeScope,
            socialScopes: activeScopes,
            openToCrossHouse: activeScope !== "house_only",
            budgetPref: effectiveBudgetPref,
            dietary: effectiveDietary,
            wantToTry: options.wantToTry ?? m.wantToTry,
          }
        : m,
    );
    const fallbackDrafts = generateProactiveMeetups(
      scopedMembersForFallback,
      mappedMeetups,
      mappedParticipants,
      mappedHouses,
      {
        focusMemberId: focusMember.id,
        maxToGenerate: maxAllowed,
      },
    ).filter(
      (draft) => !declinedTags.has(draft.meetup.activityTag.toLowerCase()),
    );

    if (fallbackDrafts.length > 0) {
      proposals = fallbackDrafts.map((draft, idx) => {
        const draftTags = [draft.meetup.activityTag, draft.meetup.cohabsCategory];
        const specificPerk =
          findMatchingPerk(
            draftTags,
            focusHouse?.city ?? "Brussels",
            cityPartners,
            groupMaxBudgetEur,
          ) ?? (idx === 0 ? matchedPerk : null);
        const perkFitsActivity =
          specificPerk &&
          specificPerk.city.toLowerCase() ===
            (focusHouse?.city ?? "Brussels").toLowerCase();
        const estimatedCost =
          activeScope === "global_virtual"
            ? 0
            : Number.isFinite(groupMaxBudgetEur)
              ? Math.min(draft.meetup.estimatedCostEur ?? 0, groupMaxBudgetEur)
              : draft.meetup.estimatedCostEur ?? 0;
        const dietSuffix =
          draft.meetup.cohabsCategory === "Create" ||
          draft.meetup.activityTag.toLowerCase().includes("cook")
            ? effectiveDietary !== "none"
              ? ` (${effectiveDietary} friendly)`
              : ""
            : "";
        return {
          title: draft.meetup.title,
          suggested_venue_or_perk: perkFitsActivity
            ? specificPerk.name
            : draft.meetup.location,
          time_slot: draft.meetup.timeSlot,
          scheduled_label: draft.meetup.scheduledLabel,
          short_pitch: `${draft.meetup.description}${dietSuffix}${perkFitsActivity ? ` Cohabs Perk: ${specificPerk.offerHeadline}.` : ""}`,
          why_you_matched:
            draft.meetup.aiWhyMatched ||
            `Matched ${draft.participantIds.length} residents on shared ${draft.meetup.activityTag} and free ${getSlotMeta(draft.meetup.timeSlot).label}.`,
          activity_tag: draft.meetup.activityTag,
          cohabs_category: draft.meetup.cohabsCategory,
          partner_perk_id: perkFitsActivity ? specificPerk.id : null,
          estimated_cost_eur: estimatedCost,
          hybrid_score: clusterMeanHybrid,
          matched_member_ids:
            draft.participantIds.length >= 2
              ? draft.participantIds
              : clusterIds,
          video_link:
            activeScope === "global_virtual"
              ? generateVideoCallLink("virtual", draft.meetup.title)
              : null,
        };
      });
    } else {
      const topNames = topCluster
        .slice(0, 5)
        .map((c) => c.member.name.split(" ")[0])
        .join(", ");
      const adHocTag =
        focusMember.interests[0] ??
        (options.wantToTry ?? focusMember.wantToTry)[0] ??
        vibeWords[0] ??
        "Social";
      const fallbackTitle = `${slotMeta.shortLabel} ${adHocTag} Group Hangout`;
      const fallbackCost =
        activeScope === "global_virtual"
          ? 0
          : Number.isFinite(groupMaxBudgetEur)
            ? Math.min(
                inferMeetupCostEur({
                  activityTag: adHocTag,
                  partnerPerkId: matchedPerk?.id ?? null,
                  estimatedCostEur: undefined,
                  scope: activeScope,
                  title: fallbackTitle,
                }),
                groupMaxBudgetEur,
              )
            : inferMeetupCostEur({
                activityTag: adHocTag,
                partnerPerkId: matchedPerk?.id ?? null,
                estimatedCostEur: undefined,
                scope: activeScope,
                title: fallbackTitle,
              });

      proposals = [
        {
          title: fallbackTitle,
          suggested_venue_or_perk:
            activeScope === "global_virtual"
              ? "Global Cohabs Jitsi Lounge"
              : matchedPerk?.name ?? `${focusHouse?.name ?? "Cohabs"} Shared Lounge`,
          time_slot: dominantSlot,
          scheduled_label: slotMeta.defaultScheduleLabel,
          short_pitch: `Curated small-group ${adHocTag} meetup for neighbors (${topNames || "local residents"}) free on ${slotMeta.label}.${matchedPerk ? ` Cohabs Perk: ${matchedPerk.name} — ${matchedPerk.offerHeadline}.` : ""}`,
          why_you_matched: `Matched across shared interests (${focusTags.slice(0, 3).join(", ")}) and overlapping ${slotMeta.label} availability.`,
          activity_tag: adHocTag,
          cohabs_category: inferCategoryForTag(adHocTag),
          partner_perk_id: matchedPerk?.id ?? null,
          estimated_cost_eur: fallbackCost,
          hybrid_score: clusterMeanHybrid,
          matched_member_ids: clusterIds,
          video_link:
            activeScope === "global_virtual"
              ? generateVideoCallLink("virtual", fallbackTitle)
              : null,
        },
      ];
    }
  }

  // Persist proposals into Meetups + seed clean Starter Plan chat message
  const created: MeetupRecord[] = [];
  for (const proposal of proposals) {
    const matchedPartner = proposal.partner_perk_id
      ? cityPartners.find((p) => p.id === proposal.partner_perk_id) ??
        COHABS_PERKS_CATALOG.find((p) => p.id === proposal.partner_perk_id)
      : null;
    const perkStarterLine = matchedPartner
      ? ` Cohabs Perk with ${matchedPartner.name}: ${matchedPartner.offerHeadline}.`
      : "";
    const meetup = await createMeetup({
      title: proposal.title,
      activityTag: proposal.activity_tag,
      cohabsCategory: proposal.cohabs_category,
      description: proposal.short_pitch,
      timeSlot: proposal.time_slot,
      scheduledLabel: proposal.scheduled_label,
      location: proposal.suggested_venue_or_perk,
      houseId: focusMember.houseId,
      minParticipants: Math.min(3, Math.max(2, proposal.matched_member_ids.length)),
      maxParticipants: Math.max(6, Math.min(8, proposal.matched_member_ids.length)),
      origin: "auto_match",
      createdByMemberId: focusMember.id,
      participantIds: proposal.matched_member_ids,
      scope: activeScope,
      videoLink: proposal.video_link ?? undefined,
      partnerPerkId: proposal.partner_perk_id ?? undefined,
      estimatedCostEur: proposal.estimated_cost_eur,
      aiWhyMatched: proposal.why_you_matched,
      starterPlanNote: `Starter Plan (${proposal.scheduled_label} · ${proposal.suggested_venue_or_perk}): ${proposal.short_pitch}${perkStarterLine}`,
    });
    created.push(meetup);
  }

  await incrementMemberSuggestionCounters(
    focusMember.id,
    created.length,
    budgetStatus.canNotify ? created.length : 0,
  );

  return {
    created,
    proposals,
    engineMode,
    usedLiveEmbedding,
    usedModel,
    budgetStatus: checkMemberSuggestionBudget({
      ...focusMember,
      suggestionsSentThisWeek:
        (focusMember.suggestionsSentThisWeek ?? 0) + created.length,
      notificationsSentThisWeek:
        (focusMember.notificationsSentThisWeek ?? 0) +
        (budgetStatus.canNotify ? created.length : 0),
    }),
  };
}
