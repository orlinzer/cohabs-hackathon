"use client";

import { RotateCcw, Trash2 } from "lucide-react";
import type {
  CommunityHouse,
  MeetupParticipantRecord,
  MeetupRecord,
} from "@/lib/community-types";

export function MeetupsTab({
  meetups,
  participants,
  houseMap,
  resetting,
  handleResetDemo,
  handleDeleteMeetup,
}: {
  meetups: MeetupRecord[];
  participants: MeetupParticipantRecord[];
  houseMap: Map<string, CommunityHouse>;
  resetting: boolean;
  handleResetDemo: () => Promise<void>;
  handleDeleteMeetup: (meetup: MeetupRecord) => Promise<void>;
}) {
  return (
        <section className="rounded-2xl border border-[#E7E2DA] bg-white p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#1C1917]">
                All City Meetups ({meetups.length})
              </h2>
              <p className="text-xs text-[#57534E]">
                Audit quorum status, origin, and moderate active Meetups.
              </p>
            </div>
            <button
              type="button"
              disabled={resetting}
              onClick={() => void handleResetDemo()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C85A32]/35 bg-[#C85A32]/8 px-3 py-1.5 text-xs font-semibold text-[#C85A32] hover:bg-[#C85A32]/15 disabled:opacity-60"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {resetting ? "Resetting..." : "Reset Seed Data"}
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {meetups.map((meetup) => {
              const joinedCount = participants.filter(
                (p) => p.meetupId === meetup.id && p.status === "joined",
              ).length;
              const h = houseMap.get(meetup.houseId);
              return (
                <div
                  key={meetup.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1C1917]">
                      {meetup.title}
                    </p>
                    <p className="text-[11px] text-[#57534E]">
                      {meetup.cohabsCategory} · {h?.name ?? meetup.houseId} ·{" "}
                      {meetup.scheduledLabel} · {joinedCount}/
                      {meetup.maxParticipants} joined ({meetup.status})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteMeetup(meetup)}
                    aria-label={`Delete ${meetup.title}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              );
            })}
          </div>
        </section>
  );
}
