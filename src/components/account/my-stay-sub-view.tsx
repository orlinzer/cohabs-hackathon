"use client";

import {
  ChevronRight,
  Copy,
  DoorOpen,
  Files,
  List,
  ShoppingCart,
} from "lucide-react";
import {
  getHouseStayMockDetails,
} from "@/lib/cohabs-profile-catalog";
import {
  type CommunityHouse,
  type CommunityMember,
} from "@/lib/community-types";
import {
  CohabsStayDiningHero,
} from "../cohabs-ui";
import { SubViewHeader } from "./shared";

export function MyStaySubView({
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

  function handleCopyAddress() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(stay.address);
    }
    onShowToast("Address copied");
  }

  return (
    <div className="flex flex-col pb-6">
      <div className="mb-3">
        <SubViewHeader title="My stay" onBack={onBack} />
      </div>

      <CohabsStayDiningHero />

      <div className="pt-4">
        <h2 className="font-serif text-[22px] font-bold tracking-tight text-[#141413]">
          {stay.houseShort}
          <span className="mx-1.5 font-normal text-[#9F958A]">·</span>
          {stay.roomLabel}
        </h2>

        <div className="mt-1 flex items-center gap-2 text-xs text-[#141413]">
          <span>{stay.address}</span>
          <button
            type="button"
            aria-label="Copy residence address"
            onClick={handleCopyAddress}
            className="inline-flex h-6 w-6 items-center justify-center rounded-sm text-[#6B655D] hover:bg-black/5 hover:text-[#141413]"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 divide-x divide-[#E5DDD0] border-y border-[#E5DDD0] py-4 text-center">
        <div>
          <p className="text-xs text-[#6B655D]">Move in</p>
          <p className="mt-1 font-serif text-xl font-bold text-[#141413]">
            {stay.moveInDate}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6B655D]">Move out</p>
          <p className="mt-1 font-serif text-xl font-bold text-[#141413]">
            {stay.moveOutDate}
          </p>
        </div>
      </div>

      <div className="mt-2 divide-y divide-[#E5DDD0]">
        {[
          {
            label: "Documents",
            icon: Files,
            msg: `Lease & welcome pack ready for ${stay.houseShort}`,
          },
          {
            label: "Room inventory",
            icon: List,
            msg: `Check-in photos verified for ${stay.roomLabel}`,
          },
          {
            label: "Manage packs",
            icon: ShoppingCart,
            msg: "Bedding & welcome pack active",
          },
          {
            label: "Request move-out",
            icon: DoorOpen,
            msg: `Current notice period opens 60 days before ${stay.moveOutDate}`,
          },
        ].map(({ label, icon: Icon, msg }) => (
          <button
            key={label}
            type="button"
            onClick={() => onShowToast(msg)}
            className="flex w-full items-center justify-between py-4 text-left transition hover:bg-black/[0.02]"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-[#141413]">
              <Icon className="h-4 w-4 text-[#141413]" aria-hidden="true" />
              {label}
            </span>
            <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}

