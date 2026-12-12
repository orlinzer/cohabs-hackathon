"use client";

import {
  ArrowLeftRight,
  Bell,
  Building2,
  Check,
  ChevronRight,
  ClipboardList,
  Clock,
  CreditCard,
  Globe,
  Home,
  KeyRound,
  Lock,
  Plane,
  Settings,
  UtensilsCrossed,
  Video,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  computeProfileCompletionPct,
  getShortHouseName,
} from "@/lib/cohabs-app-data";
import { COHABS_PERKS_CATALOG } from "@/lib/cohabs-perks";
import {
  AVAILABILITY_SLOTS,
  INTEREST_OPTIONS,
  WANT_TO_TRY_OPTIONS,
  formatInterestLabel,
  formatWantToTryLabel,
  type AvailabilitySlot,
  type GroupSizePref,
  type NotificationDelivery,
  type SocialScope,
} from "@/lib/community-types";
import { computeDinnerKitLogistics, isFoodOrDinnerMeetup } from "@/lib/matcher";
import type { DietaryTag } from "@/lib/pantry-types";
import { deriveInitials } from "@/lib/remembered-accounts";
import { CohabsProfileArc, PerkLogoBadge } from "./cohabs-ui";
import { useCommunity } from "./community-provider";
import { Switch } from "./ui/switch";

const GROUP_SIZE_OPTIONS: { id: GroupSizePref; label: string; hint: string }[] =
  [
    { id: "buddy", label: "2–3 Buddies", hint: "Quiet accountability" },
    { id: "small", label: "3–5 Small Group", hint: "Cozy micro-group" },
    { id: "group", label: "6–8 Social", hint: "Dinners & games" },
    { id: "any", label: "Any size", hint: "Flexible headcount" },
  ];

const DIETARY_OPTIONS: { id: DietaryTag; label: string }[] = [
  { id: "none", label: "No restriction" },
  { id: "vegetarian", label: "Vegetarian" },
  { id: "vegan", label: "Vegan" },
  { id: "pescetarian", label: "Pescetarian" },
];

function parseTimeWindow(windowStr?: string): [string, string] {
  if (!windowStr) return ["18:00", "22:00"];
  const parts = windowStr.split(/[-–]/).map((s) => s.trim());
  const start = parts[0] && /^\d{2}:\d{2}$/.test(parts[0]) ? parts[0] : "18:00";
  const end = parts[1] && /^\d{2}:\d{2}$/.test(parts[1]) ? parts[1] : "22:00";
  return [start, end];
}

