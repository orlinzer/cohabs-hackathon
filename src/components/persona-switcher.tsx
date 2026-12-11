"use client";

import { Check, ChevronDown, Plane, Users, X } from "lucide-react";
import { usePantry } from "./pantry-provider";

const DIETARY_LABELS: Record<string, string> = {
  vegan: "Vegan",
  vegetarian: "Vegetarian",
  pescetarian: "Pescetarian",
  none: "No restrictions",
};

export function PersonaSwitcherTrigger() {
  const { activeMember, setPersonaSheetOpen } = usePantry();

  return (
    <button
      type="button"
      onClick={() => setPersonaSheetOpen(true)}
      aria-label="Switch demo persona"
      className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2DA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1C1917] shadow-xs transition hover:border-[#C85A32]/50 active:scale-[0.98]"
    >
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#C85A32] text-[10px] font-semibold text-white">
        {activeMember.avatarInitials}
      </span>
      <span className="max-w-[68px] truncate">{activeMember.name}</span>
      {activeMember.isAwayThisWeek ? (
        <Plane className="h-3 w-3 text-[#C85A32]" aria-hidden="true" />
      ) : null}
      <ChevronDown className="h-3.5 w-3.5 text-[#57534E]" aria-hidden="true" />
    </button>
  );
}

export function PersonaSwitcherModal() {
  const {
    members,
    activeMemberId,
    isPersonaSheetOpen,
    setPersonaSheetOpen,
    switchPersona,
  } = usePantry();

  if (!isPersonaSheetOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1C1917]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="persona-switcher-title"
      onClick={() => setPersonaSheetOpen(false)}
    >
      <div
        className="w-full max-w-md rounded-t-3xl border border-[#E7E2DA] bg-[#FAF8F5] p-5 shadow-xl sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#3D5A45]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#3D5A45]">
              <Users className="h-3 w-3" aria-hidden="true" />
              Live Pitch Demo Mode
            </div>
            <h2
              id="persona-switcher-title"
              className="mt-2 text-lg font-semibold text-[#1C1917]"
            >
              Switch Housemate Persona
            </h2>
            <p className="mt-0.5 text-xs text-[#57534E]">
              Preview Maison Louise from any housemate&apos;s phone in one tap.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPersonaSheetOpen(false)}
            aria-label="Close persona switcher"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E7E2DA] bg-white text-[#57534E] transition hover:text-[#1C1917]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {members.map((member) => {
            const isActive = member.id === activeMemberId;
            return (
              <button
                key={member.id}
                type="button"
                onClick={() => switchPersona(member.id)}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-3 text-left transition ${
                  isActive
                    ? "border-[#C85A32] bg-[#C85A32]/8"
                    : "border-[#E7E2DA] bg-white hover:border-[#C85A32]/40"
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      isActive
                        ? "bg-[#C85A32] text-white"
                        : "bg-[#EFEAE2] text-[#1C1917]"
                    }`}
                  >
                    {member.avatarInitials}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-[#1C1917]">
                        {member.name}
                      </span>
                      <span className="text-xs text-[#57534E]">
                        {member.room}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#57534E]">
                      <span>{DIETARY_LABELS[member.dietary]}</span>
                      <span>·</span>
                      <span
                        className={
                          member.isAwayThisWeek
                            ? "font-medium text-[#C85A32]"
                            : "font-medium text-[#3D5A45]"
                        }
                      >
                        {member.isAwayThisWeek ? "Away this week" : "Home"}
                      </span>
                    </div>
                  </div>
                </div>

                {isActive ? (
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#C85A32] text-white">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
