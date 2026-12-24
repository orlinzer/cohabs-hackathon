"use client";

import {
  ChevronRight,
  ReceiptText,
  Wallet,
} from "lucide-react";
import {
  useMemo,
  useRef,
  useState,
} from "react";
import {
  getHouseStayMockDetails,
  type CohabsChatMessage,
  type CohabsChatThread,
} from "@/lib/cohabs-profile-catalog";
import {
  type CommunityHouse,
  type CommunityMember,
} from "@/lib/community-types";
import {
  CohabsThreadOverlay,
} from "../cohabs-chat-views";
import {
  AlfredClocheIcon,
} from "../cohabs-ui";
import { SubViewHeader } from "./shared";

export function PaymentsSubView({
  house,
  activeMember,
  onShowToast,
  onBack,
}: {
  house: CommunityHouse;
  activeMember: CommunityMember;
  onShowToast: (msg: string) => void;
  onBack: () => void;
}) {
  const stay = getHouseStayMockDetails(house, activeMember);
  const [invoiceChatOpen, setInvoiceChatOpen] = useState(false);
  const [extraInvoiceMessages, setExtraInvoiceMessages] = useState<
    CohabsChatMessage[]
  >([]);
  const invCounterRef = useRef(1);

  const welcomeInvoiceMessage = useMemo<CohabsChatMessage>(
    () => ({
      id: "alfred-inv-1",
      senderName: "Alfred",
      dateGroup: "Today",
      timeLabel: "Now",
      body: `Hi ${activeMember.name.split(" ")[0]}! Your current rent status is PAID. Next invoice is €${stay.amountOwingEur} due ${stay.nextDueDate} by ${stay.paymentMethod.toLowerCase()}. Ask me if you need your IBAN reference or PDF receipt.`,
    }),
    [activeMember.name, stay.amountOwingEur, stay.nextDueDate, stay.paymentMethod],
  );

  const invoiceThread: CohabsChatThread | null = invoiceChatOpen
    ? {
        id: "thread-alfred-invoices",
        category: "Tickets",
        inAllTab: false,
        title: "Alfred · Invoices & Rent",
        preview: `Next rent €${stay.amountOwingEur} due ${stay.nextDueDate}`,
        dateLabel: "Now",
        avatarKind: "alfred",
        messages: [welcomeInvoiceMessage, ...extraInvoiceMessages],
      }
    : null;

  function handleSendInvoiceMessage(_threadId: string, body: string) {
    invCounterRef.current += 1;
    const seq = invCounterRef.current;
    const firstName = activeMember.name.split(" ")[0] || "You";
    const lower = body.toLowerCase();
    const reply = lower.includes("iban") || lower.includes("bank") || lower.includes("pay")
      ? `You can transfer €${stay.amountOwingEur} before ${stay.nextDueDate} using reference "${stay.houseShort.toUpperCase()}-${stay.roomLabel.replace(/\s+/g, "")}".`
      : lower.includes("receipt") || lower.includes("pdf") || lower.includes("download")
        ? `Your latest paid invoice PDF for ${stay.houseShort} is ready in Documents and emailed to ${activeMember.name}.`
        : `Got it! For ${stay.houseShort} (${stay.roomLabel}), your next rent of €${stay.amountOwingEur} is scheduled for ${stay.nextDueDate} via ${stay.paymentMethod}.`;

    setExtraInvoiceMessages((prev) => [
      ...prev,
      {
        id: `self-inv-${seq}`,
        senderName: firstName,
        isSelf: true,
        timeLabel: "Just now",
        body,
      },
      {
        id: `alfred-inv-${seq}`,
        senderName: "Alfred",
        timeLabel: "Just now",
        body: reply,
      },
    ]);
  }

  return (
    <div className="flex flex-col gap-5 pb-6">
      <SubViewHeader title="Payments" onBack={onBack} />

      <div className="flex flex-col gap-3.5 pt-1">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-[#141413]">
            Current payment
          </span>
          <span className="rounded-full bg-[#BCE5C8] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#141413]">
            PAID
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-[#141413]">
            Next payment
          </span>
          <span className="rounded-full bg-[#D9DFEA] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#141413]">
            WAITING
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 divide-x divide-[#E5DDD0] border-y border-[#E5DDD0] py-5 text-center">
        <div>
          <p className="text-xs text-[#6B655D]">Due date</p>
          <p className="mt-1 font-serif text-2xl font-bold text-[#141413]">
            {stay.nextDueDate}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6B655D]">Amount owing</p>
          <p className="mt-1 font-serif text-2xl font-bold text-[#141413]">
            € {stay.amountOwingEur}
          </p>
        </div>
      </div>

      <p className="text-center text-xs text-[#141413]">
        Payments must be received by the 1st of the month
      </p>

      <section className="pt-2">
        <h2 className="font-serif text-lg font-medium text-[#141413]">
          Account settings
        </h2>

        <div className="mt-1 divide-y divide-[#E5DDD0]">
          <button
            type="button"
            onClick={() =>
              onShowToast(`Payment method: ${stay.paymentMethod}`)
            }
            className="flex w-full items-center justify-between py-4 text-left transition hover:bg-black/[0.02]"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-[#141413]">
              <Wallet className="h-4 w-4 text-[#141413]" aria-hidden="true" />
              Payment method
            </span>
            <span className="flex items-center gap-2">
              <span className="rounded-full border border-[#D7CFC3] bg-transparent px-3.5 py-1 font-serif text-sm text-[#141413]">
                {stay.paymentMethod}
              </span>
              <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              onShowToast(
                `Monthly rent invoices ready (${stay.nextDueDate} upcoming)`,
              )
            }
            className="flex w-full items-center justify-between py-4 text-left transition hover:bg-black/[0.02]"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-[#141413]">
              <ReceiptText
                className="h-4 w-4 text-[#141413]"
                aria-hidden="true"
              />
              Invoices
            </span>
            <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
          </button>
        </div>
      </section>

      <div className="border-t border-[#E5DDD0] pt-4">
        <h2 className="font-serif text-base font-medium text-[#141413]">
          Looking for more information?
        </h2>

        <button
          type="button"
          onClick={() => setInvoiceChatOpen(true)}
          className="mt-3 flex w-full items-center gap-[3px] text-left drop-shadow-[0_1px_2px_rgba(20,20,19,0.06)]"
        >
          <span className="flex h-11 w-12 shrink-0 items-center justify-center rounded-l-full rounded-r-[8px] bg-white pl-1">
            <AlfredClocheIcon />
          </span>
          <span className="flex h-11 min-w-0 flex-1 items-center rounded-l-[8px] rounded-r-full bg-white px-4 text-sm text-[#141413]">
            Ask Alfred about my invoices
          </span>
        </button>
      </div>

      <CohabsThreadOverlay
        thread={invoiceThread}
        onClose={() => setInvoiceChatOpen(false)}
        onSendMessage={handleSendInvoiceMessage}
        onShowToast={onShowToast}
      />
    </div>
  );
}

