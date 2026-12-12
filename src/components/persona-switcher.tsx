"use client";

import {
  ArrowLeftRight,
  ChevronDown,
  LogOut,
  Plane,
  Shield,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { deriveInitials } from "@/lib/remembered-accounts";
import { useCommunity } from "./community-provider";

export function AccountMenuTrigger() {
  const { currentUser, activeMember, setAccountSheetOpen } = useCommunity();
  const initials = deriveInitials(currentUser.name);
  const firstName = currentUser.name.trim().split(/\s+/)[0] || currentUser.name;

  return (
    <button
      type="button"
      onClick={() => setAccountSheetOpen(true)}
      aria-label="Open account menu"
      className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E2DA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1C1917] shadow-xs transition hover:border-[#C85A32]/50 active:scale-[0.98]"
    >
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#C85A32] text-[10px] font-semibold text-white">
        {initials}
      </span>
      <span className="max-w-[72px] truncate">{firstName}</span>
      {activeMember.isAwayThisWeek ? (
        <Plane className="h-3 w-3 text-[#C85A32]" aria-hidden="true" />
      ) : null}
      <ChevronDown className="h-3.5 w-3.5 text-[#57534E]" aria-hidden="true" />
    </button>
  );
}

export function AccountMenuModal() {
  const {
    currentUser,
    activeMember,
    house,
    isAccountSheetOpen,
    setAccountSheetOpen,
    signOut,
  } = useCommunity();
  const [signingOut, setSigningOut] = useState(false);

  if (!isAccountSheetOpen) {
    return null;
  }

  const initials = deriveInitials(currentUser.name);

  async function handleSignOut() {
    setSigningOut(true);
    await signOut();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#141413]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-menu-title"
      onClick={() => setAccountSheetOpen(false)}
    >
      <div
        className="w-full max-w-md rounded-t-3xl border border-[#E5DDD0] bg-[#F8F1E7] p-5 shadow-xl sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2E4A3E] font-serif text-sm font-semibold text-white">
              {initials}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2
                  id="account-menu-title"
                  className="truncate font-serif text-lg font-medium text-[#141413]"
                >
                  {currentUser.name}
                </h2>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                    currentUser.role === "admin"
                      ? "bg-[#C2E5CE] text-[#141413]"
                      : "bg-[#EFEAE2] text-[#6B655D]"
                  }`}
                >
                  {currentUser.role}
                </span>
              </div>
              <p className="truncate text-xs text-[#6B655D]">
                {currentUser.email}
              </p>
              <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] text-[#6B655D]">
                <span>
                  {house.name} · {activeMember.room}
                </span>
                <span>·</span>
                <span>
                  {activeMember.interests.length} interests ·{" "}
                  {activeMember.availability.length} slots
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAccountSheetOpen(false)}
            aria-label="Close account menu"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E5DDD0] bg-white text-[#6B655D] transition hover:text-[#141413]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <Link
            href="/login?switch=1"
            onClick={() => setAccountSheetOpen(false)}
            className="flex items-center justify-between rounded-sm border border-[#E5DDD0] bg-white px-4 py-3 text-sm font-medium text-[#141413] transition hover:border-[#141413]/40"
          >
            <span className="flex items-center gap-2.5 font-serif">
              <ArrowLeftRight
                className="h-4 w-4 text-[#141413]"
                aria-hidden="true"
              />
              Switch user
            </span>
            <span className="text-xs text-[#6B655D]">Sign in as another</span>
          </Link>

          <Link
            href="/account"
            onClick={() => setAccountSheetOpen(false)}
            className="flex items-center justify-between rounded-sm border border-[#E5DDD0] bg-white px-4 py-3 text-sm font-medium text-[#141413] transition hover:border-[#141413]/40"
          >
            <span className="flex items-center gap-2.5 font-serif">
              <User className="h-4 w-4 text-[#2E4A3E]" aria-hidden="true" />
              Profile, Interests &amp; Availability
            </span>
          </Link>

          {currentUser.role === "admin" ? (
            <Link
              href="/admin"
              onClick={() => setAccountSheetOpen(false)}
              className="flex items-center justify-between rounded-sm border border-[#3D5A45]/30 bg-[#DCEEE1] px-4 py-3 text-sm font-semibold text-[#141413] transition hover:brightness-95"
            >
              <span className="flex items-center gap-2.5 font-serif">
                <Shield className="h-4 w-4 text-[#2E4A3E]" aria-hidden="true" />
                Ops Health &amp; Admin Console
              </span>
              <span className="text-xs text-[#2E4A3E]">Radar, users &amp; houses</span>
            </Link>
          ) : null}

          <button
            type="button"
            disabled={signingOut}
            onClick={() => void handleSignOut()}
            className="cohabs-cta-pill mt-1 h-11 px-4 text-sm"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </div>
    </div>
  );
}
