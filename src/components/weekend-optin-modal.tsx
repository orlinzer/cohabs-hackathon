"use client";

import { Check, Globe, Home, Loader2, Sparkles, Users, Video, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useCommunity } from "@/components/community-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getCityClubs } from "@/lib/cohabs-app-data";
import {
  BUDGET_OPTIONS,
  INTEREST_OPTIONS,
  WANT_TO_TRY_OPTIONS,
  formatInterestLabel,
  formatWantToTryLabel,
  type AvailabilitySlot,
  type BudgetPref,
  type DietaryTag,
  type GroupSizePref,
  type SocialScope,
} from "@/lib/community-types";

const DAY_TO_SLOTS: { id: string; label: string; slot: AvailabilitySlot }[] = [
  { id: "mon", label: "Mon", slot: "weekday_morn" },
  { id: "tue", label: "Tue", slot: "lunch_break" },
  { id: "wed", label: "Wed", slot: "weekday_eve" },
  { id: "thu", label: "Thu", slot: "lunch_break" },
  { id: "fri", label: "Fri", slot: "fri_eve" },
  { id: "sat", label: "Sat", slot: "sat_aft" },
  { id: "sun", label: "Sun", slot: "sun_aft" },
];

const GROUP_SIZE_OPTIONS: { id: GroupSizePref; label: string }[] = [
  { id: "buddy", label: "2–3 Cozy" },
  { id: "small", label: "3–5 Small" },
  { id: "group", label: "6–8 Social" },
  { id: "any", label: "Any size" },
];

const DIETARY_OPTIONS: { id: DietaryTag; label: string }[] = [
  { id: "none", label: "No restriction" },
  { id: "vegetarian", label: "Vegetarian" },
  { id: "vegan", label: "Vegan" },
  { id: "pescetarian", label: "Pescetarian" },
];

