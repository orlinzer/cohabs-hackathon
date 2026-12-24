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
import { COMMUNITY_SEED_DATA } from "@/lib/community-seed";
import type {
  AuthUserSummary,
  AvailabilitySlot,
  BudgetPref,
  CohabsCategory,
  CommunityClubRecord,
  CommunityHouse,
  CommunityMember,
  CommunitySnapshot,
  DietaryTag,
  GeminiMatchEngineMode,
  GeminiMatchProposal,
  GroupSizePref,
  HouseTicketRecord,
  MeetupMessageRecord,
  MeetupOrigin,
  MeetupParticipantRecord,
  MeetupRecord,
  PartnerRecord,
  SocialScope,
  SuggestionBudgetStatus,
} from "@/lib/community-types";
import {
  checkMemberSuggestionBudget,
  computeBuddyMatches,
  computeCommunityHealth,
  scoreMemberToMeetup,
} from "@/lib/matcher";
import { rememberAccountOnDevice } from "@/lib/remembered-accounts";
import {
  applyOptimisticRespond,
  buildLocalFallbackMatches,
  buildLocalMeetup,
  normalizeProfileUpdates,
  type ProfileUpdates,
} from "./community/local-actions";
import {
  createSeedState,
  readLocalCommunityState,
  writeLocalCommunityState,
} from "./community/local-storage";
import {
  ACTIVE_HOUSE_STORAGE_KEY,
  type CommunityContextValue,
  type DemoNotificationItem,
} from "./community/types";

export type { DemoNotificationItem } from "./community/types";

const CommunityContext = createContext<CommunityContextValue | null>(null);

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
    async (updates: ProfileUpdates) => {
      mutationEpochRef.current += 1;
      const normalizedUpdates = normalizeProfileUpdates(updates);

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
      const optimistic = applyOptimisticRespond(
        meetups,
        participants,
        meetupId,
        activeMember.id,
        action,
      );
      if (!optimistic) {
        return;
      }
      const { nextMeetups, nextParticipants, nextStatus } = optimistic;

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
      estimatedCostEur?: number;
      aiWhyMatched?: string;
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
        const { localMeetup, participant } = buildLocalMeetup(
          input,
          house.city,
          activeMember.id,
        );
        const nextMeetups = [localMeetup, ...meetups];
        const nextParticipants: MeetupParticipantRecord[] = [
          ...participants,
          participant,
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
      groupSizePrefs?: GroupSizePref[];
      budgetPref?: BudgetPref;
      dietary?: DietaryTag;
      wantToTry?: string[];
    }) => {
      mutationEpochRef.current += 1;
      setIsMatching(true);
      try {
        const nextGroupSizes =
          options?.groupSizePrefs ??
          (activeMember.groupSizePrefs?.length
            ? activeMember.groupSizePrefs
            : [options?.groupSizePref ?? activeMember.groupSizePref]);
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
            groupSizePref:
              options?.groupSizePref ?? nextGroupSizes[0] ?? activeMember.groupSizePref,
            groupSizePrefs: nextGroupSizes,
            budgetPref: options?.budgetPref ?? activeMember.budgetPref ?? "any",
            dietary: options?.dietary ?? activeMember.dietary,
            wantToTry: options?.wantToTry ?? activeMember.wantToTry,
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
          if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("cohabs:meetups-generated", {
                detail: { count: payload.created.length },
              }),
            );
          }
          return payload.created.length;
        }
        return 0;
      } catch {
        const { createdMeetups, createdParts } = buildLocalFallbackMatches(
          members,
          meetups,
          participants,
          houses,
          activeMember.id,
        );
        if (createdMeetups.length > 0) {
          setMeetups((prev) => [...createdMeetups, ...prev]);
          setParticipants((prev) => [...prev, ...createdParts]);
          setLastEngineMode("deterministic_fallback");
          showToast(`Created ${createdMeetups.length} matched micro-groups!`);
        } else {
          showToast("All your overlapping slots already have Meetups!");
        }
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("cohabs:meetups-generated", {
              detail: { count: createdMeetups.length },
            }),
          );
        }
        setStorageMode("local");
        return createdMeetups.length;
      } finally {
        setIsMatching(false);
      }
    },
    [
      activeMember.budgetPref,
      activeMember.dietary,
      activeMember.groupSizePref,
      activeMember.groupSizePrefs,
      activeMember.id,
      activeMember.preferredTimeWindow,
      activeMember.socialScope,
      activeMember.socialScopes,
      activeMember.wantToTry,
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
