"use client";

import {
  Check,
  Clock,
  ExternalLink,
  Flame,
  Info,
  Lock,
  MapPin,
  Users,
  Video,
  X,
} from "lucide-react";
import Link from "next/link";
import {
  CohabsArtwork,
  inferArtworkVariant,
  MemberAvatar,
} from "@/components/cohabs-ui";
import { getShortHouseName } from "@/lib/cohabs-app-data";
import type {
  CommunityHouse,
  CommunityMember,
  MeetupMatchScore,
} from "@/lib/community-types";
import {
  formatEstimatedCostLabel,
  formatScheduledWithDate,
} from "@/lib/matcher";
import { ORIGIN_LABELS } from "./constants";

export function MeetupMatchCard({
  entry,
  houseMap,
  memberMap,
  openScoreTipId,
  onToggleScoreTip,
  onRespondMeetup,
}: {
  entry: MeetupMatchScore;
  houseMap: Map<string, CommunityHouse>;
  memberMap: Map<string, CommunityMember>;
  openScoreTipId: string | null;
  onToggleScoreTip: (meetupId: string) => void;
  onRespondMeetup: (
    meetupId: string,
    action: "join" | "pass" | "leave" | "lock_in" | "tentative",
  ) => Promise<void>;
}) {
  const { meetup } = entry;
  const hostHouse = houseMap.get(meetup.houseId);
  const joined = entry.myStatus === "joined";
  const declined = entry.myStatus === "declined";
  const isFull = entry.spotsLeft === 0 && !joined;
  const progressPct = Math.min(
    100,
    Math.round((entry.joinedCount / meetup.minParticipants) * 100),
  );
  const costLabel = formatEstimatedCostLabel(entry.estimatedCostEur);
  const dedupReasons = Array.from(
    new Set(
      entry.reasons.filter(
        (r) => !entry.hasPerkBudgetBoost || r !== "Discounted with Perk",
      ),
    ),
  );
  const setOpenScoreTipId = () => onToggleScoreTip(meetup.id);
  const respondMeetup = onRespondMeetup;

  return (
              <article
                key={meetup.id}
                className={`rounded-sm border bg-white p-4 transition ${
                  joined
                    ? "border-[#141413] ring-1 ring-[#141413]/10"
                    : "border-[#E5DDD0]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[#F8F1E7] px-2.5 py-0.5 text-[10px] font-semibold text-[#141413]">
                      {meetup.cohabsCategory} · {meetup.activityTag}
                    </span>
                    {entry.isAllSameHouse ? (
                      <span className="rounded-full bg-[#C2E5CE] px-2.5 py-0.5 text-[10px] font-semibold text-[#141413]">
                        In-House
                      </span>
                    ) : meetup.scope === "global_virtual" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EFEAE2] px-2.5 py-0.5 text-[10px] font-semibold text-[#141413]">
                        <Video className="h-2.5 w-2.5" aria-hidden="true" />
                        Virtual
                      </span>
                    ) : (
                      <span className="rounded-full bg-[#EFEAE2] px-2.5 py-0.5 text-[10px] font-semibold text-[#6B655D]">
                        {ORIGIN_LABELS[meetup.origin]}
                      </span>
                    )}
                    <span className="rounded-full bg-[#EFE2C4] px-2.5 py-0.5 text-[10px] font-semibold text-[#141413]">
                      {costLabel}
                    </span>
                    {entry.hasPerkBudgetBoost ? (
                      <span className="rounded-full bg-[#DCEEE1] px-2.5 py-0.5 text-[10px] font-semibold text-[#2E4A3E]">
                        Discounted with Perk
                      </span>
                    ) : null}
                  </div>

                  {entry.score >= 60 ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#141413] px-2.5 py-0.5 text-[11px] font-semibold text-[#F8F1E7]">
                      <Flame
                        className="h-3 w-3 text-[#BDD1FF]"
                        aria-hidden="true"
                      />
                      {entry.score}% fit
                    </span>
                  ) : null}
                </div>

                <div className="mt-2.5 flex items-start gap-3">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-sm border border-[#E5DDD0]">
                    <CohabsArtwork
                      variant={inferArtworkVariant(
                        `${meetup.title} ${meetup.activityTag}`,
                      )}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-serif text-lg leading-snug text-[#141413]">
                      {meetup.title}
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#6B655D]">
                      {meetup.description}
                    </p>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#6B655D]">
                  <span className="inline-flex items-center gap-1 font-medium text-[#141413]">
                    <Clock className="h-3.5 w-3.5 text-[#E46747]" aria-hidden="true" />
                    {formatScheduledWithDate(meetup.scheduledLabel, meetup.timeSlot)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#3D5A45]" aria-hidden="true" />
                    {meetup.location}
                    {entry.isCrossHouse && hostHouse
                      ? ` (${getShortHouseName(hostHouse.name)})`
                      : ""}
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {dedupReasons.map((reason) => (
                    <span
                      key={reason}
                      className="rounded-full bg-[#F8F1E7] px-2.5 py-0.5 text-[10px] font-medium text-[#2E4A3E]"
                    >
                      ✓ {reason}
                    </span>
                  ))}
                </div>

                {meetup.aiWhyMatched ? (
                  <p className="mt-2 rounded-sm border border-[#E5DDD0] bg-[#FAF8F5] px-2.5 py-1.5 text-[11px] text-[#354039]">
                    <strong>Alfred notes:</strong> {meetup.aiWhyMatched}
                  </p>
                ) : null}

                {entry.score >= 60 && entry.hybridBreakdown ? (
                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenScoreTipId()
                      }
                      title="Score combines Shared Interests (40%), Open Time Overlap (30%), Nearby Perks (20%), and Cross-House Variety (10%)"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6B655D] underline decoration-dotted hover:text-[#141413]"
                    >
                      <Info className="h-3 w-3" aria-hidden="true" />
                      How Alfred calculated {entry.score}% fit
                    </button>
                    {openScoreTipId === meetup.id ? (
                      <div className="mt-1 rounded-sm border border-[#E5DDD0] bg-[#FAF8F5] p-2 text-[11px] text-[#354039]">
                        Shared Interests (40%):{" "}
                        <strong>{entry.hybridBreakdown.interestEmbedding}%</strong>{" "}
                        · Free Time Overlap (30%):{" "}
                        <strong>{entry.hybridBreakdown.availability}%</strong> ·
                        Nearby Perks Fit (20%):{" "}
                        <strong>{entry.hybridBreakdown.perkFit}%</strong> ·
                        Cross-House Mix (10%):{" "}
                        <strong>{entry.hybridBreakdown.novelty}%</strong>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {meetup.videoLink ? (
                  <div className="mt-2">
                    <a
                      href={meetup.videoLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#3D5A45]/30 bg-[#DCEEE1] px-3 py-1 text-[11px] font-semibold text-[#141413] hover:bg-[#C2E5CE]"
                    >
                      <Video className="h-3 w-3" aria-hidden="true" />
                      Join Global Video Call
                      <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                    </a>
                  </div>
                ) : null}

                {/* Quorum meter + Participant avatars */}
                <div className="mt-3 rounded-sm bg-[#F8F1E7] p-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#141413]">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      {entry.joinedCount}/{meetup.maxParticipants} going
                      {entry.lockedInCount > 0 ? (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[#2E4A3E]">
                          <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                          {entry.lockedInCount} locked in
                        </span>
                      ) : null}
                    </span>
                    <span
                      className={`font-semibold ${
                        meetup.status === "confirmed"
                          ? "text-[#2E4A3E]"
                          : "text-[#E46747]"
                      }`}
                    >
                      {meetup.status === "confirmed"
                        ? "Confirmed!"
                        : `${entry.neededForQuorum} more to confirm`}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E5DDD0]">
                    <div
                      className={`h-full rounded-full transition-all ${
                        meetup.status === "confirmed"
                          ? "bg-[#3D5A45]"
                          : "bg-[#E46747]"
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  {entry.joinedMemberIds.length > 0 ? (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex -space-x-2">
                        {entry.joinedMemberIds.slice(0, 5).map((mId) => {
                          const m = memberMap.get(mId);
                          if (!m) {
                            return null;
                          }
                          return (
                            <MemberAvatar
                              key={mId}
                              id={mId}
                              name={m.name}
                              initials={m.avatarInitials}
                              size="sm"
                              className="ring-2 ring-[#F8F1E7]"
                            />
                          );
                        })}
                      </div>
                      <span className="truncate text-[11px] text-[#6B655D]">
                        {entry.joinedMemberIds
                          .slice(0, 3)
                          .map((id) => memberMap.get(id)?.name.split(" ")[0])
                          .filter(Boolean)
                          .join(", ")}
                        {entry.joinedMemberIds.length > 3
                          ? ` +${entry.joinedMemberIds.length - 3}`
                          : ""}
                      </span>
                    </div>
                  ) : null}
                </div>

                {/* Action buttons */}
                <div className="mt-3 flex items-center gap-2">
                  {joined ? (
                    <>
                      <Link
                        href={`/meetups?tab=meetups&focus=${encodeURIComponent(meetup.id)}`}
                        className="cohabs-filter-pill-active inline-flex h-10 flex-1 items-center justify-center gap-1.5 px-3 text-sm"
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                        Going · Chat &amp; Lock Plan
                      </Link>
                      <button
                        type="button"
                        onClick={() => void respondMeetup(meetup.id, "leave")}
                        className="cohabs-outline-pill h-10 px-4 text-xs"
                      >
                        Leave
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={isFull}
                        onClick={() => void respondMeetup(meetup.id, "join")}
                        className="cohabs-cta-pill h-10 flex-1 px-4 text-sm"
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                        {isFull ? "Group Full" : "I'm In"}
                      </button>
                      {!declined ? (
                        <button
                          type="button"
                          onClick={() => void respondMeetup(meetup.id, "pass")}
                          aria-label={`Pass on ${meetup.title}`}
                          className="cohabs-outline-pill h-10 px-4 text-xs"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Pass
                        </button>
                      ) : null}
                    </>
                  )}
                </div>
              </article>
  );
}
