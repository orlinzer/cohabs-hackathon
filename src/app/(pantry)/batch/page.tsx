"use client";

import {
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { OrderManifestModal } from "@/components/order-manifest-modal";
import { usePantry } from "@/components/pantry-provider";
import { formatEur } from "@/lib/split";

export default function BatchPage() {
  const {
    house,
    members,
    activeMember,
    splitResult,
    latestOrder,
    updateBatchQuantity,
    updateBatchSplitMode,
    toggleMemberOptIn,
    removeBatchItem,
  } = usePantry();

  const [breakdownExpanded, setBreakdownExpanded] = useState(true);
  const [manifestOpen, setManifestOpen] = useState(false);

  const activeMemberBreakdown = useMemo(
    () =>
      splitResult.memberBreakdowns.find(
        (entry) => entry.member.id === activeMember.id,
      ) ?? null,
    [splitResult.memberBreakdowns, activeMember.id],
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#1C1917]">
            Weekly Batch Cart
          </h1>
          <p className="mt-0.5 text-xs text-[#57534E]">
            Live cost split across {splitResult.activePayerCount} active
            housemates
          </p>
        </div>
        {latestOrder ? (
          <span className="rounded-full bg-[#3D5A45]/12 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#3D5A45]">
            Sent · {latestOrder.referenceCode}
          </span>
        ) : null}
      </div>

      {/* Savings banner */}
      <section className="rounded-2xl bg-[#3D5A45] p-4 text-white shadow-xs">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-white/80">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Batch Delivery &amp; Bulk Savings
        </div>
        <div className="mt-1.5 flex items-baseline justify-between gap-2">
          <p className="text-base font-semibold">
            {splitResult.activePayerCount > 0
              ? `${formatEur(house.deliveryFeeEur)} split ${splitResult.activePayerCount} ways = ${formatEur(splitResult.deliveryPerPerson)}/person`
              : "Add items to split the €5.95 delivery fee"}
          </p>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 border-t border-white/15 pt-2.5 text-xs">
          <div>
            <p className="text-white/75">Delivery fees avoided</p>
            <p className="font-semibold">
              {formatEur(splitResult.deliverySaved)} saved
            </p>
          </div>
          <div>
            <p className="text-white/75">Est. bulk pack savings</p>
            <p className="font-semibold">
              ~{formatEur(splitResult.estimatedBulkSavings)} (8%)
            </p>
          </div>
        </div>
      </section>

      {/* Your Share card */}
      <section className="rounded-2xl border border-[#C85A32]/30 bg-white p-4 shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#57534E]">
              Your Share ({activeMember.name} · {activeMember.room})
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-[#1C1917]">
              {formatEur(activeMemberBreakdown?.total ?? 0)}
            </p>
          </div>
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              activeMember.isAwayThisWeek
                ? "bg-[#C85A32]/12 text-[#C85A32]"
                : "bg-[#3D5A45]/12 text-[#3D5A45]"
            }`}
          >
            {activeMember.isAwayThisWeek ? "Away (€0.00)" : "Included"}
          </span>
        </div>

        {activeMemberBreakdown && activeMemberBreakdown.lines.length > 0 ? (
          <ul className="mt-3 flex flex-col gap-1.5 border-t border-[#E7E2DA]/70 pt-3 text-xs">
            {activeMemberBreakdown.lines.map((line) => (
              <li
                key={line.itemId}
                className="flex items-center justify-between gap-2"
              >
                <span className="min-w-0 truncate text-[#57534E]">
                  {line.quantity}x {line.productName}{" "}
                  <span className="text-[11px]">
                    ({line.splitMode === "opt_in" ? "Opt-In" : "Shared"})
                  </span>
                </span>
                <span className="shrink-0 font-medium text-[#1C1917]">
                  {formatEur(line.shareEur)}
                </span>
              </li>
            ))}
            <li className="flex items-center justify-between gap-2 pt-1 text-[#57534E]">
              <span>Delivery fee share</span>
              <span className="font-medium text-[#1C1917]">
                {formatEur(activeMemberBreakdown.deliveryShare)}
              </span>
            </li>
          </ul>
        ) : (
          <p className="mt-2 text-xs text-[#57534E]">
            {activeMember.isAwayThisWeek
              ? "You are marked Away this week and pay €0.00."
              : "No items queued for your account yet."}
          </p>
        )}
      </section>

      {/* Queued batch items */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#1C1917]">
            Queued Items ({splitResult.items.length})
          </h2>
          <Link
            href="/catalog"
            className="text-xs font-semibold text-[#C85A32] hover:underline"
          >
            + Add from catalog
          </Link>
        </div>

        {splitResult.items.length === 0 ? (
          <div className="rounded-2xl border border-[#E7E2DA] bg-white p-6 text-center">
            <ShoppingBag
              className="mx-auto h-7 w-7 text-[#57534E]"
              aria-hidden="true"
            />
            <p className="mt-2 text-sm font-medium text-[#1C1917]">
              Your weekly batch is empty
            </p>
            <p className="mt-1 text-xs text-[#57534E]">
              Add staples from Pantry or Catalog to start splitting costs.
            </p>
          </div>
        ) : (
          splitResult.items.map(
            ({ item, product, lineTotal, eligibleMemberIds, perMemberShare }) => (
              <article
                key={item.id}
                className="rounded-2xl border border-[#E7E2DA] bg-white p-3.5 shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#1C1917]">
                      {product.name}
                    </h3>
                    <p className="text-xs text-[#57534E]">
                      {product.brand} · {product.unit} ·{" "}
                      {formatEur(product.priceEur)} each
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-[#1C1917]">
                      {formatEur(lineTotal)}
                    </p>
                    <p className="text-[11px] text-[#57534E]">
                      {formatEur(perMemberShare)} × {eligibleMemberIds.length}
                    </p>
                  </div>
                </div>

                {/* Quantity + Split mode + Remove */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center rounded-xl border border-[#E7E2DA] bg-[#FAF8F5]">
                    <button
                      type="button"
                      aria-label={`Decrease ${product.name} quantity`}
                      onClick={() =>
                        void updateBatchQuantity(item.id, item.quantity - 1)
                      }
                      className="flex h-8 w-8 items-center justify-center text-[#1C1917] hover:text-[#C85A32]"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span className="min-w-7 text-center text-xs font-semibold text-[#1C1917]">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase ${product.name} quantity`}
                      onClick={() =>
                        void updateBatchQuantity(item.id, item.quantity + 1)
                      }
                      className="flex h-8 w-8 items-center justify-center text-[#1C1917] hover:text-[#C85A32]"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        void updateBatchSplitMode(
                          item.id,
                          item.splitMode === "all_home"
                            ? "opt_in"
                            : "all_home",
                        )
                      }
                      className="inline-flex h-8 items-center gap-1 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 text-[11px] font-medium text-[#1C1917] transition hover:border-[#C85A32]/50"
                    >
                      <Users className="h-3 w-3" aria-hidden="true" />
                      {item.splitMode === "all_home"
                        ? "All Home"
                        : "Opt-In Only"}
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${product.name}`}
                      onClick={() => void removeBatchItem(item.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#E7E2DA] text-[#57534E] transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Opt-in member chips */}
                {item.splitMode === "opt_in" ? (
                  <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-[#E7E2DA]/70 pt-2.5">
                    {members.map((member) => {
                      const optedIn = item.optedInMemberIds.includes(member.id);
                      return (
                        <button
                          key={member.id}
                          type="button"
                          onClick={() =>
                            void toggleMemberOptIn(item.id, member.id)
                          }
                          className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                            optedIn
                              ? member.isAwayThisWeek
                                ? "bg-[#C85A32]/15 text-[#C85A32]"
                                : "bg-[#3D5A45] text-white"
                              : "border border-[#E7E2DA] bg-[#FAF8F5] text-[#57534E]"
                          }`}
                        >
                          {member.name}
                          {member.isAwayThisWeek ? " (Away)" : ""}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </article>
            ),
          )
        )}
      </section>

      {/* Expandable House Split Breakdown */}
      <section className="rounded-2xl border border-[#E7E2DA] bg-white shadow-xs">
        <button
          type="button"
          onClick={() => setBreakdownExpanded((prev) => !prev)}
          className="flex w-full items-center justify-between gap-3 p-4 text-left"
        >
          <div>
            <h2 className="text-sm font-semibold text-[#1C1917]">
              House Split Breakdown
            </h2>
            <p className="text-xs text-[#57534E]">
              Grand total {formatEur(splitResult.grandTotal)} (items{" "}
              {formatEur(splitResult.itemsSubtotal)} + delivery{" "}
              {formatEur(splitResult.deliveryFeeEur)})
            </p>
          </div>
          {breakdownExpanded ? (
            <ChevronUp className="h-4 w-4 text-[#57534E]" aria-hidden="true" />
          ) : (
            <ChevronDown
              className="h-4 w-4 text-[#57534E]"
              aria-hidden="true"
            />
          )}
        </button>

        {breakdownExpanded ? (
          <div className="border-t border-[#E7E2DA] px-4 pb-3">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E7E2DA]/70 text-[11px] text-[#57534E]">
                  <th className="py-2 font-medium">Housemate</th>
                  <th className="py-2 text-right font-medium">Items</th>
                  <th className="py-2 text-right font-medium">Delivery</th>
                  <th className="py-2 text-right font-medium">Owes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E2DA]/60">
                {splitResult.memberBreakdowns.map((entry) => {
                  const isActive = entry.member.id === activeMember.id;
                  return (
                    <tr
                      key={entry.member.id}
                      className={isActive ? "font-semibold" : ""}
                    >
                      <td className="py-2.5 text-[#1C1917]">
                        {entry.member.name}
                        {entry.member.isAwayThisWeek ? (
                          <span className="ml-1.5 rounded-full bg-[#C85A32]/12 px-1.5 py-0.5 text-[10px] font-medium text-[#C85A32]">
                            Away
                          </span>
                        ) : null}
                      </td>
                      <td className="py-2.5 text-right text-[#57534E]">
                        {formatEur(entry.itemsSubtotal)}
                      </td>
                      <td className="py-2.5 text-right text-[#57534E]">
                        {formatEur(entry.deliveryShare)}
                      </td>
                      <td className="py-2.5 text-right text-[#1C1917]">
                        {formatEur(entry.total)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      {/* Primary CTA */}
      <button
        type="button"
        disabled={splitResult.items.length === 0}
        onClick={() => setManifestOpen(true)}
        className="inline-flex h-12 w-full items-center justify-center rounded-2xl bg-[#C85A32] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#B24E2A] disabled:cursor-not-allowed disabled:opacity-55 active:scale-[0.99]"
      >
        Confirm &amp; Export Batch Order · {formatEur(splitResult.grandTotal)}
      </button>

      <OrderManifestModal
        open={manifestOpen}
        onClose={() => setManifestOpen(false)}
      />
    </div>
  );
}
