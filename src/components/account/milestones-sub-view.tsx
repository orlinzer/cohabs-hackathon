"use client";

import {
  ChevronRight,
  X,
} from "lucide-react";
import {
  useState,
} from "react";
import {
  COHABS_MILESTONE_GROUPS,
  TOTAL_MILESTONE_BADGES,
  type MilestoneCategoryGroup,
} from "@/lib/cohabs-profile-catalog";
import { SubViewHeader, MilestoneStickerIcon } from "./shared";

export function MilestonesSubView({
  onBack,
}: {
  onBack: () => void;
}) {
  const [activeGroup, setActiveGroup] = useState<MilestoneCategoryGroup | null>(null);

  return (
    <div className="flex flex-col gap-5 pb-6">
      <SubViewHeader title="Milestones" onBack={onBack} />

      <div className="grid grid-cols-2 divide-x divide-[#E5DDD0] border-b border-[#E5DDD0] pb-4 text-center">
        <div>
          <p className="text-xs text-[#6B655D]">Badges earned</p>
          <p className="mt-1 font-serif text-4xl font-normal text-[#141413]">0</p>
        </div>
        <div>
          <p className="text-xs text-[#6B655D]">Badges available</p>
          <p className="mt-1 font-serif text-4xl font-normal text-[#141413]">
            {TOTAL_MILESTONE_BADGES}
          </p>
        </div>
      </div>

      <section className="text-center">
        <p className="text-left text-xs font-medium text-[#141413]">Your badges gallery</p>
        <p className="mt-4 font-serif text-sm font-semibold text-[#141413]">
          Nothing here yet — but not for long
        </p>
        <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-[#6B655D]">
          Earn your first badge and it lands here in full color.{" "}
          {TOTAL_MILESTONE_BADGES} are waiting to be unlocked.
        </p>
      </section>

      <div className="divide-y divide-[#E5DDD0] border-t border-[#E5DDD0]">
        {COHABS_MILESTONE_GROUPS.map((group) => (
          <button
            key={group.id}
            type="button"
            onClick={() => setActiveGroup(group)}
            className="flex w-full flex-col py-5 text-left transition hover:bg-black/[0.015]"
          >
            <div className="flex w-full items-center justify-between">
              <div>
                <h2 className="font-serif text-base font-medium text-[#141413]">
                  {group.title}
                </h2>
                <p className="text-xs text-[#6B655D]">{group.unlockedText}</p>
              </div>
              <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
            </div>
            <div className="mt-4 flex flex-col items-center gap-1.5 self-center text-center">
              <MilestoneStickerIcon icon={group.featured.icon} />
              <p className="text-xs text-[#6B655D]">{group.featured.progressText}</p>
              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#E3DDD2]">
                <div
                  className="h-full rounded-full bg-[#79C79B]"
                  style={{ width: `${group.featured.progressPct}%` }}
                />
              </div>
            </div>
          </button>
        ))}
      </div>

      {activeGroup ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeGroup.title}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#141413]/45 sm:items-center"
          onClick={() => setActiveGroup(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[78vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-[#F8F1E7] p-5 shadow-2xl sm:rounded-3xl"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#141413]/40" />
            <div className="relative flex items-center justify-center">
              <h2 className="font-serif text-lg font-medium text-[#141413]">
                {activeGroup.title}
              </h2>
              <button
                type="button"
                aria-label="Close milestone details"
                onClick={() => setActiveGroup(null)}
                className="absolute right-0 text-[#141413]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-5">
              {activeGroup.badges.map((badge) => (
                <div key={badge.id} className="flex flex-col items-center gap-1.5 text-center">
                  <MilestoneStickerIcon icon={badge.icon} />
                  <p className="text-xs font-medium text-[#6B655D]">
                    {badge.requirementLabel}
                  </p>
                  {badge.progressPct > 0 ? (
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#E3DDD2]">
                      <div
                        className="h-full rounded-full bg-[#79C79B]"
                        style={{ width: `${badge.progressPct}%` }}
                      />
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

