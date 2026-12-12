"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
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
  INTEREST_OPTIONS,
  WANT_TO_TRY_OPTIONS,
  formatInterestLabel,
  formatWantToTryLabel,
  type AvailabilitySlot,
} from "@/lib/community-types";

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
  const [interests, setInterests] = useState<string[]>(() =>
    activeMember.interests.length > 0
      ? [...activeMember.interests]
      : ["Cooking", "Coffee", "Running"],
  );
  const [wantToTry, setWantToTry] = useState<string[]>(() =>
    activeMember.wantToTry.length > 0
      ? [...activeMember.wantToTry]
      : ["Padel", "Sourdough Baking"],
  );
  const [availability, setAvailability] = useState<AvailabilitySlot[]>(() =>
    activeMember.availability.length > 0
      ? [...activeMember.availability]
      : ["fri_eve", "sat_morn", "sun_aft"],
  );
  const [startTime, setStartTime] = useState(
    activeMember.preferredTimeWindow?.split("-")[0] ?? "18:00",
  );
  const [endTime, setEndTime] = useState(
    activeMember.preferredTimeWindow?.split("-")[1] ?? "22:00",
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
      await updateProfile({
        interests: interests.length > 0 ? interests : ["Coffee", "Running"],
        wantToTry: wantToTry.length > 0 ? wantToTry : ["Padel"],
        availability: availability.length > 0 ? availability : ["sat_aft"],
        preferredTimeWindow: `${startTime}-${endTime}`,
        optedInThisWeekend: true,
      });
      await runMatchmaker({
        preferredTimeWindow: `${startTime}-${endTime}`,
      });
    } finally {
      setGenerating(false);
    }
  }

  const topSuggestions = useMemo(
    () =>
      matchedMeetups
        .filter((entry) => entry.myStatus !== "declined")
        .slice(0, 3),
    [matchedMeetups],
  );

  return (
    <div className="flex flex-col gap-5 py-2">
      <header className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <Badge tone="live">
            Welcome to {house.name} · Step {step} of 4
          </Badge>
          <button
            type="button"
            onClick={() => router.push("/matches")}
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
            Step 1 of 4 · Pick your current interests so Alfred can connect you
            with like-minded housemates &amp; neighbors.
          </p>

          <div className="flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((tag) => {
              const selected = interests.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleInterest(tag)}
                  className={`rounded-full px-3.5 py-2 text-xs transition ${
                    selected
                      ? "cohabs-filter-pill-active font-semibold"
                      : "cohabs-filter-pill bg-[#FAF8F5]"
                  }`}
                >
                  {formatInterestLabel(tag)}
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
            Step 2 of 4 · Alfred pairs curious beginners together so no one feels
            awkward trying something new.
          </p>

          <div className="flex flex-wrap gap-2">
            {WANT_TO_TRY_OPTIONS.map((tag) => {
              const selected = wantToTry.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleWantToTry(tag)}
                  className={`rounded-full px-3.5 py-2 text-xs transition ${
                    selected
                      ? "bg-[#C2E5CE] font-semibold text-[#141413] ring-1 ring-[#141413]"
                      : "border border-[#DDD5C9] bg-[#FAF8F5] text-[#141413]"
                  }`}
                >
                  {formatWantToTryLabel(tag)}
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
              Next: Availability
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </Card>
      ) : null}

      {step === 3 ? (
        <Card className="bg-white p-5">
          <h1 className="font-serif text-2xl font-normal text-[#141413]">
            When are you usually free?
          </h1>
          <p className="text-xs text-[#5E5A54]">
            Step 3 of 4 · Select your typical open times so we only propose
            plans when you can make it.
          </p>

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

          <div className="rounded-sm border border-[#E5DDD0] bg-[#FAF8F5] p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5E5A54]">
              Preferred Time Window
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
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
              : "Tap I'm in on any meetup below, or jump straight into the Community tab."}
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
                            {entry.meetup.scheduledLabel}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-[#3D5A45]" />
                            {entry.meetup.location}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {entry.joinedCount}/{entry.meetup.maxParticipants} going
                          </span>
                        </div>
                      </div>
                      <Badge tone="info">{entry.score}% match</Badge>
                    </div>
                    <div className="mt-2.5 flex items-center gap-2">
                      {joined ? (
                        <Link
                          href="/meetups"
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
