"use client";

import {
  Building2,
  Calendar,
  Check,
  ChevronRight,
  Globe,
  Home,
  RefreshCw,
  Sparkles,
  UserPlus,
  Users,
  Video,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  CohabsArtwork,
} from "@/components/cohabs-ui";
import { useCommunity } from "@/components/community-provider";
import { getCityClubs, getShortHouseName } from "@/lib/cohabs-app-data";
import {
  getPerkEstimatedCostEur,
  recommendPerksForMember,
  type CohabsPerkRecord,
} from "@/lib/cohabs-perks";
import {
  BUDGET_OPTIONS,
  type AvailabilitySlot,
  type BudgetPref,
  type GroupSizePref,
  type SocialScope,
} from "@/lib/community-types";
import {
  formatScheduledWithDate,
  getBudgetLimitEur,
  getSlotMeta,
} from "@/lib/matcher";

import { DAY_PILLS, GROUP_PILLS } from "@/components/matches/constants";
import { MeetupMatchCard } from "@/components/matches/MeetupMatchCard";
import { PerkAndBuddySections } from "@/components/matches/PerkAndBuddySections";


export default function MatchesPage() {
  const router = useRouter();
  const {
    house,
    houses,
    members,
    activeMember,
    matchedMeetups,
    buddyMatches,
    isSyncing,
    isMatching,
    setWeekendModalOpen,
    runMatchmaker,
    respondMeetup,
    createMeetup,
    updateProfile,
    showToast,
  } = useCommunity();

  const [invitingBuddyId, setMeetupingBuddyId] = useState<string | null>(null);
  const [launchingPerkId, setLaunchingPerkId] = useState<string | null>(null);
  const [openScoreTipId, setOpenScoreTipId] = useState<string | null>(null);
  const [editingOptIn, setEditingOptIn] = useState(false);
  const [weekendNoteDraft, setWeekendNoteDraft] = useState(
    activeMember.weekendNote || "",
  );
  const [startTimeDraft, setStartTimeDraft] = useState(
    activeMember.preferredTimeWindow?.split("-")[0] ?? "18:00",
  );
  const [endTimeDraft, setEndTimeDraft] = useState(
    activeMember.preferredTimeWindow?.split("-")[1] ?? "22:00",
  );
  const [optingIn, setOptingIn] = useState(false);

  useEffect(() => {
    function scrollToMeetups() {
      document
        .getElementById("matched-meetups")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    if (typeof window !== "undefined" && window.location.hash === "#matched-meetups") {
      setTimeout(scrollToMeetups, 150);
    }
    window.addEventListener("cohabs:meetups-generated", scrollToMeetups);
    return () => {
      window.removeEventListener("cohabs:meetups-generated", scrollToMeetups);
    };
  }, []);

  const memberMap = useMemo(
    () => new Map(members.map((m) => [m.id, m])),
    [members],
  );
  const houseMap = useMemo(
    () => new Map(houses.map((h) => [h.id, h])),
    [houses],
  );
  const cityClubs = useMemo(() => getCityClubs(house.city), [house.city]);
  const perkSuggestions = useMemo(
    () => recommendPerksForMember(activeMember, house.city, 4),
    [activeMember, house.city],
  );

  const activeScopes = useMemo<SocialScope[]>(() => {
    if (
      Array.isArray(activeMember.socialScopes) &&
      activeMember.socialScopes.length > 0
    ) {
      return activeMember.socialScopes;
    }
    if (activeMember.socialScope) {
      return [activeMember.socialScope];
    }
    return [activeMember.openToCrossHouse ? "city" : "house_only"];
  }, [activeMember.openToCrossHouse, activeMember.socialScope, activeMember.socialScopes]);

  function toggleScopeSelection(scopeId: SocialScope) {
    const next = activeScopes.includes(scopeId)
      ? activeScopes.length > 1
        ? activeScopes.filter((s) => s !== scopeId)
        : activeScopes
      : [...activeScopes, scopeId];
    void updateProfile({ socialScopes: next });
  }

  const visibleMeetups = useMemo(() => {
    const budgetLimit = getBudgetLimitEur(activeMember.budgetPref);
    return matchedMeetups.filter((entry) => {
      if (entry.myStatus === "declined") {
        return false;
      }
      if (entry.reasons.includes("Over your budget")) {
        return false;
      }
      if (
        budgetLimit !== null &&
        typeof entry.estimatedCostEur === "number" &&
        entry.estimatedCostEur >= 0 &&
        entry.estimatedCostEur > budgetLimit
      ) {
        return false;
      }
      const isVirtual =
        entry.meetup.scope === "global_virtual" ||
        entry.meetup.origin === "coffee_roulette";
      if (isVirtual && activeScopes.includes("global_virtual")) {
        return true;
      }
      if (!isVirtual && entry.isCrossHouse && activeScopes.includes("city")) {
        return true;
      }
      if (!isVirtual && !entry.isCrossHouse) {
        return (
          activeScopes.includes("house_only") || activeScopes.includes("city")
        );
      }
      return false;
    });
  }, [activeMember.budgetPref, activeScopes, matchedMeetups]);

  const highFitCount = visibleMeetups.filter(
    (entry) => entry.score >= 60 && entry.myStatus !== "declined",
  ).length;

  async function handleOptInSubmit() {
    setOptingIn(true);
    try {
      await updateProfile({
        optedInThisWeekend: true,
        preferredTimeWindow: `${startTimeDraft}-${endTimeDraft}`,
        weekendNote:
          weekendNoteDraft.trim() || "Down for a chill dinner or run!",
      });
      setEditingOptIn(false);
      await runMatchmaker({
        preferredTimeWindow: `${startTimeDraft}-${endTimeDraft}`,
      });
      showToast("Availability updated! Fresh Meetups matched.");
    } finally {
      setOptingIn(false);
    }
  }

  function toggleGroupSizePref(sizeId: GroupSizePref) {
    const current =
      activeMember.groupSizePrefs && activeMember.groupSizePrefs.length > 0
        ? activeMember.groupSizePrefs
        : [activeMember.groupSizePref ?? "small"];
    let next: GroupSizePref[];
    if (sizeId === "any") {
      next = ["any"];
    } else {
      const withoutAny = current.filter((s) => s !== "any");
      if (withoutAny.includes(sizeId)) {
        next =
          withoutAny.length > 1
            ? withoutAny.filter((s) => s !== sizeId)
            : withoutAny;
      } else {
        next = [...withoutAny, sizeId];
      }
    }
    void updateProfile({
      groupSizePrefs: next,
      groupSizePref: next[0] ?? "small",
    });
  }

  function toggleWeekendSlot(slotId: AvailabilitySlot) {
    const exists = activeMember.availability.includes(slotId);
    const next = exists
      ? activeMember.availability.filter((s) => s !== slotId)
      : [...activeMember.availability, slotId];
    void updateProfile({ availability: next });
  }

  async function handleMeetupBuddy(buddyId: string) {
    const buddy = buddyMatches.find((b) => b.member.id === buddyId);
    if (!buddy) {
      return;
    }
    setMeetupingBuddyId(buddyId);
    try {
      const slot =
        buddy.sharedSlots[0] ?? activeMember.availability[0] ?? "sat_aft";
      const slotMeta = getSlotMeta(slot);
      const firstName = buddy.member.name.split(" ")[0] || buddy.member.name;
      await createMeetup({
        title: `${buddy.suggestedActivity} Buddy Meetup with ${firstName}`,
        activityTag: buddy.suggestedActivity,
        cohabsCategory: buddy.suggestedCategory,
        description: `Accountability 2-person Meetup matched on ${slotMeta.shortLabel} around ${buddy.suggestedActivity}.`,
        timeSlot: slot,
        scheduledLabel: slotMeta.defaultScheduleLabel,
        location: `${getShortHouseName(house.name)} Living Room`,
        houseId: house.id,
        minParticipants: 2,
        maxParticipants: 3,
        origin: "auto_match",
        inviteMemberId: buddy.member.id,
      });
    } finally {
      setMeetupingBuddyId(null);
    }
  }

  async function handleLaunchPerkMeetup(perk: CohabsPerkRecord) {
    setLaunchingPerkId(perk.id);
    try {
      const tpl = perk.suggestedMeetup;
      const created = await createMeetup({
        title: tpl.title,
        activityTag: tpl.activityTag,
        cohabsCategory: tpl.cohabsCategory,
        description: `${tpl.description} · Cohabs Perk: ${perk.offerHeadline}${perk.promoCode ? ` (Code: ${perk.promoCode})` : ""}`,
        timeSlot: tpl.timeSlot,
        scheduledLabel: formatScheduledWithDate(tpl.scheduledLabel, tpl.timeSlot),
        location: tpl.location,
        houseId: house.id,
        minParticipants: tpl.minParticipants,
        maxParticipants: tpl.maxParticipants,
        origin: "member_meetup",
        partnerPerkId: perk.id,
        estimatedCostEur: getPerkEstimatedCostEur(perk),
      });
      if (created?.id) {
        router.push(
          `/meetups?tab=meetups&focus=${encodeURIComponent(created.id)}`,
        );
      }
    } finally {
      setLaunchingPerkId(null);
    }
  }

  const showOptInEditor = !activeMember.optedInThisWeekend || editingOptIn;

  return (
    <div className="flex flex-col gap-5 pb-4">
      {/* Native Cohabs Community Title (Screenshot 8) */}
      <header className="pt-1 text-center">
        <h1 className="font-serif text-[28px] font-normal tracking-tight text-[#141413]">
          Your community
        </h1>
      </header>

      {/* Native Cohabs Category Strip + Meetups */}
      <nav
        aria-label="Community directory shortcuts"
        className="grid grid-cols-5 gap-1 text-center"
      >
        <div className="flex flex-col items-center gap-1.5">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#D9DFEA] text-[#141413]">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-serif text-xs font-semibold text-[#141413]">
            Meetups
          </span>
        </div>

        <Link
          href="/explore?tab=clubs"
          className="flex flex-col items-center gap-1.5 text-[#141413] hover:opacity-75"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#E5DDD0] bg-white">
            <Users className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-serif text-xs">Clubs</span>
        </Link>

        <Link
          href="/explore?tab=events"
          className="flex flex-col items-center gap-1.5 text-[#141413] hover:opacity-75"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#E5DDD0] bg-white">
            <Calendar className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-serif text-xs">Events</span>
        </Link>

        <Link
          href="/explore?tab=people"
          className="flex flex-col items-center gap-1.5 text-[#141413] hover:opacity-75"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#E5DDD0] bg-white">
            <UserPlus className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-serif text-xs">People</span>
        </Link>

        <Link
          href="/explore?tab=houses"
          className="flex flex-col items-center gap-1.5 text-[#141413] hover:opacity-75"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#E5DDD0] bg-white">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-serif text-xs">Houses</span>
        </Link>
      </nav>

      {/* Unified Ask Alfred & Availability Hero Card */}
      {showOptInEditor ? (
        <section className="rounded-sm bg-[#DCEEE1] p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#141413]">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Ask Alfred · Mood &amp; Availability
              </span>
              <h2 className="mt-2 font-serif text-xl leading-snug text-[#141413]">
                When are you free to meet up, {activeMember.name.split(" ")[0]}?
              </h2>
              <p className="mt-0.5 text-xs text-[#354039]">
                Pick any Mon–Sun days, hours, group sizes &amp; budget so Alfred
                matches neighbors who fit right in.
              </p>
            </div>
            {activeMember.optedInThisWeekend ? (
              <button
                type="button"
                onClick={() => setEditingOptIn(false)}
                className="font-serif text-xs font-medium text-[#141413] underline"
              >
                Done
              </button>
            ) : null}
          </div>

          <div className="mt-3 grid grid-cols-7 gap-1">
            {DAY_PILLS.map((day) => {
              const selected = activeMember.availability.includes(day.slot);
              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => toggleWeekendSlot(day.slot)}
                  className={`h-8 rounded-sm border text-[11px] transition ${
                    selected
                      ? "border-[#141413] bg-[#141413] font-semibold text-white"
                      : "border-[#C5D8CB] bg-white text-[#141413]"
                  }`}
                >
                  {day.label}
                </button>
              );
            })}
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-0.5 text-[11px] text-[#354039]">
              Start time
              <input
                type="time"
                value={startTimeDraft}
                onChange={(e) => setStartTimeDraft(e.target.value)}
                className="h-8 rounded-sm border border-[#C5D8CB] bg-white px-2 text-xs text-[#141413]"
              />
            </label>
            <label className="flex flex-col gap-0.5 text-[11px] text-[#354039]">
              End time
              <input
                type="time"
                value={endTimeDraft}
                onChange={(e) => setEndTimeDraft(e.target.value)}
                className="h-8 rounded-sm border border-[#C5D8CB] bg-white px-2 text-xs text-[#141413]"
              />
            </label>
          </div>

          <div className="mt-2.5 grid grid-cols-4 gap-1.5">
            {GROUP_PILLS.map((opt) => {
              const selectedSizes =
                activeMember.groupSizePrefs &&
                activeMember.groupSizePrefs.length > 0
                  ? activeMember.groupSizePrefs
                  : [activeMember.groupSizePref ?? "small"];
              const active = selectedSizes.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleGroupSizePref(opt.id)}
                  className={`rounded-full px-2 py-1.5 font-serif text-xs transition ${
                    active
                      ? "bg-[#D9DFEA] font-semibold text-[#141413]"
                      : "border border-[#C5D8CB] bg-white text-[#141413]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {BUDGET_OPTIONS.map((opt) => {
              const active = (activeMember.budgetPref ?? "any") === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    void updateProfile({ budgetPref: opt.id as BudgetPref })
                  }
                  className={`rounded-full px-2 py-1.5 font-serif text-xs transition ${
                    active
                      ? "bg-[#EFE2C4] font-semibold text-[#141413]"
                      : "border border-[#C5D8CB] bg-white text-[#141413]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <input
            type="text"
            value={weekendNoteDraft}
            onChange={(e) => setWeekendNoteDraft(e.target.value)}
            placeholder="Optional note (e.g. Friday pasta or Saturday 5K)"
            className="mt-2.5 h-9 w-full rounded-full border border-[#C5D8CB] bg-white px-4 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
          />

          <button
            type="button"
            disabled={optingIn || activeMember.isAwayThisWeek}
            onClick={() => void handleOptInSubmit()}
            className="cohabs-cta-pill mt-3 h-11 w-full px-4 text-sm"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            {optingIn ? "Finding matching group..." : "Save & Find Meetups"}
          </button>
        </section>
      ) : (
        <section className="rounded-sm bg-[#DCEEE1] p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#2E4A3E]">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Ask Alfred · Meetups for {activeMember.name.split(" ")[0]}
              </span>
              <h2 className="mt-1.5 font-serif text-xl text-[#141413]">
                {visibleMeetups.length} Matched Meetups
              </h2>
              <p className="mt-0.5 text-xs text-[#354039]">
                {activeMember.interests.length} interests ·{" "}
                {activeMember.availability.length} open windows ·{" "}
                <strong>{highFitCount} high-fit</strong>
              </p>
              {activeMember.weekendNote ? (
                <p className="mt-1 truncate font-serif text-xs italic text-[#141413]">
                  &ldquo;{activeMember.weekendNote}&rdquo;
                </p>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => setEditingOptIn(true)}
              className="cohabs-outline-pill shrink-0 bg-white px-3 py-1 text-xs"
            >
              Edit Mood
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isMatching || activeMember.isAwayThisWeek}
              onClick={() => void runMatchmaker()}
              className="cohabs-cta-pill h-10 flex-1 px-4 text-xs"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isMatching ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              {isMatching ? "Matching..." : "Ask Alfred for Fresh Meetups"}
            </button>
            <button
              type="button"
              onClick={() => setWeekendModalOpen(true)}
              className="cohabs-outline-pill h-10 bg-white px-4 text-xs font-semibold"
            >
              Plan a Meetup
            </button>
          </div>
        </section>
      )}

      {activeMember.isAwayThisWeek ? (
        <div className="rounded-sm border border-[#F7C8BA] bg-[#F7C8BA]/40 px-3 py-2.5 text-xs text-[#141413]">
          You are currently marked <strong>Away this week</strong>. Toggle
          presence in{" "}
          <Link href="/account" className="underline">
            You &rarr; Profile
          </Link>{" "}
          to rejoin live weekly matches.
        </div>
      ) : null}

      {/* Multi-Select Social Scope Bar (My House | All City | Virtual) */}
      <div
        role="group"
        aria-label="Meetup location scope (select one or more)"
        className="grid grid-cols-3 gap-1 rounded-full border border-[#DDD5C9] bg-white p-1"
      >
        <button
          type="button"
          onClick={() => toggleScopeSelection("house_only")}
          className={`inline-flex h-9 items-center justify-center gap-1 rounded-full font-serif text-xs transition sm:text-sm ${
            activeScopes.includes("house_only")
              ? "bg-[#D9DFEA] font-semibold text-[#141413]"
              : "text-[#6B655D] hover:text-[#141413]"
          }`}
        >
          <Home className="h-3.5 w-3.5" aria-hidden="true" />
          My House
        </button>
        <button
          type="button"
          onClick={() => toggleScopeSelection("city")}
          className={`inline-flex h-9 items-center justify-center gap-1 rounded-full font-serif text-xs transition sm:text-sm ${
            activeScopes.includes("city")
              ? "bg-[#D9DFEA] font-semibold text-[#141413]"
              : "text-[#6B655D] hover:text-[#141413]"
          }`}
        >
          <Globe className="h-3.5 w-3.5" aria-hidden="true" />
          All {house.city}
        </button>
        <button
          type="button"
          onClick={() => toggleScopeSelection("global_virtual")}
          className={`inline-flex h-9 items-center justify-center gap-1 rounded-full font-serif text-xs transition sm:text-sm ${
            activeScopes.includes("global_virtual")
              ? "bg-[#D9DFEA] font-semibold text-[#141413]"
              : "text-[#6B655D] hover:text-[#141413]"
          }`}
        >
          <Video className="h-3.5 w-3.5" aria-hidden="true" />
          Virtual
        </button>
      </div>

      {/* Proactive Micro-Group Meetups Feed */}
      <section id="matched-meetups" className="flex flex-col gap-3 scroll-mt-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#141413]">
            Matched Meetups ({visibleMeetups.length})
          </h2>
        </div>

        {isSyncing ? (
          <div className="h-36 w-full animate-pulse rounded-sm border border-[#E5DDD0] bg-white" />
        ) : visibleMeetups.length === 0 ? (
          <div className="rounded-sm border border-[#E5DDD0] bg-white p-6 text-center text-xs text-[#6B655D]">
            No active meetups match your current filter. Tap{" "}
            <strong>Ask Alfred for Fresh Meetups</strong> or select{" "}
            <strong>All {house.city}</strong>.
          </div>
        ) : (
          visibleMeetups.map((entry) => (
            <MeetupMatchCard
              key={entry.meetup.id}
              entry={entry}
              houseMap={houseMap}
              memberMap={memberMap}
              openScoreTipId={openScoreTipId}
              onToggleScoreTip={(id) =>
                setOpenScoreTipId((curr) => (curr === id ? null : id))
              }
              onRespondMeetup={respondMeetup}
            />
          ))
        )}
      </section>

      <PerkAndBuddySections
        house={house}
        perkSuggestions={perkSuggestions}
        launchingPerkId={launchingPerkId}
        onLaunchPerkMeetup={handleLaunchPerkMeetup}
        buddyMatches={buddyMatches}
        activeScopes={activeScopes}
        invitingBuddyId={invitingBuddyId}
        onMeetupBuddy={handleMeetupBuddy}
      />

      {/* Native Cohabs Preview Shelf: Clubs you might like (Screenshot 8) */}
      <section className="pt-1">
        <Link
          href="/explore?tab=clubs"
          className="flex items-center justify-between text-sm font-semibold text-[#141413]"
        >
          <span>Clubs you might like</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>

        <div className="mt-2.5 grid grid-cols-2 gap-3">
          {cityClubs.slice(0, 2).map((club) => (
            <Link
              key={club.id}
              href="/explore?tab=clubs"
              className="group relative flex h-44 flex-col justify-end overflow-hidden rounded-sm p-3 text-white"
            >
              <CohabsArtwork
                variant={club.artwork}
                className="absolute inset-0 h-full w-full transition group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
              <div className="relative z-10">
                <p className="font-serif text-base leading-tight font-medium">
                  {club.name}
                </p>
                <p className="mt-1 text-[11px] text-white/85">
                  {club.memberCount} members
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Native Cohabs Preview Shelf: Events you might like */}
      <section className="border-t border-[#E5DDD0] pt-4">
        <Link
          href="/explore?tab=events"
          className="flex items-center justify-between text-sm font-semibold text-[#141413]"
        >
          <span>Events you might like</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>

        <Link
          href="/explore?tab=events"
          className="mt-2.5 flex items-center gap-3.5 rounded-sm border border-[#E5DDD0] bg-white p-3 hover:border-[#141413]/40"
        >
          <div className="h-24 w-24 shrink-0 overflow-hidden rounded-sm border border-[#E5DDD0]">
            <CohabsArtwork variant="book-club" className="h-full w-full" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-serif text-lg leading-snug text-[#141413]">
              The Book Club: Redefining Home
            </p>
            <p className="mt-1 text-xs text-[#6B655D]">17 Dec · 7:00 PM</p>
            <span className="cohabs-outline-pill mt-2 px-3 py-1 text-xs">
              View {house.city} Events
            </span>
          </div>
        </Link>
      </section>
    </div>
  );
}
