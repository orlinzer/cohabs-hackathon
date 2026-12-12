"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { COHABS_PERKS_CATALOG } from "@/lib/cohabs-perks";
import { COMMUNITY_SEED_DATA } from "@/lib/community-seed";
import type {
  AuthUserSummary,
  AvailabilitySlot,
  BuddyMatch,
  CohabsCategory,
  CommunityClubRecord,
  CommunityHealthReport,
  CommunityHouse,
  CommunityMember,
  CommunitySnapshot,
  DinnerKitMode,
  GeminiMatchEngineMode,
  GeminiMatchProposal,
  GroupSizePref,
  HouseTicketRecord,
  NotificationDelivery,
  PartnerRecord,
  SocialScope,
  MeetupMatchScore,
  MeetupMessageRecord,
  MeetupOrigin,
  MeetupParticipantRecord,
  MeetupRecord,
  SuggestionBudgetStatus,
} from "@/lib/community-types";
import {
  checkMemberSuggestionBudget,
  computeBuddyMatches,
  computeCommunityHealth,
  createDinnerKitFromPreset,
  generateProactiveMeetups,
  generateVideoCallLink,
  scoreMemberToMeetup,
} from "@/lib/matcher";
import type { DietaryTag } from "@/lib/pantry-types";
import { rememberAccountOnDevice } from "@/lib/remembered-accounts";

const ACTIVE_HOUSE_STORAGE_KEY = "cohabs_active_house_id";
const LOCAL_COMMUNITY_STORAGE_KEY = "cohabs_meetups_state_v1";

export interface DemoNotificationItem {
  id: string;
  title: string;
  body: string;
  channel: "browser_push" | "daily_digest" | "in_app";
  createdAt: string;
  delivered: boolean;
  suppressedReason: string | null;
}

interface LocalCommunityState {
  house: CommunityHouse;
  houses: CommunityHouse[];
  members: CommunityMember[];
  meetups: MeetupRecord[];
  participants: MeetupParticipantRecord[];
  messages: MeetupMessageRecord[];
  partners?: PartnerRecord[];
  clubs?: CommunityClubRecord[];
  houseTickets?: HouseTicketRecord[];
}

interface CommunityContextValue {
  house: CommunityHouse;
  houses: CommunityHouse[];
  members: CommunityMember[];
  meetups: MeetupRecord[];
  participants: MeetupParticipantRecord[];
  messages: MeetupMessageRecord[];
  partners: PartnerRecord[];
  clubs: CommunityClubRecord[];
  houseTickets: HouseTicketRecord[];
  demoNotifications: DemoNotificationItem[];
  lastProposals: GeminiMatchProposal[];
  lastEngineMode: GeminiMatchEngineMode | null;
  budgetStatus: SuggestionBudgetStatus;
  health: CommunityHealthReport;
  currentUser: AuthUserSummary;
  activeMember: CommunityMember;
  activeMemberId: string;
  matchedMeetups: MeetupMatchScore[];
  myMeetups: MeetupMatchScore[];
  buddyMatches: BuddyMatch[];
  isSyncing: boolean;
  isMatching: boolean;
  isResetting: boolean;
  demoMode: boolean;
  storageMode: "postgres" | "local";
  toast: string | null;
  isAccountSheetOpen: boolean;
  setAccountSheetOpen: (open: boolean) => void;
  isWeekendModalOpen: boolean;
  setWeekendModalOpen: (open: boolean) => void;
  isNotificationsOpen: boolean;
  setNotificationsOpen: (open: boolean) => void;
  sendTestNotification: () => Promise<void>;
  signOut: () => Promise<void>;
  switchHouse: (houseId: string) => Promise<void>;
  updateProfile: (updates: {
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
  }) => Promise<void>;
  respondMeetup: (
    meetupId: string,
    action: "join" | "pass" | "leave" | "lock_in" | "tentative",
  ) => Promise<void>;
  finalizePlan: (meetupId: string, finalizedPlan: string) => Promise<void>;
  updateDinnerKit: (
    meetupId: string,
    payload:
      | { action: "enable"; presetKey: string }
      | { action: "set_mode"; mode: DinnerKitMode }
      | { action: "claim_item"; itemId: string }
      | { action: "disable" },
  ) => Promise<void>;
  createMeetup: (input: {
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
    inviteMemberId?: string;
    scope?: SocialScope;
    videoLink?: string;
    partnerPerkId?: string;
    aiWhyMatched?: string;
    estimatedCost?: string;
  }) => Promise<MeetupRecord | null>;
  postMessage: (meetupId: string, body: string) => Promise<void>;
  runMatchmaker: (options?: {
    adHocVibe?: string;
    scope?: SocialScope;
    scopes?: SocialScope[];
    preferredTimeWindow?: string;
    groupSizePref?: GroupSizePref;
  }) => Promise<number>;
  joinHouse: (input: {
    inviteCode: string;
    name: string;
    room: string;
    interests?: string[];
    availability?: AvailabilitySlot[];
  }) => Promise<{ house: CommunityHouse; member: CommunityMember } | null>;
  resetDemoData: () => Promise<void>;
  showToast: (message: string) => void;
}

