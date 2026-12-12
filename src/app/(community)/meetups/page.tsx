"use client";

import {
  CalendarPlus,
  Check,
  Clock,
  ExternalLink,
  Gift,
  Lock,
  MapPin,
  MessageCircle,
  Package,
  Plus,
  Search,
  Send,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
  Video,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import {
  CohabsArtwork,
  CohabsSmileyAvatar,
  inferArtworkVariant,
} from "@/components/cohabs-ui";
import { useCommunity } from "@/components/community-provider";
import { Badge } from "@/components/ui/badge";
import { getShortHouseName } from "@/lib/cohabs-app-data";
import type { CommunityMember } from "@/lib/community-types";
import {
  buildMeetupIcs,
  buildMeetupWhatsAppText,
  computeDinnerKitLogistics,
  DINNER_KIT_PRESETS,
  isFoodOrDinnerMeetup,
} from "@/lib/matcher";

const QUICK_ICEBREAKERS = [
  "I'm locked in — see you there!",
  "Meet at the front door 5 min before?",
  "Can we lock 19:30 in the kitchen?",
];

type ChatFilter = "All" | "Meetups" | "Tickets" | "Members" | "Clubs" | "Events";
const CHAT_FILTERS: ChatFilter[] = [
  "All",
  "Meetups",
  "Tickets",
  "Members",
  "Clubs",
  "Events",
];

export default function MyMeetupsPage() {
  const {
    house,
    houses,
    members,
    messages,
    activeMember,
    myMeetups,
    postMessage,
    respondMeetup,
    finalizePlan,
    updateDinnerKit,
    showToast,
  } = useCommunity();

  const [activeFilter, setActiveFilter] = useState<ChatFilter>("All");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [planDrafts, setPlanDrafts] = useState<Record<string, string>>({});
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [presetByMeetup, setPresetByMeetup] = useState<Record<string, string>>(
    {},
  );

  const memberMap = useMemo(
    () => new Map(members.map((m) => [m.id, m])),
    [members],
  );
  const houseMap = useMemo(
    () => new Map(houses.map((h) => [h.id, h])),
    [houses],
  );
  const houseShort = getShortHouseName(house.name);

  function handleDownloadIcs(meetupId: string) {
    const entry = myMeetups.find((s) => s.meetup.id === meetupId);
    if (!entry) {
      return;
    }
    const hostName = houseMap.get(entry.meetup.houseId)?.name ?? "Cohabs House";
    const ics = buildMeetupIcs(entry.meetup, hostName);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${entry.meetup.id}.ics`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast("Downloaded calendar invite (.ics)");
  }

  function handleWhatsAppShare(meetupId: string) {
    const entry = myMeetups.find((s) => s.meetup.id === meetupId);
    if (!entry) {
      return;
    }
    const hostName = houseMap.get(entry.meetup.houseId)?.name ?? "Cohabs House";
    const names = entry.joinedMemberIds
      .map((id) => memberMap.get(id)?.name.split(" ")[0])
      .filter((n): n is string => Boolean(n));
    const text = buildMeetupWhatsAppText(entry.meetup, hostName, names);
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  function handleWhatsAppDinnerKit(text: string) {
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  async function handleSendMessage(meetupId: string, event: FormEvent) {
    event.preventDefault();
    const text = (drafts[meetupId] ?? "").trim();
    if (!text) {
      return;
    }
    setDrafts((prev) => ({ ...prev, [meetupId]: "" }));
    await postMessage(meetupId, text);
  }

  async function handleFinalizePlanSubmit(meetupId: string, event: FormEvent) {
    event.preventDefault();
    const text = (planDrafts[meetupId] ?? "").trim();
    if (text.length < 3) {
      return;
    }
    setEditingPlanId(null);
    await finalizePlan(meetupId, text);
  }

  const staticThreads = useMemo(
    () => [
      {
        id: "thread-hackathon",
        category: "Events" as const,
        title: "Cohabs Hackathon",
        preview: "Hey everyone! Just a quick reminder for this Friday...",
        dateLabel: "Tue",
        artwork: "hackathon" as const,
      },
      {
        id: "thread-lang",
        category: "Clubs" as const,
        title: "Language Exchange Club 🌍",
        preview: "🌍 New week, new languages: the Language Exch...",
        dateLabel: "25 Nov",
        artwork: "language" as const,
      },
      {
        id: "thread-run",
        category: "Clubs" as const,
        title: "Cohabs Run Club",
        preview: "hey guys for the ones that still didn't join here is ou...",
        dateLabel: "2 Nov",
        artwork: "run-club" as const,
      },
      {
        id: "thread-house",
        category: "Members" as const,
        title: houseShort,
        preview: `${activeMember.name.split(" ")[0]} and housemates are active this week...`,
        dateLabel: "21 Oct",
        artwork: "living-room" as const,
      },
      {
        id: "thread-ticket",
        category: "Tickets" as const,
        title: `Ticket #24298 · ${houseShort}`,
        preview: "Théophile: Glass collection team scheduled for Monday.",
        dateLabel: "28 Nov",
        artwork: "generic" as const,
      },
    ],
    [activeMember.name, houseShort],
  );

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredMyMeetups = useMemo(() => {
    if (
      activeFilter !== "All" &&
      activeFilter !== "Meetups" &&
      activeFilter !== "Events"
    ) {
      return [];
    }
    if (!normalizedSearch) {
      return myMeetups;
    }
    return myMeetups.filter((entry) =>
      `${entry.meetup.title} ${entry.meetup.activityTag} ${entry.meetup.location}`
        .toLowerCase()
        .includes(normalizedSearch),
    );
  }, [activeFilter, myMeetups, normalizedSearch]);

  const filteredThreads = useMemo(() => {
    if (activeFilter === "Meetups") {
      return [];
    }
    return staticThreads.filter((thread) => {
      if (activeFilter !== "All" && thread.category !== activeFilter) {
        return false;
      }
      if (
        normalizedSearch &&
        !`${thread.title} ${thread.preview}`
          .toLowerCase()
          .includes(normalizedSearch)
      ) {
        return false;
      }
      return true;
    });
  }, [activeFilter, normalizedSearch, staticThreads]);

  return (
    <div className="flex flex-col gap-4 pb-4">
      {/* Native Cohabs Chat Header */}
      <header className="flex items-center justify-between pt-1">
        <span className="w-16" aria-hidden="true" />
        <h1 className="font-serif text-[26px] font-normal tracking-tight text-[#141413]">
          Chat
        </h1>
        <div className="flex w-16 items-center justify-end gap-3 text-[#141413]">
          <button
            type="button"
            aria-label="Search chats"
            onClick={() => setSearchOpen((prev) => !prev)}
            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-black/5"
          >
            <Search className="h-5 w-5" aria-hidden="true" />
          </button>
          <Link
            href="/explore"
            aria-label="New Meetup or message"
            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-black/5"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
          </Link>
        </div>
      </header>

      {searchOpen ? (
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search Meetup plans, clubs, or house threads..."
          className="h-10 w-full rounded-full border border-[#DDD5C9] bg-white px-4 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
        />
      ) : null}

      {/* Filter Pills Row (Screenshot 7) */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {CHAT_FILTERS.map((filter) => {
          const active = activeFilter === filter;
          return (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveFilter(filter)}
              className={`px-4 py-1.5 text-sm ${
                active ? "cohabs-filter-pill-active" : "cohabs-filter-pill"
              }`}
            >
              {filter}
            </button>
          );
        })}
      </div>

      {/* Empty Meetups Prompt (only when user has 0 joined meetups on Meetups/All) */}
      {myMeetups.length === 0 &&
      (activeFilter === "All" || activeFilter === "Meetups") ? (
        <div className="rounded-sm border border-[#EDE6DA] bg-white p-5 text-center">
          <p className="font-serif text-lg text-[#141413]">
            No active meetups yet
          </p>
          <p className="mt-1 text-xs text-[#6B655D]">
            Tap <strong>I&apos;m In</strong> on a Community Meetup to unlock
            attendance confirmation and group chat.
          </p>
          <Link
            href="/matches"
            className="cohabs-cta-pill mt-4 h-10 px-5 text-sm"
          >
            Explore Meetups
          </Link>
        </div>
      ) : null}

      {/* Joined Meetup Interactive Rooms */}
      {filteredMyMeetups.map((entry) => {
        const { meetup } = entry;
        const hostHouse = houseMap.get(meetup.houseId);
        const meetupMsgs = messages.filter((m) => m.meetupId === meetup.id);
        const joinedMembers = entry.joinedMemberIds
          .map((id) => memberMap.get(id))
          .filter((m): m is CommunityMember => m !== undefined);

        const isLockedIn = entry.myCommitmentStatus === "locked_in";
        const lockPct =
          entry.joinedCount > 0
            ? Math.round((entry.lockedInCount / entry.joinedCount) * 100)
            : 0;
        const kitLogistics =
          meetup.dinnerKit && meetup.dinnerKit.enabled
            ? computeDinnerKitLogistics(
                meetup.dinnerKit,
                joinedMembers,
                meetup.title,
              )
            : null;

        return (
          <article
            key={meetup.id}
            className="flex flex-col gap-3 rounded-sm border border-[#E5DDD0] bg-white p-4"
          >
            <div className="flex items-start gap-3">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border border-[#E5DDD0]">
                <CohabsArtwork
                  variant={inferArtworkVariant(
                    `${meetup.title} ${meetup.activityTag}`,
                  )}
                  className="h-full w-full"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                      meetup.status === "confirmed"
                        ? "bg-[#C2E5CE] text-[#141413]"
                        : "bg-[#F7C8BA] text-[#141413]"
                    }`}
                  >
                    {meetup.status === "confirmed"
                      ? "Confirmed Meetup"
                      : `Pending Quorum (${entry.joinedCount}/${meetup.minParticipants})`}
                  </span>
                  {meetup.scope === "global_virtual" ? (
                    <Badge tone="purple">
                      <Video className="h-2.5 w-2.5" aria-hidden="true" />
                      Global Virtual
                    </Badge>
                  ) : null}
                  {meetup.partnerPerkId ? (
                    <Badge tone="success">
                      <Gift className="h-2.5 w-2.5" aria-hidden="true" />
                      Partner Perk
                    </Badge>
                  ) : null}
                </div>
                <h2 className="mt-1 font-serif text-lg leading-snug text-[#141413]">
                  {meetup.title}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#6B655D]">
                  <span className="inline-flex items-center gap-1 font-medium text-[#141413]">
                    <Clock className="h-3 w-3 text-[#E46747]" aria-hidden="true" />
                    {meetup.scheduledLabel}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-[#3D5A45]" aria-hidden="true" />
                    {meetup.location}
                    {hostHouse ? ` (${getShortHouseName(hostHouse.name)})` : ""}
                  </span>
                  {meetup.videoLink ? (
                    <a
                      href={meetup.videoLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#2E4A3E] underline"
                    >
                      <Video className="h-3 w-3" aria-hidden="true" />
                      Join Video Call
                      <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                    </a>
                  ) : null}
                </div>
                {meetup.aiWhyMatched ? (
                  <p className="mt-1.5 inline-flex items-start gap-1 rounded-sm bg-[#FAF8F5] px-2 py-1 text-[11px] text-[#354039]">
                    <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-[#3D5A45]" aria-hidden="true" />
                    <span>{meetup.aiWhyMatched}</span>
                  </p>
                ) : null}
              </div>

              <button
                type="button"
                onClick={() => void respondMeetup(meetup.id, "leave")}
                className="cohabs-outline-pill shrink-0 px-3 py-1 text-xs"
              >
                Leave
              </button>
            </div>

            {/* Anti-No-Show Attendance Lock-In */}
            <div className="rounded-sm bg-[#DCEEE1] p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
                    <ShieldCheck
                      className="h-4 w-4 text-[#2E4A3E]"
                      aria-hidden="true"
                    />
                    Show-Up Confidence: {entry.lockedInCount}/{entry.joinedCount}{" "}
                    locked in ({lockPct}%)
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#354039]">
                    {isLockedIn
                      ? "You confirmed you are showing up."
                      : "Confirm so your housemates know you won't flake."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void respondMeetup(
                      meetup.id,
                      isLockedIn ? "tentative" : "lock_in",
                    )
                  }
                  className={`shrink-0 px-3.5 py-2 text-xs ${
                    isLockedIn
                      ? "rounded-full bg-[#3D5A45] font-serif font-semibold text-white"
                      : "cohabs-cta-pill"
                  }`}
                >
                  <Lock className="inline h-3 w-3 mr-1" aria-hidden="true" />
                  {isLockedIn ? "Locked In ✓" : "Confirm Showing Up"}
                </button>
              </div>
            </div>

            {/* Chat-Driven Finalized Plan Box */}
            <div className="rounded-sm border border-[#E5DDD0] bg-[#F8F1E7]/70 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B655D]">
                  Group Finalized Plan
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setPlanDrafts((prev) => ({
                      ...prev,
                      [meetup.id]:
                        prev[meetup.id] ??
                        (meetup.finalizedPlan ||
                          `Meet at ${meetup.location} (${meetup.scheduledLabel})`),
                    }));
                    setEditingPlanId((curr) =>
                      curr === meetup.id ? null : meetup.id,
                    );
                  }}
                  className="font-serif text-xs font-semibold text-[#141413] underline"
                >
                  {editingPlanId === meetup.id
                    ? "Cancel"
                    : meetup.finalizedPlan
                      ? "Update Plan"
                      : "Lock Final Plan"}
                </button>
              </div>

              {editingPlanId === meetup.id ? (
                <form
                  onSubmit={(e) => void handleFinalizePlanSubmit(meetup.id, e)}
                  className="mt-2 flex flex-col gap-2"
                >
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={planDrafts[meetup.id] ?? ""}
                    onChange={(e) =>
                      setPlanDrafts((prev) => ({
                        ...prev,
                        [meetup.id]: e.target.value,
                      }))
                    }
                    placeholder="e.g. Meet at Flagey kitchen 19:30 sharp!"
                    className="h-9 rounded-full border border-[#DDD5C9] bg-white px-3.5 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="cohabs-cta-pill h-9 px-4 text-xs"
                  >
                    Save &amp; Post Confirmation in Chat
                  </button>
                </form>
              ) : meetup.finalizedPlan ? (
                <p className="mt-1 font-serif text-sm font-medium text-[#141413]">
                  ✅ {meetup.finalizedPlan}
                </p>
              ) : (
                <p className="mt-1 text-xs text-[#6B655D]">
                  Not locked yet — agree in chat below and tap{" "}
                  <strong>Lock Final Plan</strong> to close details.
                </p>
              )}
            </div>

            {/* "Cohabs HelloFresh" Shared Dinner Kit & Logistics */}
            {meetup.dinnerKit?.enabled && kitLogistics ? (
              <div className="rounded-sm border border-[#E5DDD0] bg-[#FBF6EE] p-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#C2E5CE] px-2.5 py-0.5 text-[10px] font-semibold text-[#141413]">
                      <UtensilsCrossed className="h-3 w-3" aria-hidden="true" />
                      Cohabs HelloFresh Kit
                    </span>
                    <h3 className="mt-1 font-serif text-base font-medium text-[#141413]">
                      {meetup.dinnerKit.recipeName}
                    </h3>
                    <p className="text-[11px] text-[#6B655D]">
                      €{kitLogistics.totalEur.toFixed(2)} total ·{" "}
                      <strong className="text-[#141413]">
                        {kitLogistics.perPersonLabel}
                      </strong>{" "}
                      ({kitLogistics.headcount} people)
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      void updateDinnerKit(meetup.id, { action: "disable" })
                    }
                    className="text-[10px] font-medium text-[#6B655D] hover:text-[#141413]"
                  >
                    Remove Kit
                  </button>
                </div>

                <div className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-full border border-[#E5DDD0] bg-white p-1">
                  <button
                    type="button"
                    onClick={() =>
                      void updateDinnerKit(meetup.id, {
                        action: "set_mode",
                        mode: "bring_items",
                      })
                    }
                    className={`inline-flex h-8 items-center justify-center gap-1 rounded-full font-serif text-xs font-medium transition ${
                      meetup.dinnerKit.mode === "bring_items"
                        ? "bg-[#D9DFEA] font-semibold text-[#141413]"
                        : "text-[#6B655D]"
                    }`}
                  >
                    <ShoppingBag className="h-3 w-3" aria-hidden="true" />
                    Split Ingredients
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void updateDinnerKit(meetup.id, {
                        action: "set_mode",
                        mode: "cohabs_box",
                      })
                    }
                    className={`inline-flex h-8 items-center justify-center gap-1 rounded-full font-serif text-xs font-medium transition ${
                      meetup.dinnerKit.mode === "cohabs_box"
                        ? "bg-[#C2E5CE] font-semibold text-[#141413]"
                        : "text-[#6B655D]"
                    }`}
                  >
                    <Package className="h-3 w-3" aria-hidden="true" />
                    Cohabs Dinner Box
                  </button>
                </div>

                {kitLogistics.dietaryAlerts.length > 0 ? (
                  <div className="mt-2 rounded-sm bg-[#DCEEE1] px-2.5 py-1.5 text-[11px] font-medium text-[#141413]">
                    🥗 Auto-adapted for group:{" "}
                    {kitLogistics.dietaryAlerts.join(" · ")}
                  </div>
                ) : null}

                {meetup.dinnerKit.mode === "bring_items" ? (
                  <div className="mt-2.5 flex flex-col gap-1.5">
                    {meetup.dinnerKit.items.map((item) => {
                      const mine = item.claimedByMemberId === activeMember.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            void updateDinnerKit(meetup.id, {
                              action: "claim_item",
                              itemId: item.id,
                            })
                          }
                          className={`flex items-center justify-between gap-2 rounded-sm border px-3 py-2 text-left text-xs transition ${
                            mine
                              ? "border-[#141413] bg-[#DCEEE1]"
                              : "border-[#E5DDD0] bg-white hover:border-[#141413]/40"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[#141413]">
                              {item.name}
                            </p>
                            <p className="text-[10px] text-[#6B655D]">
                              Qty: {item.qty}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                              item.claimedByName
                                ? mine
                                  ? "bg-[#141413] text-white"
                                  : "bg-[#D9DFEA] text-[#141413]"
                                : "border border-[#141413] bg-[#BDD1FF] text-[#141413]"
                            }`}
                          >
                            {item.claimedByName
                              ? mine
                                ? "You bring ✓"
                                : `${item.claimedByName}`
                              : "Claim"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-2.5 rounded-sm border border-[#E5DDD0] bg-white p-2.5 text-xs text-[#141413]">
                    <p className="font-semibold text-[#2E4A3E]">
                      Shared Cohabs Box ready ({kitLogistics.perPersonLabel})
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#6B655D]">
                      Cent-exact shares:{" "}
                      {kitLogistics.perPersonSharesEur
                        .map((s) => `€${s.toFixed(2)}`)
                        .join(" + ")}{" "}
                      = €{kitLogistics.totalEur.toFixed(2)}
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() =>
                    handleWhatsAppDinnerKit(kitLogistics.whatsAppShoppingText)
                  }
                  className="cohabs-outline-pill mt-2.5 h-8 w-full px-3 text-xs"
                >
                  <Share2 className="h-3 w-3" aria-hidden="true" />
                  Export Shopping &amp; Roles to WhatsApp
                </button>
              </div>
            ) : isFoodOrDinnerMeetup(meetup) ? (
              <div className="flex flex-wrap items-center gap-2 rounded-sm border border-dashed border-[#DDD5C9] bg-[#F8F1E7]/60 px-3 py-2.5">
                <select
                  aria-label="Choose dinner kit recipe"
                  value={presetByMeetup[meetup.id] ?? "ramen"}
                  onChange={(e) =>
                    setPresetByMeetup((prev) => ({
                      ...prev,
                      [meetup.id]: e.target.value,
                    }))
                  }
                  className="h-8 min-w-0 flex-1 rounded-full border border-[#DDD5C9] bg-white px-3 text-[11px] text-[#141413]"
                >
                  {DINNER_KIT_PRESETS.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.recipeName} (€{p.totalBoxEur.toFixed(2)})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    void updateDinnerKit(meetup.id, {
                      action: "enable",
                      presetKey: presetByMeetup[meetup.id] ?? "ramen",
                    })
                  }
                  className="cohabs-cta-pill h-8 shrink-0 px-3.5 text-xs"
                >
                  <UtensilsCrossed className="h-3 w-3" aria-hidden="true" />
                  Add Dinner Kit
                </button>
              </div>
            ) : null}

            {/* Calendar & WhatsApp Actions */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleDownloadIcs(meetup.id)}
                className="cohabs-outline-pill h-9 px-3 text-xs"
              >
                <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Add to Calendar
              </button>
              <button
                type="button"
                onClick={() => handleWhatsAppShare(meetup.id)}
                className="cohabs-outline-pill h-9 px-3 text-xs"
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                Share WhatsApp
              </button>
            </div>

            {/* Group Icebreaker Chat */}
            <div className="border-t border-[#E5DDD0] pt-3">
              <div className="flex items-center gap-1.5 font-serif text-sm font-medium text-[#141413]">
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Group Icebreaker Chat ({meetupMsgs.length})
              </div>

              <div className="mt-2 flex max-h-44 flex-col gap-1.5 overflow-y-auto">
                {meetupMsgs.length === 0 ? (
                  <p className="text-[11px] text-[#6B655D]">
                    Break the ice! Tap a quick prompt below or agree on final
                    details.
                  </p>
                ) : (
                  meetupMsgs.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-sm px-3 py-2 text-xs ${
                        msg.memberId === activeMember.id
                          ? "bg-[#D9DFEA]/70 text-[#141413]"
                          : "bg-[#F8F1E7] text-[#141413]"
                      }`}
                    >
                      <span className="font-serif font-semibold">
                        {msg.memberName.split(" ")[0]}:
                      </span>{" "}
                      <span>{msg.body}</span>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_ICEBREAKERS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void postMessage(meetup.id, prompt)}
                    className="rounded-full border border-[#DDD5C9] bg-[#F8F1E7] px-2.5 py-1 text-[10px] font-medium text-[#141413] hover:bg-[#D9DFEA]/60"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(event) => void handleSendMessage(meetup.id, event)}
                className="mt-2.5 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={drafts[meetup.id] ?? ""}
                  onChange={(e) =>
                    setDrafts((prev) => ({
                      ...prev,
                      [meetup.id]: e.target.value,
                    }))
                  }
                  placeholder="Coordinate time, snacks, or lock final plan..."
                  className="h-9 min-w-0 flex-1 rounded-full border border-[#DDD5C9] bg-[#F8F1E7] px-3.5 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Send message"
                  className="cohabs-cta-pill h-9 w-9 shrink-0"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </form>
            </div>
          </article>
        );
      })}

      {/* Native Cohabs Chat Inbox Rows (Screenshot 7) */}
      {filteredThreads.length > 0 ? (
        <section className="divide-y divide-[#E5DDD0]">
          {filteredThreads.map((thread) => (
            <Link
              key={thread.id}
              href={
                thread.category === "Clubs"
                  ? "/explore?tab=clubs"
                  : thread.category === "Tickets"
                    ? "/home"
                    : "/explore?tab=events"
              }
              className="flex items-center gap-3 py-3.5 transition hover:bg-black/[0.02]"
            >
              {thread.category === "Members" ? (
                <CohabsSmileyAvatar size="md" className="border border-[#E5DDD0]" />
              ) : (
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full border border-[#E5DDD0]">
                  <CohabsArtwork
                    variant={thread.artwork}
                    className="h-full w-full"
                  />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate font-serif text-base font-medium text-[#141413]">
                    {thread.title}
                  </p>
                  <span className="shrink-0 text-[11px] text-[#8E877E]">
                    {thread.dateLabel}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs text-[#6B655D]">
                  {thread.preview}
                </p>
              </div>
            </Link>
          ))}
        </section>
      ) : null}
    </div>
  );
}
