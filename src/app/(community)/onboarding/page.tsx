"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  MapPin,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useCommunity } from "@/components/community-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  AVAILABILITY_SLOTS,
  BUDGET_OPTIONS,
  INTEREST_OPTIONS,
  WANT_TO_TRY_OPTIONS,
  formatInterestLabel,
  formatWantToTryLabel,
  type AvailabilitySlot,
  type BudgetPref,
  type DietaryTag,
} from "@/lib/community-types";
import {
  formatEstimatedCostLabel,
  formatScheduledWithDate,
} from "@/lib/matcher";

const POPULAR_INTEREST_IDS = new Set([
  "Coffee",
  "Cooking",
  "Running",
  "Books",
  "Travel",
]);
const ORDERED_INTERESTS = [
  ...INTEREST_OPTIONS.filter((t) => POPULAR_INTEREST_IDS.has(t)),
  ...INTEREST_OPTIONS.filter((t) => !POPULAR_INTEREST_IDS.has(t)),
];

const POPULAR_TRY_IDS = new Set(["Padel", "Language Exchange", "Run Club 5K"]);
const ORDERED_TRY_OPTIONS = [
  ...WANT_TO_TRY_OPTIONS.filter((t) => POPULAR_TRY_IDS.has(t)),
  ...WANT_TO_TRY_OPTIONS.filter((t) => !POPULAR_TRY_IDS.has(t)),
];

