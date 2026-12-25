import { COHABS_PERKS_CATALOG } from "@/lib/cohabs-perks";
import { COMMUNITY_SEED_DATA } from "@/lib/community-seed";
import type { PartnerRecord } from "@/lib/community-types";
import { LOCAL_COMMUNITY_STORAGE_KEY, type LocalCommunityState } from "./types";

export function createDefaultPartners(): PartnerRecord[] {
  return COHABS_PERKS_CATALOG.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    city: p.city,
    offerHeadline: p.offerHeadline,
    description: p.description,
    offerTerms: p.offerTerms,
    promoCode: p.promoCode ?? null,
    websiteUrl: p.websiteUrl,
    isFeaturedSponsor: false,
  }));
}

export function createSeedState(): LocalCommunityState {
  return {
    house: { ...COMMUNITY_SEED_DATA.houses[0] },
    houses: COMMUNITY_SEED_DATA.houses.map((h) => ({ ...h })),
    members: COMMUNITY_SEED_DATA.members.map((m) => ({
      ...m,
      interests: [...m.interests],
      wantToTry: [...m.wantToTry],
      availability: [...m.availability],
    })),
    meetups: COMMUNITY_SEED_DATA.meetups.map((s) => ({ ...s })),
    participants: COMMUNITY_SEED_DATA.participants.map((p) => ({ ...p })),
    messages: COMMUNITY_SEED_DATA.messages.map((m) => ({ ...m })),
    partners: createDefaultPartners(),
    clubs: (COMMUNITY_SEED_DATA.clubs ?? []).filter(
      (c) =>
        c.city.toLowerCase() ===
        (COMMUNITY_SEED_DATA.houses[0]?.city ?? "Brussels").toLowerCase(),
    ),
    houseTickets: (COMMUNITY_SEED_DATA.houseTickets ?? []).filter(
      (t) => t.houseId === COMMUNITY_SEED_DATA.defaultHouseId,
    ),
  };
}

export function readLocalCommunityState(): LocalCommunityState | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_COMMUNITY_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<LocalCommunityState>;
    if (Array.isArray(parsed.members) && Array.isArray(parsed.meetups)) {
      const seed = createSeedState();
      return {
        house: parsed.house ?? seed.house,
        houses: Array.isArray(parsed.houses) ? parsed.houses : seed.houses,
        members: parsed.members,
        meetups: parsed.meetups,
        participants: Array.isArray(parsed.participants)
          ? parsed.participants
          : seed.participants,
        messages: Array.isArray(parsed.messages)
          ? parsed.messages
          : seed.messages,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function writeLocalCommunityState(state: LocalCommunityState): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(
      LOCAL_COMMUNITY_STORAGE_KEY,
      JSON.stringify(state),
    );
  } catch {
    // Ignore storage quota errors.
  }
}
