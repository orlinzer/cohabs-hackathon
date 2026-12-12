"use client";

import {
  ChevronRight,
  ClipboardList,
  Gift,
  Sparkles,
  SprayCan,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  AskAlfredBar,
  CohabsArtwork,
  CohabsDoorButton,
  inferArtworkVariant,
  MemberAvatar,
  PerkLogoBadge,
} from "@/components/cohabs-ui";
import { useCommunity } from "@/components/community-provider";
import { getShortHouseName } from "@/lib/cohabs-app-data";
import {
  getPerkEstimatedCostEur,
  recommendPerksForMember,
} from "@/lib/cohabs-perks";
import type { AvailabilitySlot } from "@/lib/community-types";
import {
  formatEstimatedCostLabel,
  formatScheduledWithDate,
} from "@/lib/matcher";

function deriveTimelineDayBadge(scheduledLabel: string, timeSlot: AvailabilitySlot) {
  const dated = formatScheduledWithDate(scheduledLabel, timeSlot);
  const weekdayMatch = dated.match(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/i);
  const numMatch = dated.match(/\b(\d{1,2})\b/);
  const dayToken = weekdayMatch ? weekdayMatch[1].toUpperCase() : "FRI";
  const num = numMatch ? numMatch[1] : "11";
  const isToday = dayToken === "FRI" && num === "11";
  return {
    top: isToday ? "TODAY" : dayToken,
    num,
    today: isToday,
    formattedSchedule: dated,
  };
}

const WEEK_DAYS = [
  { label: "M", bg: "#FAF8F5", ring: false },
  { label: "T", bg: "#BFE4CA", ring: false },
  { label: "W", bg: "#DCD8F4", ring: false },
  { label: "T", bg: "#FAF8F5", ring: false },
  { label: "F", bg: "#F7C8BA", ring: true },
  { label: "S", bg: "#FAF8F5", ring: false },
  { label: "S", bg: "#DCD8F4", ring: false },
];

const INCIDENT_RATINGS = [
  { id: 1, label: "Very unhappy", bg: "#E46747", mouth: "frown-deep" },
  { id: 2, label: "Unhappy", bg: "#F7C8BA", mouth: "frown" },
  { id: 3, label: "Neutral", bg: "#F5F27E", mouth: "flat" },
  { id: 4, label: "Happy", bg: "#BEE3C8", mouth: "smile" },
  { id: 5, label: "Very happy", bg: "#64C27D", mouth: "smile-big" },
] as const;

