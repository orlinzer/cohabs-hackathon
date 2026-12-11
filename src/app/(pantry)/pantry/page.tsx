"use client";

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Home,
  Plane,
  Plus,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { usePantry } from "@/components/pantry-provider";
import type { Category, StockStatus } from "@/lib/pantry-types";
import { formatEur } from "@/lib/split";

const CATEGORIES: ("All" | Category)[] = [
  "All",
  "Kitchen Basics",
  "Coffee & Drinks",
  "Cleaning & Home",
  "Fresh Shared",
];

const STATUS_BADGES: Record<
  StockStatus,
  { label: string; className: string }
> = {
  in_stock: {
    label: "In Stock",
    className: "bg-[#3D5A45]/12 text-[#3D5A45]",
  },
  running_low: {
    label: "Running Low",
    className: "bg-[#C85A32]/14 text-[#C85A32]",
  },
  out: {
    label: "Out",
    className: "bg-red-100 text-red-700",
  },
};

export default function PantryPage() {
  const {
    catalog,
    batch,
    activeMember,
    splitResult,
    toggleAway,
    addToBatch,
    updateBatchStatus,
    toggleMemberOptIn,
  } = usePantry();

  const [selectedCategory, setSelectedCategory] = useState<"All" | Category>(
    "All",
  );

  const batchByProductId = useMemo(
    () => new Map(batch.map((item) => [item.productId, item])),
    [batch],
  );

  const activeMemberShare = useMemo(
    () =>
      splitResult.memberBreakdowns.find(
        (entry) => entry.member.id === activeMember.id,
      )?.total ?? 0,
    [splitResult.memberBreakdowns, activeMember.id],
  );

  const pantryProducts = useMemo(() => {
    const visible = catalog.filter(
      (product) =>
        product.isStaple ||
        product.category === "Fresh Shared" ||
        batchByProductId.has(product.id),
    );
    if (selectedCategory === "All") {
      return visible;
    }
    return visible.filter((product) => product.category === selectedCategory);
  }, [catalog, batchByProductId, selectedCategory]);

  const groupedProducts = useMemo(() => {
    const order: Category[] = [
      "Kitchen Basics",
      "Coffee & Drinks",
      "Cleaning & Home",
      "Fresh Shared",
    ];
    return order
      .map((category) => ({
        category,
        items: pantryProducts.filter(
          (product) => product.category === category,
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [pantryProducts]);

  return (
    <div className="flex flex-col gap-4">
      {/* Home / Away quick toggle */}
      <section className="rounded-2xl border border-[#E7E2DA] bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  activeMember.isAwayThisWeek
                    ? "bg-[#C85A32]/12 text-[#C85A32]"
                    : "bg-[#3D5A45]/12 text-[#3D5A45]"
                }`}
              >
                {activeMember.isAwayThisWeek ? (
                  <>
                    <Plane className="h-3 w-3" aria-hidden="true" />
                    Away This Week
                  </>
                ) : (
                  <>
                    <Home className="h-3 w-3" aria-hidden="true" />
                    Home This Week
                  </>
                )}
              </span>
              <span className="text-xs text-[#57534E]">
                {activeMember.name} · {activeMember.room}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
              {activeMember.isAwayThisWeek
                ? "You are excluded from this week's shared items & delivery fee (€0.00)."
                : `Your live batch share is ${formatEur(activeMemberShare)}. Toggle if you are travelling.`}
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={!activeMember.isAwayThisWeek}
            onClick={() => void toggleAway()}
            className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition active:scale-[0.98] ${
              activeMember.isAwayThisWeek
                ? "bg-[#3D5A45] text-white hover:bg-[#334C3A]"
                : "border border-[#E7E2DA] bg-[#FAF8F5] text-[#1C1917] hover:border-[#C85A32]/50"
            }`}
          >
            {activeMember.isAwayThisWeek ? "I'm Home" : "Mark Away"}
          </button>
        </div>
      </section>

      {/* Weekly batch banner */}
      <Link
        href="/batch"
        className="flex items-center justify-between gap-3 rounded-2xl bg-[#3D5A45] p-4 text-white shadow-xs transition hover:bg-[#344E3B] active:scale-[0.99]"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-white/80">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sunday 18:00 Batch Cart</span>
          </div>
          <p className="mt-0.5 text-sm font-semibold">
            {batch.length} items queued · {formatEur(splitResult.grandTotal)}{" "}
            total
          </p>
          <p className="mt-0.5 text-xs text-white/85">
            Saving {formatEur(splitResult.deliverySaved)} in delivery fees
            across {splitResult.activePayerCount} housemates
          </p>
        </div>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15">
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </Link>

      {/* Category chips */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((category) => {
          const isSelected = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                isSelected
                  ? "bg-[#1C1917] text-[#FAF8F5]"
                  : "border border-[#E7E2DA] bg-white text-[#57534E] hover:text-[#1C1917]"
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* Categorized staples */}
      <div className="flex flex-col gap-5">
        {groupedProducts.map(({ category, items }) => (
          <section key={category} className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold tracking-tight text-[#1C1917]">
                {category}
              </h2>
              <span className="text-xs text-[#57534E]">
                {items.length} items
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              {items.map((product) => {
                const queuedItem = batchByProductId.get(product.id);
                const status: StockStatus = queuedItem?.status ?? "in_stock";
                const statusMeta = STATUS_BADGES[status];
                const splitMode = queuedItem?.splitMode ?? "all_home";
                const isOptedIn =
                  queuedItem?.optedInMemberIds.includes(activeMember.id) ??
                  false;

                return (
                  <article
                    key={product.id}
                    className="rounded-2xl border border-[#E7E2DA] bg-white p-3.5 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusMeta.className}`}
                          >
                            {statusMeta.label}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF8F5] px-2 py-0.5 text-[11px] font-medium text-[#57534E]">
                            <Users className="h-3 w-3" aria-hidden="true" />
                            {splitMode === "opt_in"
                              ? `Opt-In · ${queuedItem?.optedInMemberIds.length ?? 0}`
                              : "All Home"}
                          </span>
                        </div>

                        <h3 className="mt-1.5 text-sm font-semibold text-[#1C1917]">
                          {product.name}
                        </h3>
                        <p className="text-xs text-[#57534E]">
                          {product.brand} · {product.unit} · {product.store}
                        </p>
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="text-sm font-semibold text-[#1C1917]">
                          {formatEur(product.priceEur)}
                        </p>
                        {queuedItem ? (
                          <p className="mt-0.5 text-[11px] font-medium text-[#C85A32]">
                            {queuedItem.quantity}x in batch
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {!queuedItem ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              void addToBatch({
                                productId: product.id,
                                status: "running_low",
                                splitMode: "all_home",
                                quantity: 1,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-xl border border-[#C85A32]/35 bg-[#C85A32]/8 px-3 py-1.5 text-xs font-semibold text-[#C85A32] transition hover:bg-[#C85A32]/15 active:scale-[0.98]"
                          >
                            <AlertTriangle
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Flag Low
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void addToBatch({
                                productId: product.id,
                                status: "out",
                                splitMode: "all_home",
                                quantity: 1,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-xl bg-[#C85A32] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#B24E2A] active:scale-[0.98]"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Add to Batch
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              void updateBatchStatus(
                                queuedItem.id,
                                queuedItem.status === "out"
                                  ? "running_low"
                                  : "out",
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-1.5 text-xs font-medium text-[#1C1917] transition hover:border-[#C85A32]/40"
                          >
                            <AlertTriangle
                              className="h-3.5 w-3.5 text-[#C85A32]"
                              aria-hidden="true"
                            />
                            {queuedItem.status === "out"
                              ? "Mark Low"
                              : "Mark Out"}
                          </button>

                          {queuedItem.splitMode === "opt_in" ? (
                            <button
                              type="button"
                              onClick={() =>
                                void toggleMemberOptIn(
                                  queuedItem.id,
                                  activeMember.id,
                                )
                              }
                              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                                isOptedIn
                                  ? "bg-[#3D5A45] text-white"
                                  : "border border-[#3D5A45]/40 bg-[#3D5A45]/10 text-[#3D5A45]"
                              }`}
                            >
                              <CheckCircle2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              {isOptedIn ? "Opted In" : "Opt In"}
                            </button>
                          ) : null}

                          <button
                            type="button"
                            onClick={() =>
                              void addToBatch({
                                productId: product.id,
                                status: queuedItem.status,
                                splitMode: queuedItem.splitMode,
                                quantity: 1,
                              })
                            }
                            className="ml-auto inline-flex items-center gap-1 rounded-xl bg-[#1C1917] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1C1917]/85 active:scale-[0.98]"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            +1 Batch
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
