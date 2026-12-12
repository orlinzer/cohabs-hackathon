"use client";

import {
  Check,
  CheckCircle2,
  Copy,
  MessageCircle,
  Send,
  Wallet,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { usePantry } from "./pantry-provider";
import type { BatchOrderRecord, Category } from "@/lib/pantry-types";
import { formatBatchSummary, formatEur, roundEur } from "@/lib/split";

const AISLE_ORDER: Category[] = [
  "Kitchen Basics",
  "Coffee & Drinks",
  "Cleaning & Home",
  "Fresh Shared",
];

export function OrderManifestModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { house, splitResult, confirmBatchOrder, showToast } = usePantry();

  const [copied, setCopied] = useState(false);
  const [copiedMemberId, setCopiedMemberId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] =
    useState<BatchOrderRecord | null>(null);

  const summaryText = useMemo(
    () => formatBatchSummary(house, splitResult),
    [house, splitResult],
  );

  const whatsappUrl = useMemo(
    () => `https://wa.me/?text=${encodeURIComponent(summaryText)}`,
    [summaryText],
  );

  const groupedByAisle = useMemo(() => {
    return AISLE_ORDER.map((category) => {
      const entries = splitResult.items.filter(
        ({ product }) => product.category === category,
      );
      const aisleTotal = entries.reduce(
        (sum, entry) => roundEur(sum + entry.lineTotal),
        0,
      );
      return { category, entries, aisleTotal };
    }).filter((group) => group.entries.length > 0);
  }, [splitResult.items]);

  if (!open) {
    return null;
  }

  async function handleCopySummary() {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      showToast("WhatsApp & Tricount summary copied!");
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      showToast("Select and copy the summary text below.");
    }
  }

  async function handleCopyPaymentRequest(memberName: string, total: number, memberId: string) {
    const text = `Hi ${memberName}, your share for ${house.name} (${house.nextBatchCutoff}) batch groceries is ${formatEur(total)}. Please settle via Payconiq or Tricount!`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMemberId(memberId);
      showToast(`Copied Payconiq/Tricount request for ${memberName}`);
      window.setTimeout(() => setCopiedMemberId(null), 2000);
    } catch {
      showToast(text);
    }
  }

  async function handleSendOrder() {
    setSubmitting(true);
    try {
      const order = await confirmBatchOrder();
      if (order) {
        setConfirmedOrder(order);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const activePayers = splitResult.memberBreakdowns.filter(
    (entry) => entry.total > 0,
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1C1917]/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-manifest-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[#E7E2DA] bg-[#FAF8F5] p-5 shadow-2xl sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center rounded-full bg-[#3D5A45]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#3D5A45]">
              {house.nextBatchCutoff} Batch
            </span>
            <h2
              id="order-manifest-title"
              className="mt-1.5 text-lg font-semibold text-[#1C1917]"
            >
              Order Manifest &amp; Export
            </h2>
            <p className="mt-0.5 text-xs text-[#57534E]">
              {splitResult.items.length} items ·{" "}
              {formatEur(splitResult.grandTotal)} total across{" "}
              {splitResult.activePayerCount} housemates
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order manifest"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E7E2DA] bg-white text-[#57534E] transition hover:text-[#1C1917]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {confirmedOrder ? (
          <div className="mt-4 rounded-2xl border border-[#3D5A45]/30 bg-[#3D5A45]/10 p-3.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#3D5A45]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              Order Sent to Cohabs Supplier
            </div>
            <p className="mt-1 text-xs text-[#1C1917]">
              Reference{" "}
              <span className="font-mono font-semibold">
                {confirmedOrder.referenceCode}
              </span>{" "}
              queued for Sunday delivery ({formatEur(confirmedOrder.totalEur)}).
            </p>
          </div>
        ) : null}

        {/* Grouped by aisle */}
        <div className="mt-4 flex flex-col gap-3">
          {groupedByAisle.map(({ category, entries, aisleTotal }) => (
            <div
              key={category}
              className="rounded-2xl border border-[#E7E2DA] bg-white p-3.5"
            >
              <div className="flex items-center justify-between border-b border-[#E7E2DA]/70 pb-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#57534E]">
                  {category}
                </h3>
                <span className="text-xs font-semibold text-[#1C1917]">
                  {formatEur(aisleTotal)}
                </span>
              </div>
              <ul className="mt-2 flex flex-col gap-1.5 text-xs">
                {entries.map(({ item, product, lineTotal }) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="min-w-0 truncate text-[#1C1917]">
                      {item.quantity}x {product.name}{" "}
                      <span className="text-[#57534E]">({product.store})</span>
                    </span>
                    <span className="shrink-0 font-medium text-[#1C1917]">
                      {formatEur(lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Copyable plain-text summary + WhatsApp deep link */}
        <div className="mt-4 rounded-2xl border border-[#E7E2DA] bg-white p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1C1917]">
              WhatsApp / Tricount Summary
            </span>
            <div className="flex items-center gap-1.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-[#3D5A45]/35 bg-[#3D5A45]/10 px-2.5 py-1.5 text-xs font-semibold text-[#3D5A45] transition hover:bg-[#3D5A45]/20"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                WhatsApp
              </a>
              <button
                type="button"
                onClick={() => void handleCopySummary()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1C1917] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1C1917]/85"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy WhatsApp/Tricount Summary
                  </>
                )}
              </button>
            </div>
          </div>
          <pre className="mt-2.5 max-h-40 overflow-auto rounded-xl bg-[#FAF8F5] p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-[#1C1917]">
            {summaryText}
          </pre>
        </div>

        {/* Per-housemate Payconiq / Tricount quick copy */}
        {activePayers.length > 0 ? (
          <div className="mt-4 rounded-2xl border border-[#E7E2DA] bg-white p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1917]">
              <Wallet className="h-3.5 w-3.5 text-[#C85A32]" aria-hidden="true" />
              Per-Member Payconiq / Tricount Request
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {activePayers.map(({ member, total }) => (
                <button
                  key={member.id}
                  type="button"
                  onClick={() =>
                    void handleCopyPaymentRequest(member.name, total, member.id)
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1 text-[11px] font-medium text-[#1C1917] transition hover:border-[#C85A32]/50"
                >
                  <span>
                    {member.name} · {formatEur(total)}
                  </span>
                  {copiedMemberId === member.id ? (
                    <Check className="h-3 w-3 text-[#3D5A45]" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3 w-3 text-[#57534E]" aria-hidden="true" />
                  )}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {/* Send order CTA */}
        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            disabled={submitting || splitResult.items.length === 0}
            onClick={() => void handleSendOrder()}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#C85A32] px-4 text-sm font-semibold text-white transition hover:bg-[#B24E2A] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {submitting
              ? "Sending Order..."
              : confirmedOrder
                ? "Resend Order to Cohabs Supplier"
                : "Send Order to Cohabs Supplier"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-full items-center justify-center rounded-xl border border-[#E7E2DA] bg-white text-xs font-semibold text-[#57534E] transition hover:text-[#1C1917]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
