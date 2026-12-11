"use client";

import {
  Check,
  Database,
  Home,
  Plane,
  RotateCcw,
  Users,
} from "lucide-react";
import { useMemo } from "react";
import { usePantry } from "./pantry-provider";
import type { DietaryTag } from "@/lib/pantry-types";

const DIETARY_OPTIONS: { id: DietaryTag; label: string }[] = [
  { id: "vegan", label: "Vegan" },
  { id: "vegetarian", label: "Vegetarian" },
  { id: "pescetarian", label: "Pescetarian" },
  { id: "none", label: "None" },
];

export function AccountPreferencesClient() {
  const {
    activeMember,
    catalog,
    batch,
    storageMode,
    isResetting,
    setPersonaSheetOpen,
    toggleAway,
    setDietary,
    toggleMemberOptIn,
    resetDemoData,
  } = usePantry();

  const optInBatchItems = useMemo(() => {
    const catalogMap = new Map(catalog.map((product) => [product.id, product]));
    return batch
      .filter((item) => item.splitMode === "opt_in")
      .map((item) => ({
        item,
        product: catalogMap.get(item.productId),
      }))
      .filter((entry) => entry.product !== undefined);
  }, [batch, catalog]);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#1C1917]">
          Account &amp; Preferences
        </h1>
        <p className="mt-0.5 text-xs text-[#57534E]">
          Manage your dietary profile, weekly presence, and demo controls.
        </p>
      </div>

      {/* Active Housemate & Persona Switcher */}
      <section className="rounded-2xl border border-[#E7E2DA] bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#C85A32] text-sm font-semibold text-white">
              {activeMember.avatarInitials}
            </span>
            <div>
              <h2 className="text-base font-semibold text-[#1C1917]">
                {activeMember.name}
              </h2>
              <p className="text-xs text-[#57534E]">
                {activeMember.room} · Maison Louise
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setPersonaSheetOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2 text-xs font-semibold text-[#1C1917] transition hover:border-[#C85A32]/50"
          >
            <Users className="h-3.5 w-3.5 text-[#C85A32]" aria-hidden="true" />
            Switch Persona
          </button>
        </div>

        {/* Home / Away status */}
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-[#FAF8F5] p-3">
          <div className="flex items-center gap-2 text-xs">
            {activeMember.isAwayThisWeek ? (
              <Plane className="h-4 w-4 text-[#C85A32]" aria-hidden="true" />
            ) : (
              <Home className="h-4 w-4 text-[#3D5A45]" aria-hidden="true" />
            )}
            <span className="font-medium text-[#1C1917]">
              {activeMember.isAwayThisWeek
                ? "Away this week (excluded from split)"
                : "Home this week (included in shared staples)"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void toggleAway()}
            className="shrink-0 rounded-lg border border-[#E7E2DA] bg-white px-2.5 py-1 text-xs font-semibold text-[#1C1917] transition hover:border-[#C85A32]/50"
          >
            Toggle
          </button>
        </div>

        {/* Dietary tags */}
        <div className="mt-4">
          <p className="text-xs font-semibold text-[#1C1917]">
            Dietary Preference
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {DIETARY_OPTIONS.map((option) => {
              const selected = activeMember.dietary === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => void setDietary(option.id)}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium transition ${
                    selected
                      ? "border-[#3D5A45] bg-[#3D5A45]/10 text-[#3D5A45]"
                      : "border-[#E7E2DA] bg-white text-[#57534E] hover:text-[#1C1917]"
                  }`}
                >
                  <span>{option.label}</span>
                  {selected ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Default Opt-Ins for current opt-in items */}
      <section className="rounded-2xl border border-[#E7E2DA] bg-white p-4 shadow-xs">
        <h2 className="text-sm font-semibold text-[#1C1917]">
          Opt-In Group Items
        </h2>
        <p className="mt-0.5 text-xs text-[#57534E]">
          Choose which optional specialty items {activeMember.name} shares this
          week.
        </p>

        {optInBatchItems.length === 0 ? (
          <p className="mt-3 text-xs text-[#57534E]">
            No opt-in items currently queued in the weekly batch.
          </p>
        ) : (
          <div className="mt-3 flex flex-col gap-2">
            {optInBatchItems.map(({ item, product }) => {
              if (!product) {
                return null;
              }
              const optedIn = item.optedInMemberIds.includes(activeMember.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    void toggleMemberOptIn(item.id, activeMember.id)
                  }
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2.5 text-left transition hover:border-[#3D5A45]/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#1C1917]">
                      {product.name}
                    </p>
                    <p className="text-[11px] text-[#57534E]">
                      {product.brand} · {item.optedInMemberIds.length} housemates
                      in group
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      optedIn
                        ? "bg-[#3D5A45] text-white"
                        : "border border-[#E7E2DA] bg-white text-[#57534E]"
                    }`}
                  >
                    {optedIn ? "Opted In" : "Opted Out"}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Reset Demo Data */}
      <section className="rounded-2xl border border-[#E7E2DA] bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#1C1917]">
              Demo Controls
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#57534E]">
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              Storage:{" "}
              <span className="font-medium text-[#1C1917]">
                {storageMode === "postgres"
                  ? "PostgreSQL (synced)"
                  : "Local browser storage"}
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={isResetting}
          onClick={() => void resetDemoData()}
          className="mt-3.5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#C85A32]/40 bg-[#C85A32]/8 px-4 text-xs font-semibold text-[#C85A32] transition hover:bg-[#C85A32]/15 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {isResetting ? "Resetting Demo Data..." : "Reset Demo Data"}
        </button>
      </section>
    </div>
  );
}