const CommunityContext = createContext<CommunityContextValue | null>(null);

function createDefaultPartners(): PartnerRecord[] {
  return [
    {
      id: "hellofresh-featured",
      name: "HelloFresh",
      category: "Food & Drinks",
      city: "Global",
      offerHeadline: "Cohabs House Dinner Kits — up to 35% off group boxes",
      description:
        "Official Cohabs coliving sponsor powering shared Ramen, Tacos, and Risotto house dinner kits.",
      offerTerms: [
        "Delivered straight to your Cohabs kitchen",
        "Supports Bring Items or Split Box €9.50/member",
      ],
      promoCode: "COHABS-FRESH35",
      websiteUrl: "https://www.hellofresh.com",
      isFeaturedSponsor: true,
    },
    ...COHABS_PERKS_CATALOG.map((p) => ({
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
    })),
  ];
}

function createSeedState(): LocalCommunityState {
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

function readLocalCommunityState(): LocalCommunityState | null {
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

function writeLocalCommunityState(state: LocalCommunityState): void {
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

export function CommunityProvider({
  initialUser,
  children,
}: {
  initialUser: AuthUserSummary;
  children: ReactNode;
}) {
  const router = useRouter();
  const initialSeed = useMemo(() => createSeedState(), []);
  const [snapshotUser, setSnapshotUser] = useState<AuthUserSummary | null>(
    null,
  );
  const currentUser = snapshotUser ?? initialUser;
  const [house, setHouse] = useState<CommunityHouse>(initialSeed.house);
  const [houses, setHouses] = useState<CommunityHouse[]>(initialSeed.houses);
  const [members, setMembers] = useState<CommunityMember[]>(initialSeed.members);
  const [meetups, setMeetups] = useState<MeetupRecord[]>(initialSeed.meetups);
  const [participants, setParticipants] = useState<MeetupParticipantRecord[]>(
    initialSeed.participants,
  );
  const [messages, setMessages] = useState<MeetupMessageRecord[]>(
    initialSeed.messages,
  );
  const [partners, setPartners] = useState<PartnerRecord[]>(
    initialSeed.partners ?? [],
  );
  const [clubs, setClubs] = useState<CommunityClubRecord[]>(
    initialSeed.clubs ?? [],
  );
  const [houseTickets, setHouseTickets] = useState<HouseTicketRecord[]>(
    initialSeed.houseTickets ?? [],
  );
  const [demoNotifications, setDemoNotifications] = useState<
    DemoNotificationItem[]
  >([]);
  const [lastProposals, setLastProposals] = useState<GeminiMatchProposal[]>([]);
  const [lastEngineMode, setLastEngineMode] =
    useState<GeminiMatchEngineMode | null>(null);
  const [lastBudgetOverride, setLastBudgetOverride] =
    useState<SuggestionBudgetStatus | null>(null);
  const [demoMode, setDemoMode] = useState<boolean>(false);
  const [activeHouseId, setActiveHouseId] = useState<string>(
    COMMUNITY_SEED_DATA.defaultHouseId,
  );
  const [activeMemberId, setActiveMemberId] = useState<string>(
    COMMUNITY_SEED_DATA.members[0]?.id ?? "cm_chloe",
  );
  const [isSyncing, setIsSyncing] = useState<boolean>(true);
  const [isMatching, setIsMatching] = useState<boolean>(false);
  const [isResetting, setIsResetting] = useState<boolean>(false);
  const [storageMode, setStorageMode] = useState<"postgres" | "local">(
    "postgres",
  );
  const [toast, setToast] = useState<string | null>(null);
  const [isAccountSheetOpen, setAccountSheetOpen] = useState<boolean>(false);
  const [isWeekendModalOpen, setWeekendModalOpen] = useState<boolean>(false);
  const [isNotificationsOpen, setNotificationsOpen] = useState<boolean>(false);
  const mutationEpochRef = useRef<number>(0);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const applySnapshot = useCallback((snapshot: CommunitySnapshot) => {
    setHouse(snapshot.house);
    setHouses(snapshot.houses);
    setMembers(snapshot.members);
    setMeetups(snapshot.meetups);
    setParticipants(snapshot.participants);
    setMessages(snapshot.messages);
    if (Array.isArray(snapshot.partners)) {
      setPartners(snapshot.partners);
    }
    if (Array.isArray(snapshot.clubs)) {
      setClubs(snapshot.clubs);
    }
    if (Array.isArray(snapshot.houseTickets)) {
      setHouseTickets(snapshot.houseTickets);
    }
    setDemoMode(snapshot.demoMode);
    if (snapshot.currentUser) {
      setSnapshotUser(snapshot.currentUser);
      rememberAccountOnDevice({
        email: snapshot.currentUser.email,
        name: snapshot.currentUser.name,
      });
    }
    setActiveHouseId(snapshot.house.id);
    if (snapshot.currentMemberId) {
      setActiveMemberId(snapshot.currentMemberId);
    }
    setStorageMode("postgres");
    writeLocalCommunityState({
      house: snapshot.house,
      houses: snapshot.houses,
      members: snapshot.members,
      meetups: snapshot.meetups,
      participants: snapshot.participants,
      messages: snapshot.messages,
      partners: snapshot.partners,
      clubs: snapshot.clubs,
      houseTickets: snapshot.houseTickets,
    });
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    rememberAccountOnDevice({
      email: initialUser.email,
      name: initialUser.name,
    });
  }, [initialUser.email, initialUser.name]);

  const fetchLatestSnapshot = useCallback(
    async (houseIdToLoad: string) => {
      const epochAtStart = mutationEpochRef.current;
      const response = await fetch(
        `/api/community?houseId=${encodeURIComponent(houseIdToLoad)}`,
        { cache: "no-store" },
      );
      if (response.status === 401) {
        router.replace("/login");
        return false;
      }
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const snapshot = (await response.json()) as CommunitySnapshot;
      if (mutationEpochRef.current !== epochAtStart) {
        // Skip overwriting optimistic/committed client mutations with stale poll results
        return true;
      }
      applySnapshot(snapshot);
      return true;
    },
    [applySnapshot, router],
  );

  useEffect(() => {
    let active = true;
    const savedHouseId =
      typeof window !== "undefined"
        ? window.localStorage.getItem(ACTIVE_HOUSE_STORAGE_KEY) ||
          COMMUNITY_SEED_DATA.defaultHouseId
        : COMMUNITY_SEED_DATA.defaultHouseId;

    async function load() {
      try {
        if (active) {
          await fetchLatestSnapshot(savedHouseId);
        }
      } catch {
        if (!active) {
          return;
        }
        const local = readLocalCommunityState();
        if (local) {
          setHouse(local.house);
          setHouses(local.houses);
          setMembers(local.members);
          setMeetups(local.meetups);
          setParticipants(local.participants);
          setMessages(local.messages);
        }
        setStorageMode("local");
      } finally {
        if (active) {
          setIsSyncing(false);
        }
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [fetchLatestSnapshot]);

  useEffect(() => {
    const syncIfVisible = () => {
      if (document.visibilityState === "visible") {
        void fetchLatestSnapshot(activeHouseId).catch(() => {
          // Ignore transient polling failures
        });
      }
    };

    const timer = window.setInterval(syncIfVisible, 12000);
    window.addEventListener("focus", syncIfVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", syncIfVisible);
    };
  }, [activeHouseId, fetchLatestSnapshot]);

  const activeMember = useMemo(() => {
    const houseMembersList = members.filter((m) => m.houseId === house.id);
    return (
      members.find((m) => m.id === activeMemberId && m.houseId === house.id) ??
      members.find((m) => m.userId === currentUser.id && m.houseId === house.id) ??
      houseMembersList[0] ??
      members[0] ??
      COMMUNITY_SEED_DATA.members[0]
    );
  }, [activeMemberId, currentUser.id, house.id, members]);

  const matchedMeetups = useMemo(() => {
    return meetups
      .filter((s) => s.status !== "cancelled")
      .filter(
        (s) =>
          s.city === house.city ||
          s.origin === "coffee_roulette" ||
          s.scope === "global_virtual",
      )
      .map((meetup) =>
        scoreMemberToMeetup(activeMember, meetup, participants, members, houses),
      )
      .sort((a, b) => {
        if (a.myStatus === "declined" && b.myStatus !== "declined") return 1;
        if (b.myStatus === "declined" && a.myStatus !== "declined") return -1;
        return b.score - a.score;
      });
  }, [activeMember, house.city, houses, members, participants, meetups]);

  const budgetStatus = useMemo(() => {
    return lastBudgetOverride ?? checkMemberSuggestionBudget(activeMember);
  }, [activeMember, lastBudgetOverride]);

  const myMeetups = useMemo(() => {
    return matchedMeetups.filter((entry) => entry.myStatus === "joined");
  }, [matchedMeetups]);

  const buddyMatches = useMemo(() => {
    return computeBuddyMatches(activeMember, members, houses);
  }, [activeMember, houses, members]);

  const health = useMemo(() => {
    return computeCommunityHealth(houses, members, meetups, participants);
  }, [houses, members, participants, meetups]);

  const signOut = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setAccountSheetOpen(false);
      router.push("/login");
      router.refresh();
    }
  }, [router]);

  const switchHouse = useCallback(
    async (nextHouseId: string) => {
      if (currentUser.role !== "admin") {
        showToast("Only Admins can change a resident's assigned house.");
        return;
      }
      setActiveHouseId(nextHouseId);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(ACTIVE_HOUSE_STORAGE_KEY, nextHouseId);
      }
      try {
        await fetchLatestSnapshot(nextHouseId);
      } catch {
        const fallback = houses.find((h) => h.id === nextHouseId);
        if (fallback) {
          setHouse(fallback);
        }
      }
      showToast("Switched Cohabs house");
    },
    [currentUser.role, fetchLatestSnapshot, houses, showToast],
  );

  const updateProfile = useCallback(
    async (updates: {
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
    }) => {
      mutationEpochRef.current += 1;
      const normalizedUpdates = { ...updates };
      if (updates.socialScopes && updates.socialScopes.length > 0) {
        normalizedUpdates.socialScope = updates.socialScopes.includes("city")
          ? "city"
          : updates.socialScopes.includes("global_virtual")
            ? "global_virtual"
            : "house_only";
        normalizedUpdates.openToCrossHouse = updates.socialScopes.some(
          (s) => s !== "house_only",
        );
      } else if (
        updates.socialScope !== undefined &&
        updates.openToCrossHouse === undefined
      ) {
        normalizedUpdates.openToCrossHouse = updates.socialScope !== "house_only";
        normalizedUpdates.socialScopes = [updates.socialScope];
      } else if (
        updates.openToCrossHouse !== undefined &&
        updates.socialScope === undefined
      ) {
        const fallbackScope: SocialScope = updates.openToCrossHouse
          ? "city"
          : "house_only";
        normalizedUpdates.socialScope = fallbackScope;
        normalizedUpdates.socialScopes = [fallbackScope];
      }

      setLastBudgetOverride(null);
      setMembers((prev) => {
        const next = prev.map((m) =>
          m.id === activeMember.id ? { ...m, ...normalizedUpdates } : m,
        );
        writeLocalCommunityState({
          house,
          houses,
          members: next,
          meetups,
          participants,
          messages,
          partners,
          clubs,
          houseTickets,
        });
        return next;
      });

      try {
        const res = await fetch(
          `/api/community/members/${encodeURIComponent(activeMember.id)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(normalizedUpdates),
          },
        );
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        if (res.ok) {
          const payload = (await res.json()) as { member?: CommunityMember };
          if (payload.member) {
            setMembers((prev) =>
              prev.map((m) =>
                m.id === payload.member!.id ? payload.member! : m,
              ),
            );
          }
          setStorageMode("postgres");
        } else {
          showToast("Could not save preferences. Please retry.");
        }
      } catch {
        setStorageMode("local");
      }
    },
    [
      activeMember.id,
      clubs,
      house,
      houses,
      houseTickets,
      messages,
      participants,
      partners,
      router,
      showToast,
      meetups,
    ],
  );

  const respondMeetup = useCallback(
    async (
      meetupId: string,
      action: "join" | "pass" | "leave" | "lock_in" | "tentative",
    ) => {
      mutationEpochRef.current += 1;
      const targetMeetup = meetups.find((s) => s.id === meetupId);
      if (!targetMeetup) {
        return;
      }

      // Optimistic participant update
      let nextParticipants = [...participants];
      if (action === "leave") {
        nextParticipants = nextParticipants.filter(
          (p) => !(p.meetupId === meetupId && p.memberId === activeMember.id),
        );
      } else {
        const nextStatus = action === "pass" ? "declined" : "joined";
        const nextCommitment =
          action === "lock_in"
            ? "locked_in"
            : action === "tentative"
              ? "tentative"
              : undefined;
        const idx = nextParticipants.findIndex(
          (p) => p.meetupId === meetupId && p.memberId === activeMember.id,
        );
        if (idx >= 0) {
          nextParticipants[idx] = {
            ...nextParticipants[idx],
            status: nextStatus,
            ...(nextCommitment ? { commitmentStatus: nextCommitment } : {}),
          };
        } else {
          nextParticipants.push({
            id: `opt-${meetupId}-${activeMember.id}`,
            meetupId,
            memberId: activeMember.id,
            status: nextStatus,
            commitmentStatus: nextCommitment ?? "tentative",
            joinedAt: new Date().toISOString(),
          });
        }
      }

      const joinedCount = nextParticipants.filter(
        (p) => p.meetupId === meetupId && p.status === "joined",
      ).length;
      const nextStatus =
        joinedCount >= targetMeetup.minParticipants ? "confirmed" : "suggested";
      const nextMeetups = meetups.map((s) =>
        s.id === meetupId ? { ...s, status: nextStatus } : s,
      ) as MeetupRecord[];

      setParticipants(nextParticipants);
      setMeetups(nextMeetups);
      writeLocalCommunityState({
        house,
        houses,
        members,
        meetups: nextMeetups,
        participants: nextParticipants,
        messages,
      });

      if (action === "join") {
        showToast(
          nextStatus === "confirmed"
            ? "Meetup confirmed! Lock your time & place in Chat."
            : "You're in! Open Chat to coordinate.",
        );
      } else if (action === "lock_in") {
        showToast("Attendance locked in!");
      } else if (action === "tentative") {
        showToast("Marked attendance as tentative");
      } else if (action === "pass") {
        showToast("Passed — won't suggest this meetup again");
      } else {
        showToast("Left meetup");
      }

      try {
        const res = await fetch(
          `/api/community/meetups/${encodeURIComponent(meetupId)}/respond?houseId=${encodeURIComponent(house.id)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action }),
          },
        );
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        if (res.ok) {
          const payload = (await res.json()) as {
            snapshot?: CommunitySnapshot;
          };
          if (payload.snapshot) {
            applySnapshot(payload.snapshot);
          }
        }
      } catch {
        setStorageMode("local");
      }
    },
    [
      activeMember.id,
      applySnapshot,
      house,
      houses,
      members,
      messages,
      participants,
      router,
      showToast,
      meetups,
    ],
  );

  const finalizePlan = useCallback(
    async (meetupId: string, finalizedPlan: string) => {
      const trimmed = finalizedPlan.trim();
      if (!trimmed) {
        return;
      }
      setMeetups((prev) =>
        prev.map((s) =>
          s.id === meetupId
            ? { ...s, finalizedPlan: trimmed, status: "confirmed" }
            : s,
        ),
      );
      showToast("Final plan locked in chat!");

      try {
        const res = await fetch(
          `/api/community/meetups/${encodeURIComponent(meetupId)}/finalize`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ finalizedPlan: trimmed }),
          },
        );
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        if (res.ok) {
          await fetchLatestSnapshot(house.id);
        }
      } catch {
        setStorageMode("local");
      }
    },
    [fetchLatestSnapshot, house.id, router, showToast],
  );

  const updateDinnerKit = useCallback(
    async (
      meetupId: string,
      payload:
        | { action: "enable"; presetKey: string }
        | { action: "set_mode"; mode: DinnerKitMode }
        | { action: "claim_item"; itemId: string }
        | { action: "disable" },
    ) => {
      const firstName =
        activeMember.name.trim().split(/\s+/)[0] || activeMember.name;
      setMeetups((prev) =>
        prev.map((s) => {
          if (s.id !== meetupId) return s;
          if (payload.action === "enable") {
            return {
              ...s,
              dinnerKit: createDinnerKitFromPreset(
                payload.presetKey,
                activeMember.id,
                activeMember.name,
              ),
            };
          }
          if (payload.action === "disable") {
            return { ...s, dinnerKit: null };
          }
          if (!s.dinnerKit) return s;
          if (payload.action === "set_mode") {
            return {
              ...s,
              dinnerKit: { ...s.dinnerKit, mode: payload.mode },
            };
          }
          if (payload.action === "claim_item") {
            return {
              ...s,
              dinnerKit: {
                ...s.dinnerKit,
                items: s.dinnerKit.items.map((item) => {
                  if (item.id !== payload.itemId) return item;
                  const mine = item.claimedByMemberId === activeMember.id;
                  return {
                    ...item,
                    claimedByMemberId: mine ? null : activeMember.id,
                    claimedByName: mine ? null : firstName,
                  };
                }),
              },
            };
          }
          return s;
        }),
      );

      if (payload.action === "enable") {
        showToast("Added Cohabs Dinner Kit!");
      } else if (payload.action === "claim_item") {
        showToast("Updated ingredient claim");
      } else if (payload.action === "set_mode") {
        showToast(
          payload.mode === "cohabs_box"
            ? "Switched to Shared Cohabs Box"
            : "Switched to Split Ingredients",
        );
      }

      try {
        const res = await fetch(
          `/api/community/meetups/${encodeURIComponent(meetupId)}/dinner-kit`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          },
        );
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        if (res.ok) {
          await fetchLatestSnapshot(house.id);
        }
      } catch {
        setStorageMode("local");
      }
    },
    [
      activeMember.id,
      activeMember.name,
      fetchLatestSnapshot,
      house.id,
      router,
      showToast,
    ],
  );

  const createMeetupAction = useCallback(
    async (input: {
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
      inviteMemberId?: string;
      scope?: SocialScope;
      videoLink?: string;
      partnerPerkId?: string;
      aiWhyMatched?: string;
      estimatedCost?: string;
    }) => {
      try {
        const res = await fetch("/api/community/meetups", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...input,
            origin: input.origin ?? "member_meetup",
          }),
        });
        if (res.status === 401) {
          router.replace("/login");
          return null;
        }
        if (!res.ok) {
          showToast("Could not create Meetup");
          return null;
        }
        const payload = (await res.json()) as { meetup: MeetupRecord };
        await fetchLatestSnapshot(house.id);
        showToast(`Meetuped "${payload.meetup.title}"!`);
        return payload.meetup;
      } catch {
        const localId = `spk_local_${Date.now()}`;
        const scope = input.scope ?? "city";
        const localMeetup: MeetupRecord = {
          id: localId,
          city: scope === "global_virtual" ? "Global" : house.city,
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
          createdByMemberId: activeMember.id,
          finalizedPlan: "",
          dinnerKit: null,
          scope,
          videoLink:
            input.videoLink ??
            (scope === "global_virtual"
              ? generateVideoCallLink(localId, input.title)
              : null),
          partnerPerkId: input.partnerPerkId ?? null,
          aiWhyMatched: input.aiWhyMatched ?? "",
          estimatedCost: input.estimatedCost ?? "Free",
          createdAt: new Date().toISOString(),
        };
        const nextMeetups = [localMeetup, ...meetups];
        const nextParticipants: MeetupParticipantRecord[] = [
          ...participants,
          {
            id: `sp_${Date.now()}`,
            meetupId: localMeetup.id,
            memberId: activeMember.id,
            status: "joined",
            commitmentStatus: "locked_in",
            joinedAt: new Date().toISOString(),
          },
        ];
        setMeetups(nextMeetups);
        setParticipants(nextParticipants);
        setStorageMode("local");
        showToast(`Meetuped "${localMeetup.title}"!`);
        return localMeetup;
      }
    },
    [
      activeMember.id,
      fetchLatestSnapshot,
      house.city,
      house.id,
      participants,
      router,
      showToast,
      meetups,
    ],
  );

  const postMessage = useCallback(
    async (meetupId: string, body: string) => {
      mutationEpochRef.current += 1;
      const trimmed = body.trim();
      if (!trimmed) {
        return;
      }
      const optimistic: MeetupMessageRecord = {
        id: `msg_${Date.now()}`,
        meetupId,
        memberId: activeMember.id,
        memberName: activeMember.name,
        body: trimmed,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, optimistic]);

      try {
        const res = await fetch(
          `/api/community/meetups/${encodeURIComponent(meetupId)}/messages`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ body: trimmed }),
          },
        );
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        if (res.ok) {
          await fetchLatestSnapshot(house.id);
        }
      } catch {
        setStorageMode("local");
      }
    },
    [activeMember.id, activeMember.name, fetchLatestSnapshot, house.id, router],
  );

  const sendTestNotification = useCallback(async () => {
    const budget = checkMemberSuggestionBudget(activeMember);
    const delivery = activeMember.notificationDelivery ?? "batched_digest";
    const topMatch = matchedMeetups.find((m) => m.myStatus !== "declined");
    const headline = topMatch
      ? `Alfred Match (${topMatch.score}%): ${topMatch.meetup.title}`
      : `Alfred Weekly Check-In · ${house.name}`;
    const bodyText = topMatch
      ? `${topMatch.meetup.scheduledLabel} · ${topMatch.meetup.location}`
      : `Open Matches to browse housemates free with your schedule.`;

    if (!budget.canNotify) {
      const item: DemoNotificationItem = {
        id: `ntf_${Date.now()}`,
        title: headline,
        body: bodyText,
        channel: delivery === "batched_digest" ? "daily_digest" : "browser_push",
        createdAt: new Date().toISOString(),
        delivered: false,
        suppressedReason:
          budget.suppressReason ?? "Suppressed by Quiet Hours or weekly limit",
      };
      setDemoNotifications((prev) => [item, ...prev].slice(0, 10));
      showToast(
        `Notification blocked: ${budget.suppressReason ?? "Quiet Hours / Weekly Cap"}`,
      );
      return;
    }

    if (delivery !== "in_app_only" && typeof Notification !== "undefined") {
      if (Notification.permission === "default") {
        try {
          await Notification.requestPermission();
        } catch {
          // Ignore browser permission rejection in automated contexts
        }
      }
      if (Notification.permission === "granted") {
        try {
          new Notification(headline, { body: bodyText });
        } catch {
          // Ignore constructor errors on restricted platforms
        }
      }
    }

    const item: DemoNotificationItem = {
      id: `ntf_${Date.now()}`,
      title:
        delivery === "batched_digest"
          ? `Alfred Daily/Weekly Summary · ${house.name}`
          : headline,
      body: bodyText,
      channel:
        delivery === "batched_digest"
          ? "daily_digest"
          : delivery === "in_app_only"
            ? "in_app"
            : "browser_push",
      createdAt: new Date().toISOString(),
      delivered: true,
      suppressedReason: null,
    };
    setDemoNotifications((prev) => [item, ...prev].slice(0, 10));

    if (delivery !== "in_app_only") {
      await updateProfile({
        notificationsSentThisWeek:
          (activeMember.notificationsSentThisWeek ?? 0) + 1,
      });
    }
    showToast(`Delivered demo ${delivery === "batched_digest" ? "summary" : "push"} alert!`);
  }, [activeMember, house.name, matchedMeetups, showToast, updateProfile]);

  const runMatchmaker = useCallback(
    async (options?: {
      adHocVibe?: string;
      scope?: SocialScope;
      scopes?: SocialScope[];
      preferredTimeWindow?: string;
      groupSizePref?: GroupSizePref;
    }) => {
      mutationEpochRef.current += 1;
      setIsMatching(true);
      try {
        const res = await fetch("/api/community/match", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            houseId: house.id,
            targetMemberId: activeMember.id,
            adHocVibe: options?.adHocVibe,
            scope: options?.scope ?? activeMember.socialScope,
            scopes: options?.scopes ?? activeMember.socialScopes,
            preferredTimeWindow:
              options?.preferredTimeWindow ?? activeMember.preferredTimeWindow,
            groupSizePref: options?.groupSizePref ?? activeMember.groupSizePref,
          }),
        });
        if (res.status === 401) {
          router.replace("/login");
          return 0;
        }
        if (res.ok) {
          const payload = (await res.json()) as {
            created: MeetupRecord[];
            proposals?: GeminiMatchProposal[];
            engineMode?: GeminiMatchEngineMode;
            budgetStatus?: SuggestionBudgetStatus;
            suppressedReason?: string | null;
            snapshot: CommunitySnapshot;
          };
          applySnapshot(payload.snapshot);
          if (payload.proposals) {
            setLastProposals(payload.proposals);
          }
          if (payload.engineMode) {
            setLastEngineMode(payload.engineMode);
          }
          if (payload.budgetStatus) {
            setLastBudgetOverride(payload.budgetStatus);
          }

          if (payload.engineMode === "suppressed") {
            showToast(
              payload.suppressedReason ??
                "Meetup suggestions are currently paused in Account Settings.",
            );
          } else {
            showToast(
              payload.created.length > 0
                ? `Alfred created ${payload.created.length} new meetup${payload.created.length > 1 ? "s" : ""}!`
                : "Your active meetup list is already up to date!",
            );
          }
          return payload.created.length;
        }
        return 0;
      } catch {
        const drafts = generateProactiveMeetups(
          members,
          meetups,
          participants,
          houses,
          { focusMemberId: activeMember.id, maxToGenerate: 2 },
        );
        if (drafts.length > 0) {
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
              commitmentStatus:
                idx === 0 ? ("locked_in" as const) : ("tentative" as const),
              joinedAt: new Date().toISOString(),
            })),
          );
          setMeetups((prev) => [...createdMeetups, ...prev]);
          setParticipants((prev) => [...prev, ...createdParts]);
          setLastEngineMode("deterministic_fallback");
          showToast(`Created ${drafts.length} matched micro-groups!`);
        } else {
          showToast("All your overlapping slots already have Meetups!");
        }
        setStorageMode("local");
        return drafts.length;
      } finally {
        setIsMatching(false);
      }
    },
    [
      activeMember.groupSizePref,
      activeMember.id,
      activeMember.preferredTimeWindow,
      activeMember.socialScope,
      activeMember.socialScopes,
      applySnapshot,
      house.id,
      houses,
      members,
      participants,
      router,
      showToast,
      meetups,
    ],
  );

  const joinHouse = useCallback(
    async (input: {
      inviteCode: string;
      name: string;
      room: string;
      interests?: string[];
      availability?: AvailabilitySlot[];
    }) => {
      try {
        const res = await fetch("/api/community/join", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (res.status === 401) {
          router.replace("/login");
          return null;
        }
        if (!res.ok) {
          return null;
        }
        const payload = (await res.json()) as {
          house: CommunityHouse;
          member: CommunityMember;
        };
        if (typeof window !== "undefined") {
          window.localStorage.setItem(
            ACTIVE_HOUSE_STORAGE_KEY,
            payload.house.id,
          );
        }
        await fetchLatestSnapshot(payload.house.id);
        showToast(`Joined ${payload.house.name}!`);
        return payload;
      } catch {
        return null;
      }
    },
    [fetchLatestSnapshot, router, showToast],
  );

  const resetDemoData = useCallback(async () => {
    setIsResetting(true);
    try {
      const res = await fetch("/api/community/reset", { method: "POST" });
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      if (res.status === 403) {
        showToast("Only admins can reset community seed data");
        return;
      }
      await fetchLatestSnapshot(COMMUNITY_SEED_DATA.defaultHouseId);
      showToast("Reset community seed data");
    } catch {
      const seed = createSeedState();
      setHouse(seed.house);
      setHouses(seed.houses);
      setMembers(seed.members);
      setMeetups(seed.meetups);
      setParticipants(seed.participants);
      setMessages(seed.messages);
      setStorageMode("local");
      showToast("Reset local community seed data");
    } finally {
      setIsResetting(false);
    }
  }, [fetchLatestSnapshot, router, showToast]);

  const value = useMemo<CommunityContextValue>(
    () => ({
      house,
      houses,
      members,
      meetups,
      participants,
      messages,
      partners,
      clubs,
      houseTickets,
      demoNotifications,
      lastProposals,
      lastEngineMode,
      budgetStatus,
      health,
      currentUser,
      activeMember,
      activeMemberId: activeMember.id,
      matchedMeetups,
      myMeetups,
      buddyMatches,
      isSyncing,
      isMatching,
      isResetting,
      demoMode,
      storageMode,
      toast,
      isAccountSheetOpen,
      setAccountSheetOpen,
      isWeekendModalOpen,
      setWeekendModalOpen,
      isNotificationsOpen,
      setNotificationsOpen,
      sendTestNotification,
      signOut,
      switchHouse,
      updateProfile,
      respondMeetup,
      finalizePlan,
      updateDinnerKit,
      createMeetup: createMeetupAction,
      postMessage,
      runMatchmaker,
      joinHouse,
      resetDemoData,
      showToast,
    }),
    [
      house,
      houses,
      members,
      meetups,
      participants,
      messages,
      partners,
      clubs,
      houseTickets,
      demoNotifications,
      lastProposals,
      lastEngineMode,
      budgetStatus,
      health,
      currentUser,
      activeMember,
      matchedMeetups,
      myMeetups,
      buddyMatches,
      isSyncing,
      isMatching,
      isResetting,
      demoMode,
      storageMode,
      toast,
      isAccountSheetOpen,
      isWeekendModalOpen,
      isNotificationsOpen,
      sendTestNotification,
      signOut,
      switchHouse,
      updateProfile,
      respondMeetup,
      finalizePlan,
      updateDinnerKit,
      createMeetupAction,
      postMessage,
      runMatchmaker,
      joinHouse,
      resetDemoData,
      showToast,
    ],
  );

  return (
    <CommunityContext.Provider value={value}>
      {children}
    </CommunityContext.Provider>
  );
}

export function useCommunity(): CommunityContextValue {
  const ctx = useContext(CommunityContext);
  if (!ctx) {
    throw new Error("useCommunity must be used within CommunityProvider");
  }
  return ctx;
}