const DIETARY_CHOICES: { id: DietaryTag; label: string }[] = [
  { id: "none", label: "No restriction" },
  { id: "vegetarian", label: "Vegetarian" },
  { id: "vegan", label: "Vegan" },
  { id: "pescetarian", label: "Pescetarian" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const {
    house,
    activeMember,
    matchedMeetups,
    isMatching,
    updateProfile,
    runMatchmaker,
    respondMeetup,
  } = useCommunity();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  // Nothing pre-selected on Steps 1 & 2 (Tali p. 8 / Adriaan p. 11)
  const [interests, setInterests] = useState<string[]>([]);
  const [wantToTry, setWantToTry] = useState<string[]>([]);
  const [availability, setAvailability] = useState<AvailabilitySlot[]>([]);
  const [showAdjustTimes, setShowAdjustTimes] = useState(false);
  const [startTime, setStartTime] = useState(
    activeMember.preferredTimeWindow?.split("-")[0] ?? "18:00",
  );
  const [endTime, setEndTime] = useState(
    activeMember.preferredTimeWindow?.split("-")[1] ?? "22:00",
  );
  const [dietary, setDietary] = useState<DietaryTag>(
    activeMember.dietary ?? "none",
  );
  const [budgetPref, setBudgetPref] = useState<BudgetPref>(
    activeMember.budgetPref ?? "any",
  );
  const [generating, setGenerating] = useState(false);

  const progressPct = step * 25;

  function toggleInterest(tag: string) {
    setInterests((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  }

  function toggleWantToTry(tag: string) {
    setWantToTry((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  }

  function toggleSlot(slot: AvailabilitySlot) {
    setAvailability((prev) =>
      prev.includes(slot)
        ? prev.filter((item) => item !== slot)
        : [...prev, slot],
    );
  }

  async function handleFinishSetup() {
    setGenerating(true);
    setStep(4);
    try {
      const nextInterests =
        interests.length > 0 ? interests : ["Coffee", "Running"];
      const nextTry = wantToTry;
      const nextAvail: AvailabilitySlot[] =
        availability.length > 0 ? availability : ["sat_aft"];
      const timeWindow = `${startTime}-${endTime}`;
      await updateProfile({
        interests: nextInterests,
        wantToTry: nextTry,
        availability: nextAvail,
        preferredTimeWindow: timeWindow,
        dietary,
        budgetPref,
        optedInThisWeekend: true,
      });
      await runMatchmaker({
        preferredTimeWindow: timeWindow,
        budgetPref,
        dietary,
        wantToTry: nextTry,
      });
    } finally {
      setGenerating(false);
    }
  }

  const topSuggestions = useMemo(() => {
    const clean = matchedMeetups.filter((entry) => entry.myStatus !== "declined");
    const highFit = clean.filter((entry) => entry.score >= 60);
    return (highFit.length > 0 ? highFit : clean).slice(0, 3);
  }, [matchedMeetups]);

  return (
    <div className="flex flex-col gap-5 py-2">
      <header className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <Badge tone="live">
            Welcome to {house.name} · Step {step} of 4
          </Badge>
          <button
            type="button"
            onClick={() => router.push("/feed")}
            className="text-xs text-[#6B655D] underline hover:text-[#141413]"
          >
            Skip for now
          </button>
        </div>
        <Progress value={progressPct} />
      </header>

      {step === 1 ? (
        <Card className="bg-white p-5">
          <h1 className="font-serif text-2xl font-normal text-[#141413]">
            What do you enjoy doing?
          </h1>
          <p className="text-xs text-[#5E5A54]">
            Step 1 of 4 · Pick your interests so Alfred can connect you with
            like-minded housemates &amp; neighbors.
          </p>

          <div className="flex flex-wrap gap-2">
            {ORDERED_INTERESTS.map((tag) => {
              const selected = interests.includes(tag);
              const isPopular = POPULAR_INTEREST_IDS.has(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleInterest(tag)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs transition ${
                    selected
                      ? "cohabs-filter-pill-active font-semibold"
                      : "cohabs-filter-pill bg-[#FAF8F5]"
                  }`}
                >
                  <span>{formatInterestLabel(tag)}</span>
                  {isPopular ? (
                    <span className="rounded-full bg-[#DCEEE1] px-1.5 py-0.5 text-[9px] font-semibold text-[#2E4A3E]">
                      Popular
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="mt-2 flex justify-end">
            <Button
              variant="highlight"
              disabled={interests.length === 0}
              onClick={() => setStep(2)}
              className="h-11 w-full"
            >
              Next: Something New to Try
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </Card>
      ) : null}

      {step === 2 ? (
        <Card className="bg-white p-5">
          <h1 className="font-serif text-2xl font-normal text-[#141413]">
            Anything you&apos;d like to try?
          </h1>
          <p className="text-xs text-[#5E5A54]">
            Step 2 of 4 · Optional — Alfred pairs curious beginners together so
            no one feels awkward trying something new.
          </p>

          <div className="flex flex-wrap gap-2">
            {ORDERED_TRY_OPTIONS.map((tag) => {
              const selected = wantToTry.includes(tag);
              const isPopular = POPULAR_TRY_IDS.has(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleWantToTry(tag)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs transition ${
                    selected
                      ? "bg-[#C2E5CE] font-semibold text-[#141413] ring-1 ring-[#141413]"
                      : "border border-[#DDD5C9] bg-[#FAF8F5] text-[#141413]"
                  }`}
                >
                  <span>{formatWantToTryLabel(tag)}</span>
                  {isPopular ? (
                    <span className="rounded-full bg-[#D9DFEA] px-1.5 py-0.5 text-[9px] font-semibold text-[#141413]">
                      Popular
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => setStep(1)}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </Button>
            <Button variant="highlight" onClick={() => setStep(3)}>
              Next: Preferences
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </Card>
      ) : null}

      {step === 3 ? (
        <Card className="bg-white p-5">
          <h1 className="font-serif text-2xl font-normal text-[#141413]">
            Your time, diet &amp; budget
          </h1>
          <p className="text-xs text-[#5E5A54]">
            Step 3 of 4 · Select open slots and meetup preferences so every
            match fits seamlessly.
          </p>

          {/* Slots-Only Grid */}
          <div className="grid grid-cols-2 gap-2">
            {AVAILABILITY_SLOTS.map((slot) => {
              const selected = availability.includes(slot.id);
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => toggleSlot(slot.id)}
                  className={`flex items-center justify-between rounded-sm border px-3 py-2 text-left text-xs transition ${
                    selected
                      ? "border-[#141413] bg-[#DCEEE1] font-semibold text-[#141413]"
                      : "border-[#E5DDD0] bg-[#FAF8F5] text-[#5E5A54]"
                  }`}
                >
                  <span>{slot.shortLabel}</span>
                  {selected ? (
                    <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Expandable Adjust times */}
          <div className="rounded-sm border border-[#E5DDD0] bg-[#FAF8F5] px-3 py-2">
            <button
              type="button"
              onClick={() => setShowAdjustTimes((v) => !v)}
              className="flex w-full items-center justify-between text-xs font-medium text-[#141413]"
            >
              <span>Adjust times ({startTime}–{endTime})</span>
              <ChevronDown
                className={`h-4 w-4 transition ${showAdjustTimes ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </button>
            {showAdjustTimes ? (
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1 text-[11px] text-[#5E5A54]">
                  From
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="h-9 rounded-sm border border-[#DDD5C9] bg-white px-2 text-xs text-[#141413]"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[11px] text-[#5E5A54]">
                  Until
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="h-9 rounded-sm border border-[#DDD5C9] bg-white px-2 text-xs text-[#141413]"
                  />
                </label>
              </div>
            ) : null}
          </div>

          {/* Budget Preference (One Tap) */}
          <div className="flex flex-col gap-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5E5A54]">
              Budget per meetup
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {BUDGET_OPTIONS.map((opt) => {
                const selected = budgetPref === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setBudgetPref(opt.id)}
                    className={`rounded-full border px-2 py-2 text-xs transition ${
                      selected
                        ? "border-[#141413] bg-[#BDD1FF] font-semibold text-[#141413]"
                        : "border-[#DDD5C9] bg-[#FAF8F5] text-[#5E5A54]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dietary Preference */}
          <div className="flex flex-col gap-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5E5A54]">
              Dietary preference (for Cooking &amp; dinners)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DIETARY_CHOICES.map((opt) => {
                const selected = dietary === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDietary(opt.id)}
                    className={`rounded-full border px-3 py-1.5 text-xs transition ${
                      selected
                        ? "border-[#141413] bg-[#EFE2C4] font-semibold text-[#141413]"
                        : "border-[#DDD5C9] bg-[#FAF8F5] text-[#5E5A54]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => setStep(2)}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </Button>
            <Button
              variant="highlight"
              disabled={availability.length === 0}
              onClick={() => void handleFinishSetup()}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Find My Meetups
            </Button>
          </div>
        </Card>
      ) : null}

      {step === 4 ? (
        <Card className="bg-white p-5">
          <div className="flex items-center gap-2">
            <Badge tone="success">Profile Ready</Badge>
            <span className="text-xs text-[#5E5A54]">{house.name}</span>
          </div>
          <h1 className="font-serif text-2xl font-normal text-[#141413]">
            Alfred&apos;s First Meetup Picks for You
          </h1>
          <p className="text-xs text-[#5E5A54]">
            {generating || isMatching
              ? "Alfred is matching your interests & free times with nearby neighbors..."
              : "Tap I'm in! on any meetup below, or jump straight into Community."}
          </p>

          {generating || isMatching ? (
            <div className="flex flex-col gap-2">
              <div className="h-24 animate-pulse rounded-sm border border-[#E5DDD0] bg-[#FAF8F5]" />
              <div className="h-24 animate-pulse rounded-sm border border-[#E5DDD0] bg-[#FAF8F5]" />
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {topSuggestions.map((entry) => {
                const joined = entry.myStatus === "joined";
                const costLabel = formatEstimatedCostLabel(entry.estimatedCostEur);
                const whenLabel = formatScheduledWithDate(
                  entry.meetup.scheduledLabel,
                  entry.meetup.timeSlot,
                );
                return (
                  <div
                    key={entry.meetup.id}
                    className="rounded-sm border border-[#E5DDD0] bg-[#FAF8F5] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-serif text-base font-medium text-[#141413]">
                          {entry.meetup.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#5E5A54]">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3 text-[#C85A32]" />
                            {whenLabel}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-[#3D5A45]" />
                            {entry.meetup.location}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {entry.joinedCount}/{entry.meetup.maxParticipants} going
                          </span>
                          <span className="rounded-full bg-white px-2 py-0.5 font-semibold text-[#141413] ring-1 ring-[#DDD5C9]">
                            {costLabel}
                          </span>
                        </div>
                      </div>
                      {entry.score >= 60 ? (
                        <Badge tone="info">{entry.score}% match</Badge>
                      ) : null}
                    </div>
                    <div className="mt-2.5 flex items-center gap-2">
                      {joined ? (
                        <Link
                          href={`/meetups?tab=meetups&focus=${encodeURIComponent(entry.meetup.id)}`}
                          className="cohabs-filter-pill-active inline-flex h-8 items-center gap-1 px-3 text-xs"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Going · Open Chat
                        </Link>
                      ) : (
                        <Button
                          size="sm"
                          variant="highlight"
                          onClick={() =>
                            void respondMeetup(entry.meetup.id, "join")
                          }
                        >
                          I&apos;m in!
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-2 grid grid-cols-2 gap-2">
            <Link
              href="/matches"
              className="cohabs-cta-pill inline-flex h-11 items-center justify-center gap-1.5 px-4 text-xs"
            >
              Browse All Meetups
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/feed"
              className="cohabs-outline-pill inline-flex h-11 items-center justify-center bg-white px-4 text-xs"
            >
              Go to Feed
            </Link>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
