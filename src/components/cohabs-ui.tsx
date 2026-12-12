"use client";

import {
  Bell,
  CalendarCheck,
  Gift,
  Home,
  KeyRound,
  Lock,
  Shield,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { getShortHouseName } from "@/lib/cohabs-app-data";
import type { CohabsPerkRecord, PerkHeroTheme } from "@/lib/cohabs-perks";
import { useCommunity } from "./community-provider";

const AVATAR_PALETTES = [
  { bg: "#2E4A3E", fg: "#FAF8F5" },
  { bg: "#8F4A32", fg: "#FAF8F5" },
  { bg: "#3A4E6C", fg: "#FAF8F5" },
  { bg: "#6E5239", fg: "#FAF8F5" },
  { bg: "#4C5C3D", fg: "#FAF8F5" },
  { bg: "#5B4357", fg: "#FAF8F5" },
];

function hashId(value: string): number {
  let acc = 0;
  for (let i = 0; i < value.length; i += 1) {
    acc = (acc * 33 + value.charCodeAt(i)) % 997;
  }
  return acc;
}

export function CohabsSmileyAvatar({
  size = "md",
  locked = false,
  className = "",
}: {
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  locked?: boolean;
  className?: string;
}) {
  const sizeClass =
    size === "xs"
      ? "h-6 w-6"
      : size === "sm"
        ? "h-8 w-8"
        : size === "md"
          ? "h-12 w-12"
          : size === "lg"
            ? "h-16 w-16"
            : "h-24 w-24";

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full bg-[#ECE7DF] text-[#5C5852] ${sizeClass} ${className}`}
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className="h-[68%] w-[68%]"
        aria-hidden="true"
      >
        <path
          d="M16 25C16 28.5 19 31 22.5 31C26 31 29 28.5 29 25"
          stroke="currentColor"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <path
          d="M35 25C35 28.5 38 31 41.5 31C45 31 48 28.5 48 25"
          stroke="currentColor"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <path
          d="M17 38C20.5 46 26 49 32 49C38 49 43.5 46 47 38"
          stroke="currentColor"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
      </svg>
      {locked ? (
        <span className="absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full border border-[#E5DDD0] bg-white text-[#141413] shadow-xs">
          <Lock className="h-2.5 w-2.5" aria-hidden="true" />
        </span>
      ) : null}
    </span>
  );
}

export function MemberAvatar({
  id,
  name,
  initials,
  size = "md",
  locked = false,
  className = "",
}: {
  id: string;
  name: string;
  initials: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  locked?: boolean;
  className?: string;
}) {
  const hash = hashId(id + name);
  if (locked || hash % 5 === 0) {
    return (
      <CohabsSmileyAvatar size={size} locked={locked} className={className} />
    );
  }
  const palette = AVATAR_PALETTES[hash % AVATAR_PALETTES.length];
  const sizeClass =
    size === "xs"
      ? "h-6 w-6 text-[9px]"
      : size === "sm"
        ? "h-8 w-8 text-[11px]"
        : size === "md"
          ? "h-12 w-12 text-sm"
          : size === "lg"
            ? "h-16 w-16 text-lg"
            : "h-24 w-24 text-2xl";

  return (
    <span
      title={name}
      style={{ backgroundColor: palette.bg, color: palette.fg }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-serif font-semibold tracking-tight ${sizeClass} ${className}`}
    >
      {initials.slice(0, 2).toUpperCase()}
    </span>
  );
}

export type ArtworkVariant =
  | "living-room"
  | "courtyard"
  | "dinner"
  | "hackathon"
  | "book-club"
  | "run-club"
  | "theater"
  | "language"
  | "padel"
  | "cooking"
  | "generic";

export function inferArtworkVariant(text: string): ArtworkVariant {
  const t = text.toLowerCase();
  if (t.includes("run") || t.includes("yoga") || t.includes("5k")) {
    return "run-club";
  }
  if (t.includes("padel") || t.includes("climb") || t.includes("boulder")) {
    return "padel";
  }
  if (t.includes("cook") || t.includes("pasta") || t.includes("sourdough")) {
    return "cooking";
  }
  if (t.includes("dinner") || t.includes("santa") || t.includes("brunch")) {
    return "dinner";
  }
  if (t.includes("book") || t.includes("read") || t.includes("literature")) {
    return "book-club";
  }
  if (t.includes("theater") || t.includes("improv") || t.includes("cinema")) {
    return "theater";
  }
  if (t.includes("language") || t.includes("coffee") || t.includes("travel")) {
    return "language";
  }
  if (
    t.includes("hack") ||
    t.includes("tech") ||
    t.includes("founder") ||
    t.includes("pitch")
  ) {
    return "hackathon";
  }
  return "generic";
}

export function CohabsArtwork({
  variant,
  className = "",
}: {
  variant: ArtworkVariant;
  className?: string;
}) {
  if (variant === "living-room") {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#B5895A] via-[#8F6543] to-[#4A3323] ${className}`}
      >
        <svg
          viewBox="0 0 320 200"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <rect width="320" height="200" fill="#B5895E" />
          <rect x="20" y="18" width="280" height="120" fill="#DFCEB4" />
          <rect x="52" y="26" width="84" height="106" fill="#90B08D" opacity="0.6" />
          <rect x="184" y="26" width="84" height="106" fill="#90B08D" opacity="0.6" />
          <rect x="122" y="90" width="76" height="44" fill="#E6DAC6" />
          <rect x="18" y="138" width="284" height="62" fill="#9E6E46" />
          <rect x="34" y="112" width="74" height="24" rx="4" fill="#C79458" />
          <rect x="212" y="112" width="74" height="24" rx="4" fill="#C79458" />
          <rect x="34" y="96" width="74" height="14" rx="4" fill="#5F6D37" />
          <rect x="212" y="96" width="74" height="14" rx="4" fill="#5F6D37" />
          <circle cx="80" cy="70" r="18" fill="#467247" opacity="0.7" />
          <circle cx="240" cy="70" r="18" fill="#467247" opacity="0.7" />
        </svg>
      </div>
    );
  }

  if (variant === "courtyard") {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#B78F72] to-[#586F4D] ${className}`}
      >
        <svg
          viewBox="0 0 320 200"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <rect width="320" height="200" fill="#C8BEB3" />
          <rect x="0" y="0" width="320" height="110" fill="#B86B4B" opacity="0.75" />
          <rect x="32" y="24" width="110" height="84" fill="#EFEAE2" />
          <rect x="44" y="34" width="44" height="58" fill="#6F8A9C" />
          <polygon points="0,120 320,120 320,200 0,200" fill="#B5ABA0" />
          <rect x="48" y="126" width="144" height="18" rx="3" fill="#B97B3F" />
          <rect x="64" y="144" width="8" height="32" fill="#3B3A38" />
          <rect x="166" y="144" width="8" height="32" fill="#3B3A38" />
          <circle cx="265" cy="40" r="46" fill="#4D6F3D" />
          <circle cx="220" cy="22" r="34" fill="#63874E" />
        </svg>
      </div>
    );
  }

  if (variant === "book-club") {
    return (
      <div
        className={`relative flex flex-col justify-between overflow-hidden bg-[#EDE8DD] p-2.5 text-[#141413] ${className}`}
      >
        <div className="absolute inset-y-0 right-0 w-1/2 bg-[#F5EE5D]" />
        <div className="relative z-10 flex items-center justify-between">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#141413] text-[10px] font-bold text-white">
            C
          </span>
          <span className="text-[8px] font-extrabold uppercase tracking-tight">
            Book Club
          </span>
        </div>
        <div className="relative z-10 mt-auto">
          <p className="font-serif text-xs font-bold leading-tight">
            Redefining Home
          </p>
        </div>
      </div>
    );
  }

  const palette: Record<
    Exclude<ArtworkVariant, "living-room" | "courtyard" | "book-club">,
    { bg: string; accent: string; fg: string; emoji: string }
  > = {
    dinner: { bg: "#8F2F28", accent: "#F2C14E", fg: "#FFF8F0", emoji: "🍝" },
    hackathon: { bg: "#1E2229", accent: "#BDD1FF", fg: "#FAF8F5", emoji: "💻" },
    "run-club": { bg: "#355E4B", accent: "#C2E5CE", fg: "#FAF8F5", emoji: "🏃" },
    theater: { bg: "#5C2A2A", accent: "#F4D19B", fg: "#FFF6EA", emoji: "🎭" },
    language: { bg: "#2E4A6D", accent: "#C2E5CE", fg: "#FAF8F5", emoji: "🌍" },
    padel: { bg: "#2F5241", accent: "#D9DFEA", fg: "#FAF8F5", emoji: "🎾" },
    cooking: { bg: "#7B4429", accent: "#C2E5CE", fg: "#FFF8F0", emoji: "🍳" },
    generic: { bg: "#3B4A41", accent: "#BDD1FF", fg: "#FAF8F5", emoji: "✨" },
  };

  const p = palette[variant];
  return (
    <div
      style={{ backgroundColor: p.bg, color: p.fg }}
      className={`relative flex items-center justify-center overflow-hidden ${className}`}
    >
      <div
        style={{ backgroundColor: p.accent }}
        className="absolute -right-4 -bottom-4 h-16 w-16 rounded-full opacity-25"
      />
      <span className="relative z-10 text-2xl" aria-hidden="true">
        {p.emoji}
      </span>
    </div>
  );
}

