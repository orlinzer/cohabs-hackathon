"use client";

import {
  CalendarPlus,
  Clock,
  ExternalLink,
  Gift,
  Lock,
  MapPin,
  MessageCircle,
  Plus,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Video,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useRef, useState, type FormEvent } from "react";
import {
  AlfredButlerIllustration,
  ChatThreadAvatar,
  CohabsThreadOverlay,
  StartConversationModal,
  WavingSmileyHandIllustration,
} from "@/components/cohabs-chat-views";
import {
  CohabsArtwork,
  inferArtworkVariant,
} from "@/components/cohabs-ui";
import { useCommunity } from "@/components/community-provider";
import { Badge } from "@/components/ui/badge";
import { getShortHouseName } from "@/lib/cohabs-app-data";
import {
  buildCohabsChatThreads,
  type CohabsChatMessage,
  type CohabsChatThread,
} from "@/lib/cohabs-profile-catalog";
import type { CommunityMember } from "@/lib/community-types";
import {
  buildMeetupIcs,
  buildMeetupWhatsAppText,
  formatEstimatedCostLabel,
  formatScheduledWithDate,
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

function MyMeetupsPageInner() {
  const searchParams = useSearchParams();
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
    showToast,
  } = useCommunity();

  const tabParam = searchParams.get("tab");
  const focusId = searchParams.get("focus");
  const routeKey = `${tabParam ?? ""}|${focusId ?? ""}`;
  const routeDefaultFilter: ChatFilter =
    tabParam?.toLowerCase() === "meetups" || Boolean(focusId)
      ? "Meetups"
      : "All";
  const [filterOverride, setFilterOverride] = useState<{
    routeKey: string;
    filter: ChatFilter;
  } | null>(null);
  const activeFilter =
    filterOverride?.routeKey === routeKey
      ? filterOverride.filter
      : routeDefaultFilter;
  function setActiveFilter(next: ChatFilter) {
    setFilterOverride({ routeKey, filter: next });
  }
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [planDrafts, setPlanDrafts] = useState<Record<string, string>>({});
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [customThreads, setCustomThreads] = useState<CohabsChatThread[]>([]);
  const [appendedMessages, setAppendedMessages] = useState<
    Record<string, CohabsChatMessage[]>
  >({});
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [memberPickerOpen, setMemberPickerOpen] = useState(false);
  const msgCounterRef = useRef(0);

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

  const housemateNames = useMemo(
    () =>
      members
        .filter((m) => m.houseId === house.id && m.id !== activeMember.id)
        .slice(0, 2)
        .map((m) => m.name),
    [activeMember.id, house.id, members],
  );

  const allThreads = useMemo(() => {
    const base = buildCohabsChatThreads({ houseShort, housemateNames });
    return [...customThreads, ...base].map((thread) => {
      const extra = appendedMessages[thread.id] ?? [];
      if (extra.length === 0) {
        return thread;
      }
      const merged = [...thread.messages, ...extra];
      const latest = merged[merged.length - 1];
      return {
        ...thread,
        messages: merged,
        preview: latest ? latest.body.split("\n")[0] : thread.preview,
        dateLabel: latest?.timeLabel ?? thread.dateLabel,
      };
    });
  }, [appendedMessages, customThreads, houseShort, housemateNames]);

  const activeThread = useMemo(
    () => allThreads.find((t) => t.id === activeThreadId) ?? null,
    [activeThreadId, allThreads],
  );

  function openAlfredTicketThread() {
    const ticketThreadId = "thread-alfred-ticket";
    setCustomThreads((prev) => {
      if (prev.some((t) => t.id === ticketThreadId)) {
        return prev;
      }
      return [
        {
          id: ticketThreadId,
          category: "Tickets",
          inAllTab: true,
          title: "Alfred · Maintenance",
          preview: `Hi! Tell me what needs fixing at ${houseShort}...`,
          dateLabel: "Now",
          avatarKind: "alfred",
          messages: [
            {
              id: "alfred-ticket-init",
              senderName: "Alfred",
              dateGroup: "Today",
              timeLabel: "Now",
              body: `Hi ${activeMember.name.split(" ")[0]}! Tell me what needs fixing in ${houseShort} and I'll open a maintenance ticket for your Community Manager.`,
            },
          ],
        },
        ...prev,
      ];
    });
    setActiveThreadId(ticketThreadId);
  }

  function openMemberDmThread(member: CommunityMember) {
    const dmId = `dm-${member.id}`;
    setCustomThreads((prev) => {
      if (prev.some((t) => t.id === dmId)) {
        return prev;
      }
      return [
        {
          id: dmId,
          category: "Members",
          inAllTab: true,
          title: member.name,
          preview: `Say hi to ${member.name.split(" ")[0]}!`,
          dateLabel: "Now",
          avatarKind: "member",
          memberInitials: member.avatarInitials,
          messages: [
            {
              id: `dm-init-${member.id}`,
              senderName: member.name,
              dateGroup: "Today",
              timeLabel: "Now",
              body: `Hey ${activeMember.name.split(" ")[0]}! Great connecting here on Cohabs 👋`,
            },
          ],
        },
        ...prev,
      ];
    });
    setActiveThreadId(dmId);
  }

  function handleSendOverlayMessage(threadId: string, body: string) {
    msgCounterRef.current += 1;
    const seq = msgCounterRef.current;
    const myFirstName = activeMember.name.split(" ")[0] || "You";
    const outgoing: CohabsChatMessage = {
      id: `self-${seq}`,
      senderName: myFirstName,
      isSelf: true,
      timeLabel: "Just now",
      body,
    };

    const nextBatch: CohabsChatMessage[] = [outgoing];
    if (threadId === "thread-alfred-ticket") {
      nextBatch.push({
        id: `alfred-reply-${seq}`,
        senderName: "Alfred",
        timeLabel: "Just now",
        body: `Got it! Opened Ticket #2430${seq} for ${houseShort}: "${body}". Your Community Manager will follow up here.`,
      });
    }

    setAppendedMessages((prev) => ({
      ...prev,
      [threadId]: [...(prev[threadId] ?? []), ...nextBatch],
    }));
  }

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredMyMeetups = useMemo(() => {
    if (activeFilter !== "Meetups" && activeFilter !== "All") {
      return [];
    }
    const base = !normalizedSearch
      ? myMeetups
      : myMeetups.filter((entry) =>
          `${entry.meetup.title} ${entry.meetup.activityTag} ${entry.meetup.location}`
            .toLowerCase()
            .includes(normalizedSearch),
        );
    if (!focusId) {
      return base;
    }
    const focused = base.find((entry) => entry.meetup.id === focusId);
    if (!focused) {
      return base;
    }
    return [focused, ...base.filter((entry) => entry.meetup.id !== focusId)];
  }, [activeFilter, focusId, myMeetups, normalizedSearch]);

  const filteredThreads = useMemo(() => {
    if (activeFilter === "Meetups") {
      return [];
    }
    return allThreads.filter((thread) => {
      if (activeFilter === "All") {
        if (!thread.inAllTab) {
          return false;
        }
      } else if (thread.category !== activeFilter) {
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
  }, [activeFilter, allThreads, normalizedSearch]);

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
          <button
            type="button"
            aria-label="Start a conversation"
            onClick={() => setMemberPickerOpen(true)}
            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-black/5"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
          </button>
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

      {/* Filter Pills Row */}
      <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {CHAT_FILTERS.map((filter) => {
          const active = activeFilter === filter;
          return (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveFilter(filter)}
              className={`shrink-0 px-4 py-1.5 text-sm whitespace-nowrap ${
                active ? "cohabs-filter-pill-active" : "cohabs-filter-pill"
              }`}
            >
              {filter}
            </button>
          );
        })}
      </div>

      {/* Empty Meetups Prompt (only inside Meetups tab when user has 0 joined meetups) */}
      {myMeetups.length === 0 && activeFilter === "Meetups" ? (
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

      {/* Interactive Meetup Rooms (kept strictly intact inside Meetups tab) */}
      {activeFilter === "Meetups" &&
        filteredMyMeetups.map((entry) => {
        const { meetup } = entry;
        const hostHouse = houseMap.get(meetup.houseId);
        const meetupMsgs = messages.filter((m) => m.meetupId === meetup.id);

        const isLockedIn = entry.myCommitmentStatus === "locked_in";
        const lockPct =
          entry.joinedCount > 0
            ? Math.round((entry.lockedInCount / entry.joinedCount) * 100)
            : 0;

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
                      : `${entry.joinedCount}/${meetup.minParticipants} joined · Needs ${Math.max(1, meetup.minParticipants - entry.joinedCount)} more`}
                  </span>
                  <span className="inline-flex rounded-full bg-[#F8F1E7] px-2 py-0.5 text-[10px] font-semibold text-[#141413]">
                    {formatEstimatedCostLabel(entry.estimatedCostEur)}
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
                  {entry.hasPerkBudgetBoost ? (
                    <Badge tone="live">Discounted with Perk</Badge>
                  ) : null}
                </div>
                <h2 className="mt-1 font-serif text-lg leading-snug text-[#141413]">
                  {meetup.title}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#6B655D]">
                  <span className="inline-flex items-center gap-1 font-medium text-[#141413]">
                    <Clock className="h-3 w-3 text-[#E46747]" aria-hidden="true" />
                    {formatScheduledWithDate(meetup.scheduledLabel, meetup.timeSlot)}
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

      {/* Tickets Empty State (10.57.08) */}
      {activeFilter === "Tickets" && filteredThreads.length === 0 ? (
        <div className="flex min-h-[56vh] flex-col items-center justify-center px-6 text-center">
          <AlfredButlerIllustration />
          <h2 className="mt-2 font-serif text-xl font-medium text-[#141413]">
            Need something fixed?
          </h2>
          <p className="mt-1.5 max-w-[270px] text-sm leading-relaxed text-[#6B655D]">
            Alfred can open a maintenance ticket for you in a few messages.
          </p>
          <button
            type="button"
            onClick={openAlfredTicketThread}
            className="mt-6 rounded-full border border-[#141413] bg-transparent px-8 py-2.5 font-serif text-base font-medium text-[#141413] transition hover:bg-black/5"
          >
            Ask Alfred
          </button>
        </div>
      ) : null}

      {/* Members Empty State (10.57.17) */}
      {activeFilter === "Members" && filteredThreads.length === 0 ? (
        <div className="flex min-h-[56vh] flex-col items-center justify-center px-6 text-center">
          <WavingSmileyHandIllustration />
          <h2 className="mt-2 font-serif text-xl font-medium text-[#141413]">
            Say hi!
          </h2>
          <p className="mt-1.5 max-w-[270px] text-sm leading-relaxed text-[#6B655D]">
            Reach out and connect with your housemates or any member of our
            community.
          </p>
          <button
            type="button"
            onClick={() => setMemberPickerOpen(true)}
            className="mt-6 rounded-full border border-[#141413] bg-transparent px-8 py-2.5 font-serif text-base font-medium text-[#141413] transition hover:bg-black/5"
          >
            Start a conversation
          </button>
        </div>
      ) : null}

      {/* Native Cohabs Chat Inbox Rows (10.56.43 / 10.57.29 / 10.57.43) */}
      {filteredThreads.length > 0 ? (
        <section className="divide-y divide-[#E5DDD0]">
          {filteredThreads.map((thread) => (
            <button
              key={thread.id}
              type="button"
              onClick={() => setActiveThreadId(thread.id)}
              className="flex w-full items-center gap-3.5 py-3.5 text-left transition hover:bg-black/[0.02]"
            >
              <ChatThreadAvatar
                kind={thread.avatarKind}
                memberId={thread.id}
                memberName={thread.title}
                memberInitials={thread.memberInitials}
              />

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate font-serif text-[17px] font-medium text-[#141413]">
                    {thread.title}
                  </p>
                  {thread.dateLabel ? (
                    <span className="shrink-0 text-xs text-[#9F958A]">
                      {thread.dateLabel}
                    </span>
                  ) : null}
                </div>
                {thread.preview ? (
                  <p className="mt-0.5 truncate text-[13px] text-[#6B655D]">
                    {thread.preview}
                  </p>
                ) : null}
              </div>
            </button>
          ))}
        </section>
      ) : null}

      {/* Compact Meetup Inbox Links inside All tab when user has active Meetups */}
      {activeFilter === "All" && filteredMyMeetups.length > 0 ? (
        <section className="divide-y divide-[#E5DDD0] border-t border-[#E5DDD0]">
          {filteredMyMeetups.map((entry) => {
            const { meetup } = entry;
            const meetupMsgs = messages.filter((m) => m.meetupId === meetup.id);
            const lastMsg = meetupMsgs[meetupMsgs.length - 1];
            return (
              <button
                key={`all-meetup-${meetup.id}`}
                type="button"
                onClick={() => setActiveFilter("Meetups")}
                className="flex w-full items-center gap-3.5 py-3.5 text-left transition hover:bg-black/[0.02]"
              >
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full border border-[#E5DDD0]">
                  <CohabsArtwork
                    variant={inferArtworkVariant(
                      `${meetup.title} ${meetup.activityTag}`,
                    )}
                    className="h-full w-full"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-serif text-[17px] font-medium text-[#141413]">
                      {meetup.title}
                    </p>
                    <span className="shrink-0 rounded-full bg-[#C2E5CE] px-2 py-0.5 text-[10px] font-semibold text-[#141413]">
                      Meetup
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[13px] text-[#6B655D]">
                    {lastMsg
                      ? `${lastMsg.memberName.split(" ")[0]}: ${lastMsg.body}`
                      : `${meetup.scheduledLabel} · ${entry.joinedCount} joined`}
                  </p>
                </div>
              </button>
            );
          })}
        </section>
      ) : null}

      {/* Extra action buttons when user already started Ticket or Member DMs */}
      {activeFilter === "Tickets" && filteredThreads.length > 0 ? (
        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={openAlfredTicketThread}
            className="rounded-full border border-[#141413] bg-transparent px-6 py-2 font-serif text-sm font-medium text-[#141413] hover:bg-black/5"
          >
            Ask Alfred
          </button>
        </div>
      ) : null}

      {activeFilter === "Members" && filteredThreads.length > 0 ? (
        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={() => setMemberPickerOpen(true)}
            className="rounded-full border border-[#141413] bg-transparent px-6 py-2 font-serif text-sm font-medium text-[#141413] hover:bg-black/5"
          >
            Start a conversation
          </button>
        </div>
      ) : null}

      <CohabsThreadOverlay
        thread={activeThread}
        onClose={() => setActiveThreadId(null)}
        onSendMessage={handleSendOverlayMessage}
        onShowToast={showToast}
      />

      <StartConversationModal
        open={memberPickerOpen}
        members={members}
        houses={houses}
        activeMemberId={activeMember.id}
        onClose={() => setMemberPickerOpen(false)}
        onSelectMember={openMemberDmThread}
      />
    </div>
  );
}

export default function MyMeetupsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-4 py-4">
          <div className="h-10 w-32 animate-pulse rounded-full bg-[#EFE7DB]" />
          <div className="h-44 w-full animate-pulse rounded-sm bg-white/80" />
        </div>
      }
    >
      <MyMeetupsPageInner />
    </Suspense>
  );
}
