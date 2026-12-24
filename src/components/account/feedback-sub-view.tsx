"use client";

import {
  ClipboardList,
} from "lucide-react";
import {
  useState,
} from "react";
import {
  COHABS_FEEDBACK_ITEMS,
} from "@/lib/cohabs-profile-catalog";
import {
  FeedbackMoodFace,
} from "../cohabs-ui";
import { SubViewHeader } from "./shared";

export function FeedbackSubView({
  onShowToast,
  onBack,
}: {
  onShowToast: (msg: string) => void;
  onBack: () => void;
}) {
  const [filterTab, setFilterTab] = useState<"pending" | "answered">("pending");
  const [ratings, setRatings] = useState<Record<string, 1 | 2 | 3 | 4 | 5>>(() => {
    const initial: Record<string, 1 | 2 | 3 | 4 | 5> = {};
    for (const item of COHABS_FEEDBACK_ITEMS) {
      if (item.defaultStatus === "answered" && item.defaultRating) {
        initial[item.id] = item.defaultRating;
      }
    }
    return initial;
  });

  const pendingItems = COHABS_FEEDBACK_ITEMS.filter(
    (item) => ratings[item.id] === undefined,
  );
  const answeredItems = COHABS_FEEDBACK_ITEMS.filter(
    (item) => ratings[item.id] !== undefined,
  );
  const visibleItems = filterTab === "pending" ? pendingItems : answeredItems;

  return (
    <div className="flex flex-col gap-4 pb-6">
      <SubViewHeader title="Feedback" onBack={onBack} />

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setFilterTab("pending")}
          className={`inline-flex h-9 items-center gap-2 rounded-full px-3.5 font-serif text-sm transition ${
            filterTab === "pending"
              ? "bg-[#D9DFEA] font-semibold text-[#141413]"
              : "border border-[#DDD5C9] bg-transparent text-[#141413]"
          }`}
        >
          <span>Pending</span>
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white font-sans text-[11px] font-bold text-[#141413]">
            {pendingItems.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFilterTab("answered")}
          className={`inline-flex h-9 items-center gap-2 rounded-full px-4 font-serif text-sm transition ${
            filterTab === "answered"
              ? "bg-[#D9DFEA] font-semibold text-[#141413]"
              : "border border-[#DDD5C9] bg-transparent text-[#141413]"
          }`}
        >
          <span>Answered</span>
        </button>
      </div>

      <div className="flex flex-col gap-3">
        {visibleItems.length === 0 ? (
          <div className="bg-white p-6 text-center text-sm text-[#6B655D]">
            {filterTab === "pending"
              ? "All caught up — zero pending feedback requests."
              : "No answered feedback yet."}
          </div>
        ) : (
          visibleItems.map((item) => {
            const chosen = ratings[item.id];
            return (
              <article key={item.id} className="bg-white p-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-serif text-[18px] leading-snug font-bold text-[#141413]">
                    {item.question}
                  </h2>
                  <span className="shrink-0 pt-0.5 text-xs text-[#6B655D]">
                    {item.dateLabel}
                  </span>
                </div>

                {item.detail ? (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-[#6B655D]">
                    <ClipboardList
                      className="h-3.5 w-3.5 shrink-0 text-[#6B655D]"
                      aria-hidden="true"
                    />
                    <span>{item.detail}</span>
                  </p>
                ) : null}

                <div className="mt-4 grid grid-cols-5 justify-items-center gap-2">
                  {([1, 2, 3, 4, 5] as const).map((level) => {
                    const selected = chosen === level;
                    return (
                      <button
                        key={level}
                        type="button"
                        aria-label={`Rate satisfaction ${level} of 5`}
                        onClick={() => {
                          setRatings((prev) => ({ ...prev, [item.id]: level }));
                          onShowToast("Feedback submitted — thank you!");
                        }}
                        className={`rounded-full p-0.5 transition ${
                          selected
                            ? "ring-2 ring-[#141413]"
                            : chosen !== undefined
                              ? "opacity-45 hover:opacity-80"
                              : ""
                        }`}
                      >
                        <FeedbackMoodFace level={level} />
                      </button>
                    );
                  })}
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}

