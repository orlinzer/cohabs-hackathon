"use client";

import {
  ArrowLeft,
} from "lucide-react";
import {
  type MilestoneBadgeItem,
} from "@/lib/cohabs-profile-catalog";
import Link from "next/link";

export function SubViewHeader({
  title,
  backHref,
  onBack,
}: {
  title: string;
  backHref?: string;
  onBack?: () => void;
}) {
  return (
    <header className="relative flex items-center justify-center py-1">
      {backHref ? (
        <Link
          href={backHref}
          aria-label="Go back"
          className="absolute left-0 flex h-9 w-9 items-center justify-center rounded-full text-[#141413] hover:bg-black/5"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </Link>
      ) : (
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back"
          className="absolute left-0 flex h-9 w-9 items-center justify-center rounded-full text-[#141413] hover:bg-black/5"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
      <h1 className="font-serif text-[20px] font-normal tracking-tight text-[#141413]">
        {title}
      </h1>
    </header>
  );
}

export function MilestoneStickerIcon({
  icon,
  compact = false,
}: {
  icon: MilestoneBadgeItem["icon"];
  compact?: boolean;
}) {
  const cls = compact ? "h-16 w-16" : "h-24 w-24";
  return (
    <svg viewBox="0 0 96 96" className={`${cls} shrink-0 text-[#141413]`} fill="none">
      <circle cx="48" cy="48" r="40" fill="#DDD7CD" stroke="#CFC8BC" strokeWidth="2" />
      {icon === "explorer" ? (
        <>
          <circle cx="48" cy="31" r="8" stroke="currentColor" strokeWidth="2" />
          <path d="M26 42C36 47 60 47 70 42" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M36 52L48 66L60 52" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : icon === "connector" ? (
        <>
          <circle cx="48" cy="46" r="21" stroke="currentColor" strokeWidth="2" />
          <ellipse cx="48" cy="46" rx="10" ry="21" stroke="currentColor" strokeWidth="2" />
          <path d="M27 46H69M31 36H65M31 56H65" stroke="currentColor" strokeWidth="1.75" />
        </>
      ) : icon === "anniversary" ? (
        <>
          <text x="48" y="34" textAnchor="middle" fill="currentColor" fontSize="15" fontWeight="800">
            1
          </text>
          <rect x="40" y="39" width="16" height="24" rx="8" stroke="currentColor" strokeWidth="2" />
          <text x="48" y="77" textAnchor="middle" fill="currentColor" fontSize="12" fontWeight="700">
            year
          </text>
        </>
      ) : icon === "core" ? (
        <>
          <circle cx="38" cy="44" r="9" fill="#F8F1E7" stroke="currentColor" strokeWidth="2" />
          <circle cx="58" cy="44" r="9" fill="#F8F1E7" stroke="currentColor" strokeWidth="2" />
          <text x="38" y="48" textAnchor="middle" fill="currentColor" fontSize="11" fontWeight="700">c</text>
          <text x="58" y="48" textAnchor="middle" fill="currentColor" fontSize="11" fontWeight="700">e</text>
          <text x="48" y="70" textAnchor="middle" fill="currentColor" fontSize="11" fontWeight="700">
            member
          </text>
        </>
      ) : icon === "nomad" ? (
        <>
          <path d="M32 48L48 26L64 48L48 68Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="48" cy="46" r="5" fill="currentColor" />
        </>
      ) : icon === "ambassador" ? (
        <>
          <path d="M28 52L48 33L68 52V68H28V52Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="48" cy="54" r="6" stroke="currentColor" strokeWidth="2" />
        </>
      ) : (
        <>
          <rect x="30" y="32" width="36" height="32" rx="10" stroke="currentColor" strokeWidth="2" />
          <circle cx="42" cy="47" r="2.5" fill="currentColor" />
          <circle cx="54" cy="47" r="2.5" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

