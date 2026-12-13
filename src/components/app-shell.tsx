"use client";

import {
  Home,
  LayoutGrid,
  MessageCircle,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { deriveInitials } from "@/lib/remembered-accounts";
import { useCommunity } from "./community-provider";
import { NotificationCenterModal } from "./notification-center-modal";
import { AccountMenuModal } from "./persona-switcher";
import { WeekendOptInModal } from "./weekend-optin-modal";

function BottomNav({
  pathname,
  initials,
  myConfirmedCount,
  pendingMeetupsCount,
}: {
  pathname: string;
  initials: string;
  myConfirmedCount: number;
  pendingMeetupsCount: number;
}) {

  const items = [
    {
      href: "/feed",
      label: "Feed",
      matches: (p: string) => p === "/feed" || p.startsWith("/feed/"),
      badge: 0,
      kind: "feed" as const,
    },
    {
      href: "/home",
      label: "Home",
      matches: (p: string) => p === "/home" || p.startsWith("/home/"),
      badge: 0,
      kind: "home" as const,
    },
    {
      href: "/meetups",
      label: "Chat",
      matches: (p: string) =>
        p === "/meetups" ||
        p.startsWith("/meetups/") ||
        p === "/chat" ||
        p.startsWith("/chat/"),
      badge: myConfirmedCount,
      kind: "chat" as const,
    },
    {
      href: "/matches",
      label: "Community",
      matches: (p: string) =>
        p === "/matches" ||
        p.startsWith("/matches/") ||
        p === "/explore" ||
        p.startsWith("/explore/"),
      badge: pendingMeetupsCount,
      kind: "community" as const,
    },
    {
      href: "/account",
      label: "You",
      matches: (p: string) =>
        p === "/account" ||
        p.startsWith("/account/") ||
        p === "/perks" ||
        p.startsWith("/perks/"),
      badge: 0,
      kind: "you" as const,
    },
  ];

  return (
    <div className="mx-auto grid w-full max-w-md grid-cols-5 md:max-w-xl">
      {items.map((item) => {
        const isActive = item.matches(pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`relative flex flex-col items-center justify-center gap-1 pt-2.5 pb-2 text-[11px] font-medium transition ${
              isActive
                ? "text-[#141413]"
                : "text-[#5E5A54] hover:text-[#141413]"
            }`}
          >
            {isActive ? (
              <span className="absolute inset-x-0 top-0 h-[2.5px] bg-[#141413]" />
            ) : null}

            <span className="relative flex h-6 w-6 items-center justify-center">
              {item.kind === "feed" ? (
                <LayoutGrid
                  className="h-5 w-5"
                  strokeWidth={isActive ? 2.2 : 1.75}
                  aria-hidden="true"
                />
              ) : item.kind === "home" ? (
                <Home
                  className="h-5 w-5"
                  strokeWidth={isActive ? 2.2 : 1.75}
                  aria-hidden="true"
                />
              ) : item.kind === "chat" ? (
                <MessageCircle
                  className="h-5 w-5"
                  strokeWidth={isActive ? 2.2 : 1.75}
                  aria-hidden="true"
                />
              ) : item.kind === "community" ? (
                <Users
                  className="h-5 w-5"
                  strokeWidth={isActive ? 2.2 : 1.75}
                  aria-hidden="true"
                />
              ) : (
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-serif font-semibold ${
                    isActive
                      ? "border-[#141413] bg-[#2E4A3E] text-[#FAF8F5]"
                      : "border-[#C7BFB2] bg-[#3B4A41] text-[#FAF8F5]"
                  }`}
                >
                  {initials}
                </span>
              )}

              {item.badge > 0 ? (
                <span className="absolute -top-1 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#141413] px-1 text-[9px] font-bold text-[#F8F1E7]">
                  {item.badge}
                </span>
              ) : null}
            </span>

            <span className={isActive ? "font-semibold" : "font-normal"}>
              {item.label}
            </span>
          </Link>
        );
      })}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isOnboarding = pathname === "/onboarding" || pathname.startsWith("/onboarding/");
  const {
    currentUser,
    activeMember,
    isWeekendModalOpen,
    matchedMeetups,
    myMeetups,
    toast,
  } = useCommunity();
  const initials = deriveInitials(currentUser.name);

  const pendingMeetupsCount = isOnboarding
    ? 0
    : matchedMeetups.filter(
        (entry) =>
          entry.myStatus !== "joined" &&
          entry.myStatus !== "declined" &&
          entry.score >= 60,
      ).length;
  const myConfirmedCount = isOnboarding ? 0 : myMeetups.length;

  return (
    <div className="min-h-screen bg-[#F8F1E7] text-[#141413]">
      <main
        className={`mx-auto w-full max-w-md px-4 pt-3 md:max-w-xl ${
          isOnboarding ? "pb-8" : "pb-28"
        }`}
      >
        {children}
      </main>

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 bottom-20 z-40 mx-auto flex w-full max-w-md justify-center px-4"
        >
          <div className="rounded-full bg-[#141413] px-4 py-2 text-center text-xs font-medium text-[#F8F1E7] shadow-lg">
            {toast}
          </div>
        </div>
      ) : null}

      {!isOnboarding ? (
        <nav
          aria-label="Primary navigation"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E5DDD0] bg-[#F8F1E7]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
        >
          <Suspense
            fallback={
              <div className="mx-auto h-14 w-full max-w-md md:max-w-xl" />
            }
          >
            <BottomNav
              pathname={pathname}
              initials={initials}
              pendingMeetupsCount={pendingMeetupsCount}
              myConfirmedCount={myConfirmedCount}
            />
          </Suspense>
        </nav>
      ) : null}

      <AccountMenuModal />
      <NotificationCenterModal />
      <WeekendOptInModal key={`${activeMember.id}-${isWeekendModalOpen ? "open" : "closed"}`} />
    </div>
  );
}