const PERK_HERO_STYLES: Record<
  PerkHeroTheme,
  {
    bgFrom: string;
    bgTo: string;
    accent: string;
    emoji: string;
    bannerText: string;
  }
> = {
  gym: {
    bgFrom: "#151D26",
    bgTo: "#2B3A4A",
    accent: "#7FA6D6",
    emoji: "🏋️",
    bannerText: "ANIMO STUDIOS",
  },
  butter: {
    bgFrom: "#69482F",
    bgTo: "#2F4A39",
    accent: "#F2C44D",
    emoji: "🧈",
    bannerText: "Bar & Beurre",
  },
  buddy: {
    bgFrom: "#3D8AC7",
    bgTo: "#E77A6B",
    accent: "#FFF4E8",
    emoji: "🧃",
    bannerText: "BUDDY hydration",
  },
  cans: {
    bgFrom: "#37513D",
    bgTo: "#8C2E2B",
    accent: "#FAF8F5",
    emoji: "🥂",
    bannerText: "CHOUETTE CANETTE",
  },
  comic: {
    bgFrom: "#1E4B94",
    bgTo: "#B82924",
    accent: "#F5D033",
    emoji: "🕹️",
    bannerText: "COMIC SANS · Est. 2016",
  },
  rolls: {
    bgFrom: "#4B3527",
    bgTo: "#73543E",
    accent: "#F3E4CE",
    emoji: "🥐",
    bannerText: "Cups & Rolls",
  },
  darts: {
    bgFrom: "#6B0F0F",
    bgTo: "#220B0B",
    accent: "#FF5E3A",
    emoji: "🎯",
    bannerText: "darts.",
  },
  pasteis: {
    bgFrom: "#7A4C2C",
    bgTo: "#2E4D7A",
    accent: "#F5CA63",
    emoji: "🥧",
    bannerText: "Forcado · 1982",
  },
  tacos: {
    bgFrom: "#B82B20",
    bgTo: "#495B34",
    accent: "#F5DC8E",
    emoji: "🌮",
    bannerText: "GRINGO TAQUERIA",
  },
  market: {
    bgFrom: "#E7BA22",
    bgTo: "#86996A",
    accent: "#141413",
    emoji: "🚚",
    bannerText: "HAPPY HOURS MARKET",
  },
  brewery: {
    bgFrom: "#2C352E",
    bgTo: "#7D5836",
    accent: "#C8DEC4",
    emoji: "🍺",
    bannerText: "LA SOURCE BEER CO.",
  },
  concert: {
    bgFrom: "#3A1438",
    bgTo: "#94322B",
    accent: "#6EDCE2",
    emoji: "🎭",
    bannerText: "LA TRICOTERIE",
  },
  boards: {
    bgFrom: "#EFECE6",
    bgTo: "#B8976F",
    accent: "#141413",
    emoji: "🧀",
    bannerText: "Le 17.45",
  },
  olive: {
    bgFrom: "#56632E",
    bgTo: "#8A7130",
    accent: "#EBD559",
    emoji: "🫒",
    bannerText: "OLIVE OIL FROM THE SEA",
  },
  kebab: {
    bgFrom: "#4C372B",
    bgTo: "#8F4A2D",
    accent: "#F4CE80",
    emoji: "🥙",
    bannerText: "PANAME KEBAB",
  },
  arcade: {
    bgFrom: "#4D174E",
    bgTo: "#B54A24",
    accent: "#59C5FF",
    emoji: "🎤",
    bannerText: "SHARE & FUN",
  },
  matcha: {
    bgFrom: "#C94827",
    bgTo: "#6D7B47",
    accent: "#FAF8F5",
    emoji: "🥯",
    bannerText: "SOON BRUSSELS",
  },
  bike: {
    bgFrom: "#2F6690",
    bgTo: "#689AC2",
    accent: "#4EC4FF",
    emoji: "🚲",
    bannerText: "Swapfiets",
  },
  tanto: {
    bgFrom: "#384635",
    bgTo: "#824936",
    accent: "#F3CE84",
    emoji: "🍱",
    bannerText: "Tanto Cuisine",
  },
  padel: {
    bgFrom: "#0E2954",
    bgTo: "#1F529B",
    accent: "#C5DBFF",
    emoji: "🎾",
    bannerText: "tero padel club",
  },
  unusual: {
    bgFrom: "#1E1924",
    bgTo: "#5E3C2D",
    accent: "#F2C472",
    emoji: "🎨",
    bannerText: "THE UNUSUAL",
  },
  cafe: {
    bgFrom: "#7A5236",
    bgTo: "#3E5A47",
    accent: "#F7E6CE",
    emoji: "☕",
    bannerText: "Woodpecker",
  },
};

