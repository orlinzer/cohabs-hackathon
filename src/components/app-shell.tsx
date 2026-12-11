"use client";

import {
  Clock,
  PackageCheck,
  Search,
  ShoppingBasket,
  User,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { usePantry } from "./pantry-provider";
import {
  PersonaSwitcherModal,
  PersonaSwitcherTrigger,
} from "./persona-switcher";

const NAV_ITEMS = [
  { href: "/pantry", label: "Pantry", icon: PackageCheck },
  { href: "/catalog", label: "Catalog", icon: Search },
  { href: "/batch", label: "Batch", icon: ShoppingBasket },
  { href: "/account", label: "Account", icon: User },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { house, members, batch, toast } = usePantry();

  const homeCount = members.filter((member) => !member.isAwayThisWeek).length;
  const totalQueuedUnits = batch.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1C1917]">
      <header className="sticky top-0 z-30 border-b border-[#E7E2DA] bg-[#FAF8F5]/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-md items-center justify-between gap-2 px-4 py-3 md:max-w-2xl">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-base font-semibold tracking-tight text-[#1C1917]">
                {house.name}
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#57534E]">
              <span>{house.neighborhood}</span>
              <span>·</span>
              <span>
                {homeCount}/{members.length} home
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#C85A32]/12 px-2 py-0.5 font-medium text-[#C85A32]">
                <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                Sun 18:00
              </span>
            </div>
          </div>

          <PersonaSwitcherTrigger />
        </div>
      </header>

      <main className="mx-auto w-full max-w-md px-4 pt-4 pb-28 md:max-w-2xl">
        {children}
      </main>

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 bottom-20 z-40 mx-auto flex w-full max-w-md justify-center px-4"
        >
          <div className="rounded-full bg-[#1C1917] px-4 py-2 text-center text-xs font-medium text-[#FAF8F5] shadow-lg">
            {toast}
          </div>
        </div>
      ) : null}

      <nav
        aria-label="Primary navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E7E2DA] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
      >
        <div className="mx-auto grid w-full max-w-md grid-cols-4 md:max-w-2xl">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const isActive =
              pathname === href || pathname.startsWith(`${href}/`);
            const showBadge = href === "/batch" && totalQueuedUnits > 0;

            return (
              <Link
                key={href}
                href={href}
                className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition ${
                  isActive
                    ? "text-[#C85A32]"
                    : "text-[#57534E] hover:text-[#1C1917]"
                }`}
              >
                <span className="relative">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {showBadge ? (
                    <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C85A32] px-1 text-[10px] font-bold text-white">
                      {totalQueuedUnits}
                    </span>
                  ) : null}
                </span>
                <span>{label}</span>
                {isActive ? (
                  <span className="absolute top-0 h-0.5 w-8 rounded-full bg-[#C85A32]" />
                ) : null}
              </Link>
            );
          })}
        </div>
      </nav>

      <PersonaSwitcherModal />
    </div>
  );
}