export function WeekendOptInModal() {
  const router = useRouter();
  const {
    house,
    activeMember,
    isWeekendModalOpen,
    setWeekendModalOpen,
    updateProfile,
    runMatchmaker,
    isMatching,
  } = useCommunity();

  const cityClubs = useMemo(() => getCityClubs(house.city), [house.city]);

  const [selectedInterests, setSelectedInterests] = useState<string[]>(() => [
    ...activeMember.interests,
  ]);
  const [selectedWantToTry, setSelectedWantToTry] = useState<string[]>(() => [
    ...activeMember.wantToTry,
  ]);
  const [selectedClubs, setSelectedClubs] = useState<string[]>(() => [
    ...(activeMember.clubNames ?? []),
  ]);
  const [selectedDays, setSelectedDays] = useState<string[]>(() => {
    const avail = activeMember.availability;
    const initial = DAY_TO_SLOTS.filter((d) => avail.includes(d.slot)).map(
      (d) => d.id,
    );
    return initial.length > 0 ? initial : ["fri", "sat"];
  });
  const [startTime, setStartTime] = useState(
    activeMember.preferredTimeWindow?.split("-")[0] ?? "18:00",
  );
  const [endTime, setEndTime] = useState(
    activeMember.preferredTimeWindow?.split("-")[1] ?? "22:00",
  );
  const [selectedScopes, setSelectedScopes] = useState<SocialScope[]>(() =>
    Array.isArray(activeMember.socialScopes) &&
    activeMember.socialScopes.length > 0
      ? [...activeMember.socialScopes]
      : [activeMember.socialScope ?? "city"],
  );
  const [selectedGroupSizes, setSelectedGroupSizes] = useState<GroupSizePref[]>(() =>
    Array.isArray(activeMember.groupSizePrefs) &&
    activeMember.groupSizePrefs.length > 0
      ? [...activeMember.groupSizePrefs]
      : [activeMember.groupSizePref ?? "small"],
  );
  const [budgetPref, setBudgetPref] = useState<BudgetPref>(
    activeMember.budgetPref ?? "any",
  );
  const [dietary, setDietary] = useState<DietaryTag>(
    activeMember.dietary ?? "none",
  );
  const [moodNote, setMoodNote] = useState(activeMember.weekendNote || "");
  const [submitting, setSubmitting] = useState(false);

  if (!isWeekendModalOpen) {
    return null;
  }

  function toggleInterest(tag: string) {
    setSelectedInterests((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  }

  function toggleWantToTry(tag: string) {
    setSelectedWantToTry((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  }

  function toggleGroupSize(sizeId: GroupSizePref) {
    setSelectedGroupSizes((prev) => {
      if (sizeId === "any") {
        return ["any"];
      }
      const withoutAny = prev.filter((s) => s !== "any");
      if (withoutAny.includes(sizeId)) {
        return withoutAny.length > 1
          ? withoutAny.filter((s) => s !== sizeId)
          : withoutAny;
      }
      return [...withoutAny, sizeId];
    });
  }

  function toggleClub(clubName: string) {
    setSelectedClubs((prev) =>
      prev.includes(clubName)
        ? prev.filter((item) => item !== clubName)
        : [...prev, clubName],
    );
  }

  function toggleDay(dayId: string) {
    setSelectedDays((prev) =>
      prev.includes(dayId)
        ? prev.filter((item) => item !== dayId)
        : [...prev, dayId],
    );
  }

  function toggleScope(scopeId: SocialScope) {
    setSelectedScopes((prev) => {
      if (prev.includes(scopeId)) {
        return prev.length > 1 ? prev.filter((s) => s !== scopeId) : prev;
      }
      return [...prev, scopeId];
    });
  }

  async function handleSubmit() {
    setSubmitting(true);
    try {
      const mappedSlots = Array.from(
        new Set(
          selectedDays
            .map((id) => DAY_TO_SLOTS.find((d) => d.id === id)?.slot)
            .filter((s): s is AvailabilitySlot => Boolean(s)),
        ),
      );
      const timeWindow = `${startTime}-${endTime}`;
      const primaryGroupSize = selectedGroupSizes[0] ?? "small";
      await updateProfile({
        interests:
          selectedInterests.length > 0
            ? selectedInterests
            : activeMember.interests,
        wantToTry: selectedWantToTry,
        clubNames: selectedClubs,
        availability:
          mappedSlots.length > 0 ? mappedSlots : activeMember.availability,
        socialScopes: selectedScopes,
        socialScope: selectedScopes[0] ?? "city",
        preferredTimeWindow: timeWindow,
        groupSizePref: primaryGroupSize,
        groupSizePrefs: selectedGroupSizes,
        budgetPref,
        dietary,
        optedInThisWeekend: true,
        weekendNote:
          moodNote.trim() ||
          `Free ${startTime}–${endTime} for a relaxed neighbor meetup`,
      });
      await runMatchmaker({
        adHocVibe: moodNote.trim() || undefined,
        scopes: selectedScopes,
        preferredTimeWindow: timeWindow,
        groupSizePref: primaryGroupSize,
        groupSizePrefs: selectedGroupSizes,
        budgetPref,
        dietary,
        wantToTry: selectedWantToTry,
      });
      setWeekendModalOpen(false);
      router.push("/matches#matched-meetups");
      if (typeof document !== "undefined") {
        setTimeout(() => {
          document
            .getElementById("matched-meetups")
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 120);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Plan a meetup with Alfred"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#141413]/50 p-3 backdrop-blur-xs sm:items-center"
    >
      <Card
        corners="diagonal"
        className="max-h-[90vh] w-full max-w-md overflow-y-auto bg-[#FAF8F5] p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <Badge tone="live">Ask Alfred · Meetup Planner</Badge>
            <h2 className="mt-2 font-serif text-2xl leading-tight text-[#141413]">
              Plan a Meetup with Alfred
            </h2>
            <p className="mt-0.5 text-xs text-[#5E5A54]">
              Your profile interests &amp; clubs are pre-filled below. Pick any
              days &amp; exact times that suit you.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setWeekendModalOpen(false)}
            aria-label="Close Alfred meetup planner"
            className="rounded-full border border-[#E5DDD0] bg-white p-1.5 text-[#141413] hover:bg-[#EFEAE2]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* 1. Clear accessible mood input */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="alfred-mood-input"
            className="text-[11px] font-semibold uppercase tracking-wide text-[#5E5A54]"
          >
            1. What are you in the mood for? (Optional)
          </label>
          <input
            id="alfred-mood-input"
            type="text"
            value={moodNote}
            onChange={(e) => setMoodNote(e.target.value)}
            placeholder="e.g. Weeknight dinner, morning 5K, or casual coffee"
            className="h-10 w-full rounded-sm border border-[#DDD5C9] bg-white px-3 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
          />
        </div>

        {/* 2. Pre-populated Interests & Clubs */}
        <div className="flex flex-col gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5E5A54]">
            2. Your Interests &amp; Clubs
          </p>
          <div className="flex flex-wrap gap-1.5">
            {INTEREST_OPTIONS.slice(0, 10).map((tag) => {
              const active = selectedInterests.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleInterest(tag)}
                  className={`rounded-full px-2.5 py-1 text-[11px] transition ${
                    active
                      ? "bg-[#141413] font-semibold text-white"
                      : "border border-[#DDD5C9] bg-white text-[#5E5A54]"
                  }`}
                >
                  {formatInterestLabel(tag)}
                </button>
              );
            })}
          </div>
          <div className="pt-1">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-[#5E5A54]">
              Want to Try or Learn
            </p>
            <div className="flex flex-wrap gap-1.5">
              {WANT_TO_TRY_OPTIONS.map((tag) => {
                const active = selectedWantToTry.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleWantToTry(tag)}
                    className={`rounded-full px-2.5 py-1 text-[11px] transition ${
                      active
                        ? "bg-[#1A65F1] font-semibold text-white"
                        : "border border-[#DDD5C9] bg-white text-[#5E5A54]"
                    }`}
                  >
                    {formatWantToTryLabel(tag)}
                  </button>
                );
              })}
            </div>
          </div>
          {cityClubs.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {cityClubs.slice(0, 5).map((club) => {
                const active = selectedClubs.includes(club.name);
                return (
                  <button
                    key={club.id}
                    type="button"
                    onClick={() => toggleClub(club.name)}
                    className={`rounded-full px-2.5 py-1 text-[11px] transition ${
                      active
                        ? "bg-[#3D5A45] font-semibold text-white"
                        : "border border-[#C5D8CB] bg-[#DCEEE1]/50 text-[#2E4A3E]"
                    }`}
                  >
                    {club.name}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        {/* 3. Multi-select Social Scope */}
        <div className="flex flex-col gap-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5E5A54]">
            3. Who to Match With (Select One or More)
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: "house_only" as const, label: "My House", Icon: Home },
              { id: "city" as const, label: `All ${house.city}`, Icon: Globe },
              { id: "global_virtual" as const, label: "Virtual", Icon: Video },
            ].map(({ id, label, Icon }) => {
              const selected = selectedScopes.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleScope(id)}
                  className={`inline-flex h-9 items-center justify-center gap-1 rounded-sm border text-[11px] font-medium transition ${
                    selected
                      ? "border-[#141413] bg-[#D9DFEA] font-semibold text-[#141413]"
                      : "border-[#DDD5C9] bg-white text-[#5E5A54]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. All 7 Days + Precise Time Window */}
        <div className="flex flex-col gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5E5A54]">
            4. Free Days &amp; Exact Time Window
          </p>
          <div className="grid grid-cols-7 gap-1">
            {DAY_TO_SLOTS.map((day) => {
              const selected = selectedDays.includes(day.id);
              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => toggleDay(day.id)}
                  className={`h-8 rounded-sm border text-[11px] transition ${
                    selected
                      ? "border-[#141413] bg-[#141413] font-semibold text-white"
                      : "border-[#DDD5C9] bg-white text-[#141413]"
                  }`}
                >
                  {day.label}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-[11px] text-[#5E5A54]">
              Start time
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="h-9 rounded-sm border border-[#DDD5C9] bg-white px-2 text-xs text-[#141413]"
              />
            </label>
            <label className="flex flex-col gap-1 text-[11px] text-[#5E5A54]">
              End time
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="h-9 rounded-sm border border-[#DDD5C9] bg-white px-2 text-xs text-[#141413]"
              />
            </label>
          </div>
        </div>

        {/* 5. Flexible Multi-Select Group Sizing */}
        <div className="flex flex-col gap-1.5">
          <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-[#5E5A54]">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            5. Group Size Preference (Select One or More)
          </p>
          <div className="grid grid-cols-4 gap-1.5">
            {GROUP_SIZE_OPTIONS.map((opt) => {
              const active = selectedGroupSizes.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleGroupSize(opt.id)}
                  className={`h-8 rounded-sm border text-[11px] transition ${
                    active
                      ? "border-[#141413] bg-[#DCEEE1] font-semibold text-[#141413]"
                      : "border-[#DDD5C9] bg-white text-[#5E5A54]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 6. Budget & Dietary (food/cooking only) */}
        <div className="flex flex-col gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5E5A54]">
            6. Budget &amp; Dietary
          </p>
          <div className="grid grid-cols-4 gap-1.5">
            {BUDGET_OPTIONS.map((opt) => {
              const active = budgetPref === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBudgetPref(opt.id)}
                  className={`h-8 rounded-sm border text-[11px] transition ${
                    active
                      ? "border-[#141413] bg-[#EFE2C4] font-semibold text-[#141413]"
                      : "border-[#DDD5C9] bg-white text-[#5E5A54]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {DIETARY_OPTIONS.map((opt) => {
              const active = dietary === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDietary(opt.id)}
                  className={`rounded-full px-2.5 py-1 text-[11px] transition ${
                    active
                      ? "bg-[#141413] font-semibold text-white"
                      : "border border-[#DDD5C9] bg-white text-[#5E5A54]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <p className="text-[10px] text-[#6B655D]">
            Dietary only applies to cooking and food meetups.
          </p>
        </div>

        <Button
          variant="highlight"
          disabled={submitting || isMatching || activeMember.isAwayThisWeek}
          onClick={() => void handleSubmit()}
          className="h-11 w-full"
        >
          {submitting || isMatching ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          )}
          {submitting || isMatching
            ? "Finding best meetups..."
            : "Find Matching Meetups"}
          {submitting || isMatching ? null : (
            <Check className="h-4 w-4" aria-hidden="true" />
          )}
        </Button>
      </Card>
    </div>
  );
}