export function PerkLogoBadge({
  perk,
  size = "md",
  className = "",
}: {
  perk: CohabsPerkRecord;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizeClass =
    size === "sm"
      ? "h-10 w-10 text-[9px]"
      : size === "md"
        ? "h-12 w-12 text-[10px]"
        : "h-16 w-16 text-xs";

  return (
    <span
      title={perk.name}
      style={{
        backgroundColor: perk.logoBgHex,
        color: perk.logoTextHex,
      }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-[#E5DDD0] font-serif font-bold tracking-tight shadow-2xs ${sizeClass} ${className}`}
    >
      {perk.logoMark}
    </span>
  );
}

export function PerkHeroArtwork({
  perk,
  className = "",
}: {
  perk: CohabsPerkRecord;
  className?: string;
}) {
  const theme = PERK_HERO_STYLES[perk.heroTheme];
  return (
    <div
      style={{
        background: `linear-gradient(135deg, ${theme.bgFrom}, ${theme.bgTo})`,
      }}
      className={`relative flex items-center justify-center overflow-hidden ${className}`}
    >
      <div
        style={{ backgroundColor: theme.accent }}
        className="absolute -top-8 -right-8 h-36 w-36 rounded-full opacity-20"
      />
      <div
        style={{ backgroundColor: theme.accent }}
        className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full opacity-15"
      />
      <div className="relative z-10 flex flex-col items-center gap-1.5 px-4 text-center">
        <span className="text-4xl drop-shadow-xs" aria-hidden="true">
          {theme.emoji}
        </span>
        <span className="rounded-full bg-black/30 px-3 py-1 font-serif text-sm tracking-wide text-white backdrop-blur-xs">
          {theme.bannerText}
        </span>
      </div>
    </div>
  );
}

export function CohabsDoorButton({
  houseName,
  className = "",
}: {
  houseName: string;
  className?: string;
}) {
  const { showToast } = useCommunity();
  const [unlocked, setUnlocked] = useState(false);
  const short = getShortHouseName(houseName);

  function handleUnlock() {
    setUnlocked(true);
    showToast(`Door unlocked at ${short} · Welcome home!`);
    window.setTimeout(() => setUnlocked(false), 3000);
  }

  return (
    <button
      type="button"
      onClick={handleUnlock}
      className={`cohabs-cta-pill h-12 w-full px-5 text-base ${className}`}
    >
      <KeyRound className="h-4 w-4" aria-hidden="true" />
      <span>{unlocked ? `Door unlocked · ${short}` : "Unlock door"}</span>
    </button>
  );
}

export function AlfredClocheIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-5 w-5 text-[#141413]"
      aria-hidden="true"
    >
      <path
        d="M9 3L9.7 5.3L12 6L9.7 6.7L9 9L8.3 6.7L6 6L8.3 5.3L9 3Z"
        fill="currentColor"
      />
      <path
        d="M15.5 6L16 7.5L17.5 8L16 8.5L15.5 10L15 8.5L13.5 8L15 7.5L15.5 6Z"
        fill="currentColor"
      />
      <path
        d="M4 13.5H17C17 11 14 9.5 10.5 9.5C7 9.5 4 11 4 13.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M3 16.5H13.5L18.5 14.5C19.3 14.2 20 14.8 19.6 15.6C19.3 16.2 18.6 16.8 17.6 17.3L13.2 19.2C12.3 19.6 11.3 19.7 10.4 19.5L4.5 18.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ButlerTrayIcon() {
  return <AlfredClocheIcon />;
}

export function AskAlfredBar({
  promptText = "Ask Alfred what's on this week",
  showBell = false,
  floating = false,
}: {
  promptText?: string;
  showBell?: boolean;
  floating?: boolean;
}) {
  const {
    house,
    currentUser,
    activeMember,
    runMatchmaker,
    updateProfile,
    setNotificationsOpen,
    showToast,
  } = useCommunity();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleQuickWeekendMatch() {
    setBusy(true);
    try {
      await updateProfile({
        optedInThisWeekend: true,
        weekendNote:
          activeMember.weekendNote || "Up for a spontaneous Meetup this week!",
      });
      await runMatchmaker();
      setOpen(false);
      showToast("Alfred opted you in & refreshed your Meetups!");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div
        className={`flex items-center gap-2 ${floating ? "w-full" : "w-full"}`}
      >
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={promptText}
          className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-full border border-[#EFE7DB] bg-white px-3.5 text-left shadow-sm transition active:scale-[0.99]"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center">
            <ButlerTrayIcon />
          </span>
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-[#141413]">
            {promptText}
          </span>
        </button>

        {showBell ? (
          <button
            type="button"
            onClick={() => setNotificationsOpen(true)}
            aria-label="Open Alfred notifications and summary digest"
            className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#141413] transition hover:bg-black/5"
          >
            <Bell className="h-5 w-5" aria-hidden="true" />
            <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-[#E46747]" />
          </button>
        ) : null}
      </div>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#141413]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Ask Alfred concierge"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl border border-[#E5DDD0] bg-[#F8F1E7] p-5 shadow-xl sm:rounded-3xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#E5DDD0] bg-white">
                  <ButlerTrayIcon />
                </span>
                <div>
                  <h2 className="font-serif text-lg font-medium text-[#141413]">
                    Alfred · {getShortHouseName(house.name)}
                  </h2>
                  <p className="text-xs text-[#6B655D]">
                    House concierge &amp; spontaneous Meetup assistant
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Alfred"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E5DDD0] bg-white text-[#6B655D]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleQuickWeekendMatch()}
                className="cohabs-cta-pill h-11 w-full px-4 text-sm"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {busy
                  ? "Matching housemates..."
                  : "Plan a meetup with Alfred"}
              </button>

              <Link
                href="/matches"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between rounded-2xl border border-[#E5DDD0] bg-white px-4 py-3 text-sm font-medium text-[#141413] hover:border-[#141413]/30"
              >
                <span className="flex items-center gap-2.5">
                  <Sparkles className="h-4 w-4 text-[#E46747]" aria-hidden="true" />
                  Browse Community Meetups
                </span>
                <span className="text-xs text-[#6B655D]">{house.city}</span>
              </Link>

              <Link
                href="/meetups"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between rounded-2xl border border-[#E5DDD0] bg-white px-4 py-3 text-sm font-medium text-[#141413] hover:border-[#141413]/30"
              >
                <span className="flex items-center gap-2.5">
                  <CalendarCheck className="h-4 w-4 text-[#3D5A45]" aria-hidden="true" />
                  Open My Plans &amp; Group Chat
                </span>
              </Link>

              <Link
                href="/perks?filter=for_you"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between rounded-2xl border border-[#E5DDD0] bg-white px-4 py-3 text-sm font-medium text-[#141413] hover:border-[#141413]/30"
              >
                <span className="flex items-center gap-2.5">
                  <Gift className="h-4 w-4 text-[#C85A32]" aria-hidden="true" />
                  Suggest a Perk-Powered Event (22 Partners)
                </span>
                <span className="text-xs text-[#6B655D]">Perks</span>
              </Link>

              <Link
                href="/home"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between rounded-2xl border border-[#E5DDD0] bg-white px-4 py-3 text-sm font-medium text-[#141413] hover:border-[#141413]/30"
              >
                <span className="flex items-center gap-2.5">
                  <Home className="h-4 w-4 text-[#141413]" aria-hidden="true" />
                  House Services, Tickets &amp; Birthdays
                </span>
              </Link>

              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  showToast("Cleaning & trash reminder sent to housemates");
                }}
                className="flex items-center justify-between rounded-2xl border border-[#E5DDD0] bg-white px-4 py-3 text-left text-sm font-medium text-[#141413] hover:border-[#141413]/30"
              >
                <span className="flex items-center gap-2.5">
                  <Wrench className="h-4 w-4 text-[#6B655D]" aria-hidden="true" />
                  Report a House Incident
                </span>
              </button>

              {currentUser.role === "admin" ? (
                <Link
                  href="/admin"
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between rounded-2xl border border-[#3D5A45]/30 bg-[#DCEEE1] px-4 py-3 text-sm font-semibold text-[#141413]"
                >
                  <span className="flex items-center gap-2.5">
                    <Shield className="h-4 w-4 text-[#3D5A45]" aria-hidden="true" />
                    Ops Health &amp; Retention Radar
                  </span>
                  <span className="text-xs text-[#3D5A45]">Admin</span>
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

export function CohabsProfileArc({
  completionPct,
  initials,
  name,
}: {
  completionPct: number;
  initials: string;
  name: string;
}) {
  const totalSegments = 13;
  const filledSegments = Math.max(
    1,
    Math.min(
      totalSegments,
      Math.round((completionPct / 100) * totalSegments),
    ),
  );

  return (
    <div className="relative mx-auto flex h-36 w-52 items-end justify-center">
      <svg
        viewBox="0 0 220 125"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        {Array.from({ length: totalSegments }).map((_, idx) => {
          const t = idx / (totalSegments - 1);
          const angleDeg = -172 + t * 164;
          const angleRad = (angleDeg * Math.PI) / 180;
          const r = 82;
          const cx = 110 + r * Math.cos(angleRad);
          const cy = 108 + r * Math.sin(angleRad);
          const active = idx < filledSegments;
          return (
            <rect
              key={idx}
              x={cx - 5.5}
              y={cy - 12}
              width="10"
              height="22"
              rx="5"
              transform={`rotate(${angleDeg + 90} ${cx} ${cy})`}
              fill={active ? "#79C79B" : "#E3DDD2"}
            />
          );
        })}
      </svg>

      <div className="relative z-10 mb-1 flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#F8F1E7] bg-[#2E4A3E] font-serif text-2xl font-semibold text-[#FAF8F5] shadow-sm">
        {initials}
        <span className="sr-only">{name}</span>
      </div>
    </div>
  );
}

export function FeedbackMoodFace({ level }: { level: 1 | 2 | 3 | 4 | 5 }) {
  const palette: Record<1 | 2 | 3 | 4 | 5, string> = {
    1: "#F27656",
    2: "#FACDC2",
    3: "#FBF89A",
    4: "#BCE5C8",
    5: "#6CCB8A",
  };
  return (
    <span
      style={{ backgroundColor: palette[level] }}
      className="flex h-11 w-11 items-center justify-center rounded-full shadow-2xs transition hover:scale-105 active:scale-95"
    >
      <svg viewBox="0 0 40 40" fill="none" className="h-9 w-9" aria-hidden="true">
        <circle cx="14" cy="15.5" r="2" fill="#141413" />
        <circle cx="26" cy="15.5" r="2" fill="#141413" />
        {level === 1 ? (
          <path
            d="M12.5 28C14.5 23 25.5 23 27.5 28"
            stroke="#141413"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        ) : level === 2 ? (
          <path
            d="M15 27.5C17 24.5 21 24 23.5 25.2"
            stroke="#141413"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        ) : level === 3 ? (
          <path
            d="M14 25.5H26"
            stroke="#141413"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        ) : level === 4 ? (
          <path
            d="M16.5 26.5C19.5 27 22 25.5 23.5 23"
            stroke="#141413"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        ) : (
          <path
            d="M12.5 22.5C14.5 28 25.5 28 27.5 22.5"
            stroke="#141413"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        )}
      </svg>
    </span>
  );
}

export function CohabsStayDiningHero() {
  return (
    <div className="overflow-hidden border border-[#E5DDD0] bg-[#B47E49] shadow-2xs">
      <svg
        viewBox="0 0 400 220"
        className="block h-52 w-full object-cover"
        role="img"
        aria-label="Cohabs residence shared wooden dining hall"
      >
        <defs>
          <linearGradient id="stayWoodWall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#946234" />
            <stop offset="100%" stopColor="#BA8551" />
          </linearGradient>
          <linearGradient id="stayFloor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C48F59" />
            <stop offset="100%" stopColor="#9E6A3B" />
          </linearGradient>
          <radialGradient id="stayLampGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF6D6" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#E6B26B" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Warm wooden paneling & ceiling */}
        <rect width="400" height="150" fill="url(#stayWoodWall)" />
        <rect y="148" width="400" height="72" fill="url(#stayFloor)" />
        {/* Wood mouldings */}
        <rect x="0" y="0" width="68" height="150" fill="#7D4F28" opacity="0.65" />
        <rect x="332" y="0" width="68" height="150" fill="#7D4F28" opacity="0.65" />
        <rect x="14" y="18" width="40" height="106" rx="2" fill="none" stroke="#603B1B" strokeWidth="2" />
        <rect x="346" y="18" width="40" height="106" rx="2" fill="none" stroke="#603B1B" strokeWidth="2" />
        {/* Bright shared courtyard windows */}
        <rect x="150" y="14" width="100" height="92" fill="#F2EDE1" />
        <rect x="197" y="14" width="6" height="92" fill="#5D422A" />
        <rect x="150" y="54" width="100" height="4" fill="#5D422A" />
        {/* Indoor palms / house greenery */}
        <g fill="#4E6F44">
          <ellipse cx="145" cy="96" rx="24" ry="12" transform="rotate(-18 145 96)" />
          <ellipse cx="164" cy="90" rx="20" ry="9" transform="rotate(14 164 90)" />
          <ellipse cx="242" cy="92" rx="22" ry="10" transform="rotate(-14 242 92)" />
          <ellipse cx="260" cy="96" rx="24" ry="11" transform="rotate(20 260 96)" />
        </g>
        {/* Kitchenette counter under window */}
        <rect x="152" y="106" width="96" height="44" fill="#D5BC9B" />
        <rect x="180" y="108" width="40" height="40" fill="#B5916D" />
        {/* Pendant amber lamps */}
        <circle cx="96" cy="24" r="34" fill="url(#stayLampGlow)" />
        <circle cx="304" cy="24" r="34" fill="url(#stayLampGlow)" />
        <line x1="96" y1="0" x2="96" y2="18" stroke="#2D241C" strokeWidth="2" />
        <path d="M84 18H108L114 30H78L84 18Z" fill="#DFAA68" />
        <line x1="304" y1="0" x2="304" y2="18" stroke="#2D241C" strokeWidth="2" />
        <path d="M292 18H316L322 30H286L292 18Z" fill="#DFAA68" />
        {/* Olive banquettes */}
        <rect x="18" y="114" width="112" height="40" rx="4" fill="#465239" />
        <rect x="270" y="114" width="112" height="40" rx="4" fill="#465239" />
        {/* Wooden communal dining tables */}
        <polygon points="0,152 108,144 132,220 0,220" fill="#E3C193" stroke="#9B6E42" strokeWidth="2" />
        <polygon points="400,152 292,144 268,220 400,220" fill="#E3C193" stroke="#9B6E42" strokeWidth="2" />
        <polygon points="150,154 250,154 268,184 132,184" fill="#DFBA8B" stroke="#9B6E42" strokeWidth="1.5" />
        {/* Dining chairs */}
        <rect x="92" y="160" width="24" height="32" rx="4" fill="#6F412A" />
        <rect x="284" y="160" width="24" height="32" rx="4" fill="#6F412A" />
      </svg>
    </div>
  );
}