function SmileyFace({ mouth }: { mouth: string }) {
  return (
    <svg viewBox="0 0 40 40" className="h-7 w-7 text-[#141413]" fill="none">
      <circle cx="14" cy="15" r="1.8" fill="currentColor" />
      <circle cx="26" cy="15" r="1.8" fill="currentColor" />
      {mouth === "frown-deep" ? (
        <path
          d="M12 27C14 22 26 22 28 27"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      ) : mouth === "frown" ? (
        <path
          d="M14 26C16 23.5 24 23.5 26 26"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      ) : mouth === "flat" ? (
        <path
          d="M13 24H27"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      ) : mouth === "smile" ? (
        <path
          d="M14 22.5C16 26 24 26 26 22.5"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M12 21.5C14.5 27.5 25.5 27.5 28 21.5"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

export default function FeedPage() {
  const router = useRouter();
  const {
    house,
    members,
    activeMember,
    matchedMeetups,
    respondMeetup,
    createMeetup,
    showToast,
  } = useCommunity();

  const [incidentRating, setIncidentRating] = useState<number | null>(null);
  const [heroSlide, setHeroSlide] = useState(0);
  const [launchingPerk, setLaunchingPerk] = useState(false);

  const memberMap = useMemo(
    () => new Map(members.map((m) => [m.id, m])),
    [members],
  );
  const topPerkPick = useMemo(
    () => recommendPerksForMember(activeMember, house.city, 1)[0] ?? null,
    [activeMember, house.city],
  );
  const houseShort = getShortHouseName(house.name);
  const highFitCount = matchedMeetups.filter(
    (entry) => entry.score >= 60 && entry.myStatus !== "declined",
  ).length;
  const spotlightMeetups = matchedMeetups
    .filter((entry) => entry.myStatus !== "declined")
    .slice(0, 3);

  const slides = [
    {
      prefix: "A new home is opening: ",
      italic: "La Cambre 4.",
      suffix: " Doors open in 25 days.",
    },
    {
      prefix: `${houseShort} Weekend Meetups: `,
      italic: `${highFitCount} groups ready.`,
      suffix: " Tap Matches to lock in your plan.",
    },
    {
      prefix: "Explore 22 Partner Perks: ",
      italic: "Padel, Coffee & Culture.",
      suffix: " Turn local offers into effortless group plans.",
    },
  ];
  const currentSlide = slides[heroSlide % slides.length];

  return (
    <div className="flex flex-col gap-5 pb-4">
      {/* Top Ask Alfred + Bell */}
      <AskAlfredBar promptText="Ask Alfred events I'm attending" showBell />

      {/* Announcements */}
      <section>
        <h1 className="text-base font-semibold tracking-tight text-[#141413]">
          Announcements
        </h1>
        <div className="mt-2.5 grid grid-cols-2 gap-3">
          <Link
            href="/matches"
            className="flex min-h-[168px] flex-col justify-between rounded-sm bg-[#B5DFC4] p-3.5 transition hover:brightness-[0.98]"
          >
            <div className="flex items-center justify-between text-xs font-medium text-[#141413]">
              <span>Community</span>
              <span className="inline-flex items-center gap-0.5 rounded-full bg-white/75 px-2 py-0.5 text-[10px] font-semibold">
                <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                {highFitCount} Match
              </span>
            </div>
            <p className="font-serif text-[17px] leading-snug text-[#141413]">
              Fun Things to Do in {house.city} : Weekend Meetups Ready
            </p>
          </Link>

          <Link
            href="/explore?tab=events"
            className="flex min-h-[168px] flex-col justify-between rounded-sm bg-[#B5DFC4] p-3.5 transition hover:brightness-[0.98]"
          >
            <span className="text-xs font-medium text-[#141413]">
              Community
            </span>
            <p className="font-serif text-[17px] leading-snug text-[#141413]">
              24 hours. Prizes worth a couple hundred euros. Who&apos;s taking
              them home?
            </p>
          </Link>
        </div>
      </section>

      {/* Featured Hero Card */}
      <section
        onClick={() => setHeroSlide((prev) => (prev + 1) % slides.length)}
        className="cursor-pointer rounded-sm bg-gradient-to-b from-[#9F958A] via-[#928273] to-[#6F5847] px-5 pt-5 pb-4 text-center text-white shadow-xs transition"
      >
        <p className="text-[11px] font-medium tracking-wide text-white/90">
          Houses
        </p>
        <h2 className="mx-auto mt-3 max-w-[270px] font-serif text-[22px] leading-[1.2] font-normal text-white">
          {currentSlide.prefix}
          <em className="italic">{currentSlide.italic}</em>
          {currentSlide.suffix}
        </h2>

        <div className="mx-auto mt-5 h-44 w-44 overflow-hidden rounded-full border-2 border-white/25 shadow-md">
          <CohabsArtwork variant="living-room" className="h-full w-full" />
        </div>

        <div className="mt-4 flex items-center justify-center gap-1.5">
          {slides.map((_, idx) => (
            <span
              key={idx}
              className={`h-1.5 rounded-full transition-all ${
                idx === heroSlide ? "w-4 bg-white" : "w-1.5 bg-white/50"
              }`}
            />
          ))}
        </div>
      </section>

      {/* Unlock Door Pill CTA */}
      <CohabsDoorButton houseName={house.name} />

      {/* Top Perk-Powered Event Pick For You */}
      {topPerkPick ? (
        <section className="rounded-sm border border-[#E5DDD0] bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCEEE1] px-2.5 py-0.5 text-[10px] font-semibold text-[#141413]">
              <Gift className="h-3 w-3" aria-hidden="true" />
              Perk Event Pick · {topPerkPick.score}% match
            </span>
            <Link
              href="/perks"
              className="font-serif text-xs font-semibold text-[#141413] underline"
            >
              Perks &gt;
            </Link>
          </div>

          <div className="mt-2.5 flex items-center gap-3">
            <PerkLogoBadge perk={topPerkPick.perk} size="md" />
            <div className="min-w-0 flex-1">
              <p className="font-serif text-base leading-snug text-[#141413]">
                {topPerkPick.perk.suggestedMeetup.title}
              </p>
              <p className="text-xs text-[#6B655D]">
                {topPerkPick.perk.name} · {topPerkPick.perk.offerHeadline}
              </p>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              disabled={launchingPerk}
              onClick={async () => {
                setLaunchingPerk(true);
                try {
                  const p = topPerkPick.perk;
                  const tpl = p.suggestedMeetup;
                  const created = await createMeetup({
                    title: tpl.title,
                    activityTag: tpl.activityTag,
                    cohabsCategory: tpl.cohabsCategory,
                    description: `${tpl.description} · Cohabs Perk: ${p.offerHeadline}${p.promoCode ? ` (Code: ${p.promoCode})` : ""}`,
                    timeSlot: tpl.timeSlot,
                    scheduledLabel: formatScheduledWithDate(
                      tpl.scheduledLabel,
                      tpl.timeSlot,
                    ),
                    location: tpl.location,
                    houseId: house.id,
                    minParticipants: tpl.minParticipants,
                    maxParticipants: tpl.maxParticipants,
                    origin: "member_meetup",
                    estimatedCostEur: getPerkEstimatedCostEur(p),
                  });
                  if (created?.id) {
                    router.push(
                      `/meetups?tab=meetups&focus=${encodeURIComponent(created.id)}`,
                    );
                  } else {
                    router.push("/meetups?tab=meetups");
                  }
                } finally {
                  setLaunchingPerk(false);
                }
              }}
              className="cohabs-cta-pill h-9 flex-1 px-3 text-xs"
            >
              {launchingPerk ? "Launching..." : "Launch Perk Meetup"}
            </button>
            <Link
              href={`/perks?perk=${encodeURIComponent(topPerkPick.perk.id)}`}
              className="cohabs-outline-pill h-9 px-3.5 text-xs"
            >
              View Perk
            </Link>
          </div>
        </section>
      ) : null}

      {/* Incident Resolution Check-in Card */}
      <section className="rounded-sm border border-[#EDE6DA] bg-white p-4">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-serif text-[19px] leading-tight font-medium text-[#141413]">
            Are you happy with your last incident resolution?
          </h2>
          <span className="shrink-0 pt-0.5 text-xs text-[#6B655D]">
            8 Dec 2026
          </span>
        </div>
        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#6B655D]">
          <ClipboardList className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Correct check-in inventory photos for room 4
        </p>
        <div className="mt-4 flex items-center justify-between gap-2">
          {INCIDENT_RATINGS.map((item) => {
            const selected = incidentRating === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                onClick={() => {
                  setIncidentRating(item.id);
                  showToast(`Thanks! Feedback recorded: ${item.label}`);
                }}
                style={{ backgroundColor: item.bg }}
                className={`flex h-11 w-11 items-center justify-center rounded-full transition hover:scale-105 ${
                  selected ? "ring-2 ring-[#141413] ring-offset-2" : ""
                }`}
              >
                <SmileyFace mouth={item.mouth} />
              </button>
            );
          })}
        </div>
      </section>

      {/* This week in a glimpse */}
      <section>
        <div className="rounded-sm bg-[#DCEEE1] p-4">
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-serif text-[20px] leading-tight text-[#141413]">
              This week
              <br />
              in a glimpse
            </h2>
            <div className="space-y-1 text-right text-[11px] text-[#141413]">
              <div className="flex items-center justify-end gap-1.5">
                <span>trash</span>
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[#DCD8F4]" />
              </div>
              <div className="flex items-center justify-end gap-1.5">
                <span>event</span>
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[#F7C8BA]" />
              </div>
              <div className="flex items-center justify-end gap-1.5">
                <span>cleaning day</span>
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[#BFE4CA]" />
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1.5">
            {WEEK_DAYS.map((day, idx) => (
              <Link
                key={`${day.label}-${idx}`}
                href="/matches"
                style={{ backgroundColor: day.bg }}
                className={`flex aspect-square items-center justify-center rounded-full font-serif text-sm text-[#141413] transition hover:brightness-95 ${
                  day.ring ? "border-[1.5px] border-[#141413] font-semibold" : ""
                }`}
              >
                {day.label}
              </Link>
            ))}
          </div>
        </div>
        <div className="mt-2 flex items-center justify-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#B5ADA1]" />
          <span className="h-1.5 w-1.5 rounded-full bg-[#141413]" />
          <span className="h-1.5 w-1.5 rounded-full bg-[#B5ADA1]" />
        </div>
      </section>

      {/* Chronological Feed Timeline (Live Meetups + House Operations) */}
      <section className="divide-y divide-[#E5DDD0]">
        {spotlightMeetups.map((entry) => {
          const creator = memberMap.get(entry.meetup.createdByMemberId);
          const dayBadge = deriveTimelineDayBadge(
            entry.meetup.scheduledLabel,
            entry.meetup.timeSlot,
          );
          const joinedCount = entry.joinedMemberIds.length;
          const costLabel = formatEstimatedCostLabel(entry.estimatedCostEur);

          return (
            <div key={entry.meetup.id} className="flex items-start gap-3 py-4">
              <div className="w-10 shrink-0 text-center">
                <p
                  className={`text-[10px] font-semibold uppercase tracking-wide ${
                    dayBadge.today ? "text-[#E46747]" : "text-[#6B655D]"
                  }`}
                >
                  {dayBadge.top}
                </p>
                <p
                  className={`font-serif text-2xl leading-none ${
                    dayBadge.today ? "text-[#E46747]" : "text-[#948D84]"
                  }`}
                >
                  {dayBadge.num}
                </p>
              </div>

              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-sm border border-[#E5DDD0]">
                <CohabsArtwork
                  variant={inferArtworkVariant(
                    `${entry.meetup.title} ${entry.meetup.activityTag}`,
                  )}
                  className="h-full w-full"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={
                      entry.myStatus === "joined"
                        ? `/meetups?tab=meetups&focus=${encodeURIComponent(entry.meetup.id)}`
                        : "/matches"
                    }
                    className="font-serif text-[17px] leading-snug font-medium text-[#141413] hover:underline"
                  >
                    {entry.meetup.title}
                  </Link>
                  {entry.score >= 60 ? (
                    <span className="shrink-0 rounded-full bg-[#DCEEE1] px-2 py-0.5 text-[10px] font-semibold text-[#141413]">
                      {entry.score}% match
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 font-serif text-xs italic text-[#6B655D]">
                  by {creator?.name.split(" ")[0] ?? "Alfred"}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#141413]">
                  <span>
                    {dayBadge.formattedSchedule} · {entry.meetup.location}
                  </span>
                  <span className="rounded-full bg-[#EFEAE2] px-1.5 py-0.5 text-[10px] font-semibold text-[#141413]">
                    {costLabel}
                  </span>
                </div>

                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex -space-x-2">
                      {entry.joinedMemberIds.slice(0, 3).map((mId) => {
                        const m = memberMap.get(mId);
                        return (
                          <MemberAvatar
                            key={mId}
                            id={mId}
                            name={m?.name ?? "Member"}
                            initials={m?.avatarInitials ?? "M"}
                            size="sm"
                            className="ring-2 ring-[#F8F1E7]"
                          />
                        );
                      })}
                    </div>
                    <span className="text-xs text-[#6B655D]">
                      {joinedCount} {joinedCount === 1 ? "attendee" : "attendees"}
                    </span>
                  </div>

                  {entry.myStatus === "joined" ? (
                    <Link
                      href="/meetups"
                      className="inline-flex items-center gap-0.5 rounded-full bg-[#D9DFEA] px-2.5 py-1 font-serif text-xs font-medium text-[#141413]"
                    >
                      Joined
                      <ChevronRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void respondMeetup(entry.meetup.id, "join")}
                      className="cohabs-outline-pill px-3 py-1 text-xs"
                    >
                      Join Meetup
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Cleaning Row */}
        <div className="flex items-center gap-3 py-3.5">
          <div className="w-10 shrink-0" />
          <SprayCan className="h-5 w-5 shrink-0 text-[#141413]" aria-hidden="true" />
          <span className="font-serif text-[17px] text-[#141413]">
            Cleaning · {houseShort}
          </span>
        </div>

        {/* Take Trash Row */}
        <div className="flex items-center gap-3 py-3.5">
          <div className="w-10 shrink-0 text-center">
            <p className="text-[10px] font-semibold uppercase text-[#6B655D]">
              WED
            </p>
            <p className="font-serif text-2xl leading-none text-[#948D84]">9</p>
          </div>
          <Trash2 className="h-5 w-5 shrink-0 text-[#141413]" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-serif text-[17px] text-[#141413]">
                Take trash
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-[#E87A3E]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#F1C43F]" />
                <span className="h-2.5 w-2.5 rounded-full border border-[#D4CCC0] bg-white" />
              </span>
            </div>
            <p className="text-xs text-[#6B655D]">between 5 am and 12 pm</p>
          </div>
        </div>

        {/* Sunday Trash Row */}
        <div className="flex items-center gap-3 py-3.5">
          <div className="w-10 shrink-0 text-center">
            <p className="text-[10px] font-semibold uppercase text-[#6B655D]">
              SUN
            </p>
            <p className="font-serif text-2xl leading-none text-[#E46747]">
              13
            </p>
          </div>
          <Trash2 className="h-5 w-5 shrink-0 text-[#141413]" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-serif text-[17px] text-[#141413]">
                Take trash
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-[#5B8FD9]" />
                <span className="h-2.5 w-2.5 rounded-full border border-[#D4CCC0] bg-white" />
              </span>
            </div>
            <p className="text-xs text-[#6B655D]">between 6 pm and 12 am</p>
          </div>
        </div>
      </section>
    </div>
  );
}
