"use client";

import { ChevronRight, Gift, UserPlus } from "lucide-react";
import Link from "next/link";
import { MemberAvatar, PerkLogoBadge } from "@/components/cohabs-ui";
import { getShortHouseName } from "@/lib/cohabs-app-data";
import type { CohabsPerkRecord } from "@/lib/cohabs-perks";
import type {
  BuddyMatch,
  CommunityHouse,
  SocialScope,
} from "@/lib/community-types";
import { getSlotMeta } from "@/lib/matcher";

export function PerkAndBuddySections({
  house,
  perkSuggestions,
  launchingPerkId,
  onLaunchPerkMeetup,
  buddyMatches,
  activeScopes,
  invitingBuddyId,
  onMeetupBuddy,
}: {
  house: CommunityHouse;
  perkSuggestions: { perk: CohabsPerkRecord; score: number; reasons: string[] }[];
  launchingPerkId: string | null;
  onLaunchPerkMeetup: (perk: CohabsPerkRecord) => Promise<void>;
  buddyMatches: BuddyMatch[];
  activeScopes: SocialScope[];
  invitingBuddyId: string | null;
  onMeetupBuddy: (buddyId: string) => Promise<void>;
}) {
  const handleLaunchPerkMeetup = onLaunchPerkMeetup;
  const handleMeetupBuddy = onMeetupBuddy;

  return (
    <>
      {/* Perk-Powered Event Suggestions (v0.8.0) */}
      <section className="flex flex-col gap-2.5 pt-1">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#141413]">
              <Gift className="h-4 w-4 text-[#E46747]" aria-hidden="true" />
              Perk-Powered Event Ideas For You
            </h2>
            <p className="text-xs text-[#6B655D]">
              Turn real Cohabs member perks into group Meetups with neighbors.
            </p>
          </div>
          <Link
            href="/perks"
            className="inline-flex shrink-0 items-center gap-0.5 font-serif text-xs font-semibold text-[#141413] underline"
          >
            All {house.city} Perks
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {perkSuggestions.map(({ perk, score, reasons }) => (
            <article
              key={perk.id}
              className="flex flex-col justify-between rounded-sm border border-[#E5DDD0] bg-white p-3.5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <PerkLogoBadge perk={perk} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate font-serif text-xs font-semibold text-[#141413]">
                        {perk.name}
                      </p>
                      <p className="truncate text-[11px] text-[#2E4A3E]">
                        {perk.offerHeadline}
                      </p>
                    </div>
                  </div>
                  {score >= 60 ? (
                    <span className="shrink-0 rounded-full bg-[#DCEEE1] px-2 py-0.5 text-[10px] font-bold text-[#141413]">
                      {score}%
                    </span>
                  ) : null}
                </div>

                <h3 className="mt-2 font-serif text-base leading-snug text-[#141413]">
                  {perk.suggestedMeetup.title}
                </h3>
                <p className="mt-0.5 text-[11px] text-[#6B655D]">
                  {perk.suggestedMeetup.scheduledLabel} ·{" "}
                  {perk.suggestedMeetup.location}
                </p>

                <div className="mt-2 flex flex-wrap gap-1">
                  {reasons.slice(0, 2).map((reason) => (
                    <span
                      key={reason}
                      className="rounded-full bg-[#F8F1E7] px-2 py-0.5 text-[10px] font-medium text-[#141413]"
                    >
                      ✓ {reason}
                    </span>
                  ))}
                  {perk.promoCode ? (
                    <span className="rounded-full bg-[#D9DFEA] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#141413]">
                      {perk.promoCode}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  disabled={launchingPerkId === perk.id}
                  onClick={() => void handleLaunchPerkMeetup(perk)}
                  className="cohabs-cta-pill h-9 flex-1 px-3 text-xs"
                >
                  {launchingPerkId === perk.id
                    ? "Launching..."
                    : "Launch Perk Meetup"}
                </button>
                <Link
                  href={`/perks?perk=${encodeURIComponent(perk.id)}`}
                  className="cohabs-outline-pill h-9 px-3 text-xs"
                >
                  Offer
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Accountability & Activity Buddies */}
      <section className="flex flex-col gap-2.5 pt-1">
        <div>
          <h2 className="text-sm font-semibold text-[#141413]">
            Accountability &amp; Activity Buddies
          </h2>
          <p className="text-xs text-[#6B655D]">
            {activeScopes.length === 1 && activeScopes[0] === "house_only"
              ? `Housemates inside ${getShortHouseName(house.name)} sharing your free slots.`
              : `1-on-1 or 3-person meetup match in ${house.city}.`}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {buddyMatches.slice(0, 4).map((buddy) => (
            <div
              key={buddy.member.id}
              className="flex flex-col justify-between rounded-sm border border-[#E5DDD0] bg-white p-3.5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <MemberAvatar
                      id={buddy.member.id}
                      name={buddy.member.name}
                      initials={buddy.member.avatarInitials}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-serif text-sm font-medium text-[#141413]">
                        {buddy.member.name}
                      </p>
                      <p className="truncate text-[11px] text-[#6B655D]">
                        {getShortHouseName(buddy.houseName)} · {buddy.member.job}
                      </p>
                    </div>
                  </div>
                  {buddy.score >= 60 ? (
                    <span className="shrink-0 rounded-full bg-[#DCEEE1] px-2 py-0.5 text-[10px] font-bold text-[#141413]">
                      {buddy.score}%
                    </span>
                  ) : null}
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1">
                  {buddy.member.optedInThisWeekend ? (
                    <span className="rounded-full bg-[#C2E5CE] px-2 py-0.5 text-[10px] font-semibold text-[#141413]">
                      Free this wknd
                    </span>
                  ) : null}
                  {buddy.sharedSlots.slice(0, 2).map((slot) => (
                    <span
                      key={slot}
                      className="rounded-full bg-[#F8F1E7] px-2 py-0.5 text-[10px] font-medium text-[#141413]"
                    >
                      {getSlotMeta(slot).shortLabel}
                    </span>
                  ))}
                  {buddy.sharedInterests.slice(0, 2).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-[#D9DFEA]/70 px-2 py-0.5 text-[10px] font-medium text-[#141413]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={invitingBuddyId === buddy.member.id}
                onClick={() => void handleMeetupBuddy(buddy.member.id)}
                className="cohabs-outline-pill mt-3 h-9 w-full px-3 text-xs"
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                {invitingBuddyId === buddy.member.id
                  ? "Proposing..."
                  : `Propose ${buddy.suggestedActivity} Meetup`}
              </button>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