export function ProfilePreferencesClient() {
  const {
    house,
    currentUser,
    activeMember,
    members,
    matchedMeetups,
    participants,
    setNotificationsOpen,
    updateProfile,
    updateDinnerKit,
  } = useCommunity();

  const [dinnerSplitsOpen, setDinnerSplitsOpen] = useState(false);
  const [highlightPrefs, setHighlightPrefs] = useState(false);

  const [initialStart, initialEnd] = parseTimeWindow(
    activeMember.preferredTimeWindow,
  );
  const [prefStartDraft, setPrefStartDraft] = useState(initialStart);
  const [prefEndDraft, setPrefEndDraft] = useState(initialEnd);

  const [quietStartDraft, setQuietStartDraft] = useState(
    activeMember.quietHoursStart ?? "22:00",
  );
  const [quietEndDraft, setQuietEndDraft] = useState(
    activeMember.quietHoursEnd ?? "09:00",
  );

  const completionPct = useMemo(
    () => computeProfileCompletionPct(activeMember),
    [activeMember],
  );
  const houseShort = getShortHouseName(house.name);

  const activeScopes: SocialScope[] = useMemo(() => {
    if (activeMember.socialScopes && activeMember.socialScopes.length > 0) {
      return activeMember.socialScopes;
    }
    return [activeMember.socialScope ?? "city"];
  }, [activeMember.socialScope, activeMember.socialScopes]);

  // Food meetups relevant to Payments & Dinner Box Splits
  const foodSplitEntries = useMemo(() => {
    return matchedMeetups
      .filter((entry) => isFoodOrDinnerMeetup(entry.meetup))
      .filter(
        (entry) =>
          Boolean(entry.meetup.dinnerKit?.enabled) ||
          entry.myStatus === "joined",
      )
      .slice(0, 6);
  }, [matchedMeetups]);

  function toggleInterest(tag: string) {
    const exists = activeMember.interests.includes(tag);
    const next = exists
      ? activeMember.interests.filter((t) => t !== tag)
      : [...activeMember.interests, tag];
    void updateProfile({ interests: next });
  }

  function toggleWantToTry(tag: string) {
    const exists = activeMember.wantToTry.includes(tag);
    const next = exists
      ? activeMember.wantToTry.filter((t) => t !== tag)
      : [...activeMember.wantToTry, tag];
    void updateProfile({ wantToTry: next });
  }

  function toggleSlot(slotId: AvailabilitySlot) {
    const exists = activeMember.availability.includes(slotId);
    const next = exists
      ? activeMember.availability.filter((s) => s !== slotId)
      : [...activeMember.availability, slotId];
    void updateProfile({ availability: next });
  }

  function toggleSocialScope(scopeId: SocialScope) {
    const exists = activeScopes.includes(scopeId);
    const next = exists
      ? activeScopes.length > 1
        ? activeScopes.filter((s) => s !== scopeId)
        : activeScopes
      : [...activeScopes, scopeId];
    void updateProfile({
      socialScopes: next,
      socialScope: next[0] ?? "city",
      openToCrossHouse: next.some((s) => s !== "house_only"),
    });
  }

  function scrollToMatchingPreferences() {
    const target = document.getElementById("matching-preferences");
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      setHighlightPrefs(true);
      window.setTimeout(() => setHighlightPrefs(false), 1800);
    }
  }

  function handlePreferredWindowChange(nextStart: string, nextEnd: string) {
    setPrefStartDraft(nextStart);
    setPrefEndDraft(nextEnd);
    if (/^\d{2}:\d{2}$/.test(nextStart) && /^\d{2}:\d{2}$/.test(nextEnd)) {
      void updateProfile({
        preferredTimeWindow: `${nextStart}-${nextEnd}`,
      });
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Native Cohabs You Hero */}
      <section className="pt-1 text-center">
        <CohabsProfileArc
          completionPct={completionPct}
          initials={deriveInitials(currentUser.name)}
          name={currentUser.name}
        />

        <h1 className="mt-3 font-serif text-[32px] leading-tight font-normal tracking-tight text-[#141413]">
          {currentUser.name}
        </h1>
        <p className="mt-0.5 text-sm text-[#141413]">{houseShort}</p>
        <p className="text-sm text-[#141413]">{house.city}</p>
      </section>

      {/* Perks Strip */}
      <section className="border-t border-[#E5DDD0] pt-4">
        <Link
          href="/perks"
          className="flex items-center justify-between text-[#141413]"
        >
          <h2 className="text-sm font-semibold">
            Perks ({COHABS_PERKS_CATALOG.length})
          </h2>
          <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
        </Link>

        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {COHABS_PERKS_CATALOG.slice(0, 12).map((perk) => (
            <Link
              key={perk.id}
              href={`/perks?perk=${encodeURIComponent(perk.id)}`}
              className="shrink-0 transition hover:scale-105"
            >
              <PerkLogoBadge perk={perk} size="lg" />
            </Link>
          ))}
        </div>
        <p className="mt-2 text-xs text-[#6B655D]">
          Exclusive partner offers to enjoy your Cohabs life ·{" "}
          <Link href="/perks" className="font-semibold text-[#141413] underline">
            See all {COHABS_PERKS_CATALOG.length} partners
          </Link>
        </p>

        {/* Utility Rows */}
        <div className="mt-4 divide-y divide-[#E5DDD0] border-t border-[#E5DDD0]">
          <Link
            href="/feed"
            className="flex items-center justify-between py-3 transition hover:bg-black/[0.02]"
          >
            <span className="flex items-center gap-3 font-serif text-base text-[#141413]">
              <ClipboardList className="h-4 w-4" aria-hidden="true" />
              Feedback
            </span>
            <span className="flex items-center gap-2">
              <span className="rounded-full bg-[#D9DFEA] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#141413]">
                2 PENDING
              </span>
              <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
            </span>
          </Link>

          <Link
            href="/home"
            className="flex items-center justify-between py-3 transition hover:bg-black/[0.02]"
          >
            <span className="flex items-center gap-3 font-serif text-base text-[#141413]">
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              My stay · {houseShort}
            </span>
            <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={() => setDinnerSplitsOpen((prev) => !prev)}
            aria-expanded={dinnerSplitsOpen}
            className="flex w-full items-center justify-between py-3 text-left transition hover:bg-black/[0.02]"
          >
            <span className="flex items-center gap-3 font-serif text-base text-[#141413]">
              <CreditCard className="h-4 w-4" aria-hidden="true" />
              Payments &amp; Dinner Box Splits
            </span>
            <span className="flex items-center gap-2">
              {foodSplitEntries.length > 0 ? (
                <span className="rounded-full bg-[#DCEEE1] px-2 py-0.5 text-[10px] font-semibold text-[#141413]">
                  {foodSplitEntries.length} active
                </span>
              ) : null}
              <ChevronRight
                className={`h-4 w-4 text-[#141413] transition-transform ${
                  dinnerSplitsOpen ? "rotate-90" : ""
                }`}
                aria-hidden="true"
              />
            </span>
          </button>

          {dinnerSplitsOpen ? (
            <div className="bg-[#FAF8F5] py-3">
              {foodSplitEntries.length === 0 ? (
                <div className="rounded-xl border border-[#E5DDD0] bg-white p-3 text-xs text-[#6B655D]">
                  No shared dinner boxes yet. Join a cooking or dinner meetup in{" "}
                  <Link href="/matches" className="font-semibold text-[#141413] underline">
                    Matches
                  </Link>{" "}
                  to split a HelloFresh box or ingredients with your housemates.
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {foodSplitEntries.map(({ meetup }) => {
                    const kit = meetup.dinnerKit;
                    const joinedIds = new Set(
                      participants
                        .filter(
                          (p) =>
                            p.meetupId === meetup.id &&
                            p.status === "joined",
                        )
                        .map((p) => p.memberId),
                    );
                    const joinedCrew = members.filter((m) => joinedIds.has(m.id));
                    const logistics = kit
                      ? computeDinnerKitLogistics(
                          kit,
                          joinedCrew.length > 0 ? joinedCrew : [activeMember],
                          meetup.title,
                        )
                      : null;

                    return (
                      <div
                        key={meetup.id}
                        className="rounded-xl border border-[#E5DDD0] bg-white p-3 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-serif text-sm font-semibold text-[#141413]">
                              {meetup.title}
                            </p>
                            <p className="text-[11px] text-[#6B655D]">
                              {meetup.scheduledLabel} · {meetup.location}
                            </p>
                          </div>
                          {logistics ? (
                            <span className="rounded-full bg-[#DCEEE1] px-2.5 py-0.5 font-semibold text-[#141413]">
                              {logistics.perPersonLabel}
                            </span>
                          ) : null}
                        </div>

                        {kit?.enabled ? (
                          <div className="mt-2.5 space-y-2 border-t border-[#E5DDD0] pt-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="flex items-center gap-1 font-medium text-[#141413]">
                                <UtensilsCrossed
                                  className="h-3.5 w-3.5 text-[#3D5A45]"
                                  aria-hidden="true"
                                />
                                {kit.recipeName} (€{kit.totalBoxEur.toFixed(2)})
                              </span>
                              <div className="flex gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void updateDinnerKit(meetup.id, {
                                      action: "set_mode",
                                      mode: "cohabs_box",
                                    })
                                  }
                                  className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                                    kit.mode === "cohabs_box"
                                      ? "bg-[#141413] text-white"
                                      : "bg-[#F8F1E7] text-[#6B655D]"
                                  }`}
                                >
                                  Split Box
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void updateDinnerKit(meetup.id, {
                                      action: "set_mode",
                                      mode: "bring_items",
                                    })
                                  }
                                  className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                                    kit.mode === "bring_items"
                                      ? "bg-[#141413] text-white"
                                      : "bg-[#F8F1E7] text-[#6B655D]"
                                  }`}
                                >
                                  Bring Items
                                </button>
                              </div>
                            </div>

                            {kit.mode === "bring_items" ? (
                              <div className="flex flex-wrap gap-1.5">
                                {kit.items.map((item) => {
                                  const claimedByMe =
                                    item.claimedByMemberId === activeMember.id;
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
                                      className={`rounded-full border px-2.5 py-1 text-[11px] ${
                                        claimedByMe
                                          ? "border-[#141413] bg-[#DCEEE1] font-semibold text-[#141413]"
                                          : item.claimedByName
                                            ? "border-[#E5DDD0] bg-[#FAF8F5] text-[#6B655D]"
                                            : "border-[#DDD5C9] bg-white text-[#141413]"
                                      }`}
                                    >
                                      {item.name} ({item.qty})
                                      {item.claimedByName
                                        ? ` · ${item.claimedByName}`
                                        : " · Tap to claim"}
                                    </button>
                                  );
                                })}
                              </div>
                            ) : null}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              void updateDinnerKit(meetup.id, {
                                action: "enable",
                                presetKey: "italian_pasta",
                              })
                            }
                            className="mt-2.5 rounded-full border border-[#141413] bg-[#F8F1E7] px-3 py-1 text-[11px] font-semibold text-[#141413]"
                          >
                            + Enable Shared HelloFresh Dinner Box
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : null}

          <button
            type="button"
            onClick={scrollToMatchingPreferences}
            className="flex w-full items-center justify-between py-3 text-left transition hover:bg-black/[0.02]"
          >
            <span className="flex items-center gap-3 font-serif text-base text-[#141413]">
              <Settings className="h-4 w-4" aria-hidden="true" />
              Settings &amp; Matching Preferences
            </span>
            <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Always-Expanded Matching Preferences */}
      <div
        id="matching-preferences"
        className={`flex flex-col gap-4 border-t border-[#E5DDD0] pt-4 transition-all ${
          highlightPrefs
            ? "rounded-xl bg-[#DCEEE1]/25 p-2 ring-2 ring-[#3D5A45]"
            : ""
        }`}
      >
        {/* Active Resident & Presence Card */}
        <section className="rounded-sm border border-[#E5DDD0] bg-white p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-serif text-lg font-medium text-[#141413]">
                Weekly Status &amp; Dietary Profile
              </h2>
              <p className="text-xs text-[#6B655D]">
                {activeMember.room} · {house.name}
              </p>
            </div>

            <Link
              href="/login?switch=1"
              className="cohabs-outline-pill shrink-0 px-3 py-1.5 text-xs"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
              Switch user
            </Link>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 rounded-sm bg-[#F8F1E7] p-3">
            <div className="flex items-center gap-2 text-xs">
              {activeMember.isAwayThisWeek ? (
                <Plane className="h-4 w-4 text-[#E46747]" aria-hidden="true" />
              ) : (
                <Home className="h-4 w-4 text-[#2E4A3E]" aria-hidden="true" />
              )}
              <span className="font-medium text-[#141413]">
                {activeMember.isAwayThisWeek
                  ? "Away this week (paused from Meetups)"
                  : `In ${house.city} this week (open to Meetups)`}
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                void updateProfile({
                  isAwayThisWeek: !activeMember.isAwayThisWeek,
                })
              }
              className="cohabs-outline-pill shrink-0 bg-white px-3 py-1 text-xs"
            >
              Toggle
            </button>
          </div>

          <div className="mt-2.5 flex flex-col gap-2 rounded-sm bg-[#F8F1E7] p-3">
            <div className="flex items-center gap-2 text-xs">
              {activeScopes.includes("global_virtual") ? (
                <Video className="h-4 w-4 text-[#2E4A3E]" aria-hidden="true" />
              ) : activeScopes.includes("city") ? (
                <Globe className="h-4 w-4 text-[#2E4A3E]" aria-hidden="true" />
              ) : (
                <Home className="h-4 w-4 text-[#2E4A3E]" aria-hidden="true" />
              )}
              <span className="font-medium text-[#141413]">
                Matching Social Scope (select one or more)
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "house_only", label: "My House" },
                  { id: "city", label: `All ${house.city}` },
                  { id: "global_virtual", label: "Virtual" },
                ] as { id: SocialScope; label: string }[]
              ).map((opt) => {
                const active = activeScopes.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleSocialScope(opt.id)}
                    className={`px-2 py-1.5 text-[11px] transition ${
                      active
                        ? "cohabs-filter-pill-active"
                        : "cohabs-filter-pill bg-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B655D]">
              Dietary Adaptation (for Shared Dinner Kits)
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {DIETARY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => void updateProfile({ dietary: opt.id })}
                  className={`px-3 py-1 text-xs ${
                    activeMember.dietary === opt.id
                      ? "cohabs-filter-pill-active"
                      : "cohabs-filter-pill"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Interests & Want to Try (with emojis) */}
        <section className="rounded-sm border border-[#E5DDD0] bg-white p-4">
          <h2 className="font-serif text-lg font-medium text-[#141413]">
            My Interests
          </h2>
          <p className="mt-0.5 text-xs text-[#6B655D]">
            Tap to toggle what you already enjoy doing with housemates.
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {INTEREST_OPTIONS.map((tag) => {
              const active = activeMember.interests.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleInterest(tag)}
                  className={`px-3 py-1 text-xs ${
                    active ? "cohabs-filter-pill-active" : "cohabs-filter-pill"
                  }`}
                >
                  {formatInterestLabel(tag)}
                </button>
              );
            })}
          </div>

          <h2 className="mt-4 font-serif text-lg font-medium text-[#141413]">
            Want to Try or Learn
          </h2>
          <p className="mt-0.5 text-xs text-[#6B655D]">
            Alfred pairs beginners together so nobody feels intimidated.
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {WANT_TO_TRY_OPTIONS.map((tag) => {
              const active = activeMember.wantToTry.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleWantToTry(tag)}
                  className={`rounded-full px-3 py-1 font-serif text-xs transition ${
                    active
                      ? "bg-[#C2E5CE] font-semibold text-[#141413]"
                      : "border border-[#DDD5C9] bg-[#F8F1E7] text-[#141413]"
                  }`}
                >
                  {formatWantToTryLabel(tag)}
                </button>
              );
            })}
          </div>
        </section>

        {/* Weekly Availability Slots, Preferred Time Window & Group Size */}
        <section className="rounded-sm border border-[#E5DDD0] bg-white p-4">
          <h2 className="font-serif text-lg font-medium text-[#141413]">
            Weekly Availability Slots
          </h2>
          <p className="mt-0.5 text-xs text-[#6B655D]">
            Pick when you are usually free — Alfred only suggests overlapping
            times.
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {AVAILABILITY_SLOTS.map((slot) => {
              const selected = activeMember.availability.includes(slot.id);
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => toggleSlot(slot.id)}
                  className={`flex items-center justify-between rounded-sm border px-3 py-2 text-left text-xs font-medium transition ${
                    selected
                      ? "border-[#141413] bg-[#DCEEE1] text-[#141413]"
                      : "border-[#E5DDD0] bg-[#F8F1E7] text-[#6B655D] hover:text-[#141413]"
                  }`}
                >
                  <span className="truncate">{slot.shortLabel}</span>
                  {selected ? (
                    <Check
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[#E5DDD0] bg-[#FAF8F5] p-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#141413]">
              <Clock className="h-3.5 w-3.5 text-[#3D5A45]" aria-hidden="true" />
              Preferred Exact Window
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="time"
                value={prefStartDraft}
                onChange={(e) =>
                  handlePreferredWindowChange(e.target.value, prefEndDraft)
                }
                aria-label="Preferred meetup start time"
                className="h-8 rounded-sm border border-[#DDD5C9] bg-white px-2 text-xs"
              />
              <span className="text-xs text-[#6B655D]">to</span>
              <input
                type="time"
                value={prefEndDraft}
                onChange={(e) =>
                  handlePreferredWindowChange(prefStartDraft, e.target.value)
                }
                aria-label="Preferred meetup end time"
                className="h-8 rounded-sm border border-[#DDD5C9] bg-white px-2 text-xs"
              />
            </div>
          </div>

          <h2 className="mt-4 font-serif text-lg font-medium text-[#141413]">
            Preferred Group Size
          </h2>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {GROUP_SIZE_OPTIONS.map((opt) => {
              const selected = activeMember.groupSizePref === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => void updateProfile({ groupSizePref: opt.id })}
                  className={`rounded-sm border p-2.5 text-left transition ${
                    selected
                      ? "border-[#141413] bg-[#D9DFEA] text-[#141413]"
                      : "border-[#E5DDD0] bg-[#F8F1E7] text-[#6B655D]"
                  }`}
                >
                  <p className="font-serif text-xs font-semibold">{opt.label}</p>
                  <p className="text-[10px] opacity-80">{opt.hint}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Notification Guardrails (In-App Matching Always Unlimited Unless Paused) */}
        <section className="rounded-sm border border-[#E5DDD0] bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#141413]" aria-hidden="true" />
              <h2 className="font-serif text-lg font-medium text-[#141413]">
                Notification Guardrails
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              className="cohabs-outline-pill bg-[#FAF8F5] px-3 py-1 text-[11px]"
            >
              Preview Summary / Test Push
            </button>
          </div>
          <p className="mt-0.5 text-xs text-[#6B655D]">
            In-app matching is always unlimited unless paused. Caps and quiet
            hours only control push &amp; summary notifications.
          </p>

          <div className="mt-3 flex items-center justify-between gap-3 rounded-sm bg-[#F8F1E7] p-3">
            <div>
              <p className="text-xs font-semibold text-[#141413]">
                Pause / Snooze Alfred Meetups
              </p>
              <p className="text-[11px] text-[#6B655D]">
                Temporarily pause new meetup prompts while keeping existing
                group chats.
              </p>
            </div>
            <Switch
              checked={Boolean(activeMember.suggestionsPaused)}
              onCheckedChange={(checked) =>
                void updateProfile({ suggestionsPaused: checked })
              }
              aria-label="Pause or snooze Alfred Meetups"
            />
          </div>

          <div className="mt-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B655D]">
              Push &amp; Summary Notifications per Week
            </p>
            <div className="mt-1.5 flex gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() =>
                    void updateProfile({ weeklyNotificationCap: n })
                  }
                  className={`h-8 flex-1 rounded-sm border text-xs font-semibold ${
                    (activeMember.weeklyNotificationCap ?? 3) === n
                      ? "border-[#141413] bg-[#3D5A45] text-white"
                      : "border-[#DDD5C9] bg-[#FAF8F5] text-[#141413]"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B655D]">
              Delivery Mode
            </p>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "instant", label: "Instant Push" },
                  { id: "batched_digest", label: "Daily / Weekly Summary" },
                  { id: "in_app_only", label: "In-App Only" },
                ] as { id: NotificationDelivery; label: string }[]
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() =>
                    void updateProfile({ notificationDelivery: mode.id })
                  }
                  className={`rounded-sm border px-2 py-1.5 text-[11px] font-medium ${
                    (activeMember.notificationDelivery ?? "batched_digest") ===
                    mode.id
                      ? "border-[#141413] bg-[#D9DFEA] font-semibold text-[#141413]"
                      : "border-[#DDD5C9] bg-[#FAF8F5] text-[#6B655D]"
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
            {(activeMember.notificationDelivery ?? "batched_digest") ===
            "batched_digest" ? (
              <p className="mt-1.5 text-[11px] text-[#6B655D]">
                Get all your match updates in one summary instead of separate
                alerts.
              </p>
            ) : null}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[#E5DDD0] bg-[#FAF8F5] p-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#141413]">
              <Clock className="h-3.5 w-3.5 text-[#3D5A45]" aria-hidden="true" />
              Quiet Hours
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="time"
                value={quietStartDraft}
                onChange={(e) => {
                  setQuietStartDraft(e.target.value);
                  if (/^\d{2}:\d{2}$/.test(e.target.value)) {
                    void updateProfile({ quietHoursStart: e.target.value });
                  }
                }}
                aria-label="Quiet hours start"
                className="h-8 rounded-sm border border-[#DDD5C9] bg-white px-2 text-xs"
              />
              <span className="text-xs text-[#6B655D]">to</span>
              <input
                type="time"
                value={quietEndDraft}
                onChange={(e) => {
                  setQuietEndDraft(e.target.value);
                  if (/^\d{2}:\d{2}$/.test(e.target.value)) {
                    void updateProfile({ quietHoursEnd: e.target.value });
                  }
                }}
                aria-label="Quiet hours end"
                className="h-8 rounded-sm border border-[#DDD5C9] bg-white px-2 text-xs"
              />
            </div>
          </div>
        </section>

        {/* Read-Only Assigned Cohabs House (Admin-Managed Transfers) */}
        <section className="rounded-sm border border-[#E5DDD0] bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#141413]" aria-hidden="true" />
              <h2 className="font-serif text-lg font-medium text-[#141413]">
                Your Cohabs House
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EFEAE2] px-2.5 py-0.5 text-[10px] font-semibold text-[#6B655D]">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Admin assigned
            </span>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-3 rounded-sm border border-[#E5DDD0] bg-[#FAF8F5] p-3">
            <div>
              <p className="font-serif text-sm font-semibold text-[#141413]">
                {house.name}
              </p>
              <p className="text-xs text-[#6B655D]">
                {house.neighborhood}, {house.city} · {activeMember.room}
              </p>
            </div>
            {currentUser.role === "admin" ? (
              <Link
                href="/admin"
                className="cohabs-outline-pill shrink-0 bg-white px-3 py-1.5 text-xs"
              >
                Manage in Admin
              </Link>
            ) : null}
          </div>
          <p className="mt-2 text-[11px] text-[#6B655D]">
            House transfers are managed by Cohabs Community Admins. Contact
            support in{" "}
            <Link href="/feed" className="font-semibold text-[#141413] underline">
              House Feed
            </Link>{" "}
            if you move residences.
          </p>
        </section>
      </div>
    </div>
  );
}
