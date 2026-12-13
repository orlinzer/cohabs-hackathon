"use client";

import {
  ArrowLeft,
  Camera,
  Home,
  Mic,
  MoreHorizontal,
  Search,
  Send,
  X,
} from "lucide-react";
import { Fragment, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type {
  CohabsChatAvatarKind,
  CohabsChatThread,
} from "@/lib/cohabs-profile-catalog";
import type { CommunityHouse, CommunityMember } from "@/lib/community-types";
import {
  AlfredClocheIcon,
  CohabsArtwork,
  CohabsSmileyAvatar,
  MemberAvatar,
} from "./cohabs-ui";

export function AlfredButlerIllustration() {
  return (
    <svg
      viewBox="0 0 180 160"
      className="h-40 w-44 text-[#141413]"
      fill="none"
      aria-hidden="true"
    >
      {/* 3 Sparkles above tray */}
      <path
        d="M116 14L118.5 23.5L128 26L118.5 28.5L116 38L113.5 28.5L104 26L113.5 23.5L116 14Z"
        fill="#D7D0C7"
      />
      <path
        d="M101 30L103 37L110 39L103 41L101 48L99 41L92 39L99 37L101 30Z"
        fill="#141413"
      />
      <path
        d="M129 29L131.5 36.5L139 39L131.5 41.5L129 49L126.5 41.5L119 39L126.5 36.5L129 29Z"
        fill="#CFC8BE"
      />
      {/* Platter / Tray */}
      <line
        x1="93"
        y1="57"
        x2="138"
        y2="57"
        stroke="#141413"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M100 57L131 57L125 61H106L100 57Z"
        fill="#141413"
      />
      {/* Raised right arm */}
      <path
        d="M84 82C96 80 107 72 114 63"
        stroke="#141413"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M111 63C113 60 120 60 122 63"
        stroke="#141413"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Head */}
      <circle
        cx="72"
        cy="61"
        r="12"
        fill="#F8F1E7"
        stroke="#141413"
        strokeWidth="2.2"
      />
      <path
        d="M60 59C60 51 67 48 75 49C81 50 84 54 84 58C79 56 71 57 60 59Z"
        fill="#141413"
      />
      <path
        d="M84 61L89 63.5L84 65.5"
        stroke="#141413"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M74 60C76 61.5 78 61.5 80 60"
        stroke="#141413"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Torso & Tuxedo jacket */}
      <path
        d="M54 78C46 86 45 96 54 103H91V78C86 73 61 73 54 78Z"
        fill="#141413"
      />
      {/* White shirt & bow tie */}
      <polygon points="75,74 87,74 87,108 73,108" fill="#FAF6F0" />
      <polygon points="78,75 84,78 78,81" fill="#141413" />
      <polygon points="89,75 83,78 89,81" fill="#141413" />
      {/* Foreground arm with napkin */}
      <path
        d="M56 85C54 96 63 102 77 101"
        stroke="#F8F1E7"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M56 85C54 96 63 102 77 101"
        stroke="#141413"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <rect
        x="61"
        y="94"
        width="13"
        height="17"
        rx="2"
        fill="#F8F1E7"
        stroke="#141413"
        strokeWidth="2"
      />
      {/* Trousers & shoes */}
      <path
        d="M59 108H89L84 139H65L59 108Z"
        fill="#F8F1E7"
        stroke="#141413"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <line x1="74" y1="112" x2="74" y2="139" stroke="#141413" strokeWidth="2.2" />
      <path
        d="M62 139H74V146H59C58 143 60 140 62 139Z"
        fill="#141413"
      />
      <path
        d="M75 139H88C91 140 93 143 92 146H75V139Z"
        fill="#141413"
      />
    </svg>
  );
}

export function WavingSmileyHandIllustration() {
  return (
    <svg
      viewBox="0 0 140 160"
      className="h-36 w-32 text-[#141413]"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M35 96V42C35 33 48 33 48 42V72C48 63 51 28 51 28C51 18 65 18 65 28V68L68 25C68 15 82 15 82 25V74L92 60C98 52 110 60 104 69L88 99C85 117 77 132 61 132C44 132 35 118 35 96Z"
        fill="#F8F1E7"
        stroke="#141413"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Closed calm eyes */}
      <path
        d="M47 86C50 91 56 91 59 86"
        stroke="#141413"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M65 86C68 91 74 91 77 86"
        stroke="#141413"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* Smile */}
      <path
        d="M50 100C56 109 68 109 74 100"
        stroke="#141413"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ChatThreadAvatar({
  kind,
  size = "md",
  memberId = "m_default",
  memberName = "Member",
  memberInitials = "CM",
}: {
  kind: CohabsChatAvatarKind;
  size?: "sm" | "md";
  memberId?: string;
  memberName?: string;
  memberInitials?: string;
}) {
  const dimClass = size === "sm" ? "h-9 w-9" : "h-12 w-12";

  if (kind === "house-outline") {
    return (
      <span
        className={`flex shrink-0 items-center justify-center rounded-full ${dimClass}`}
      >
        <Home
          className={size === "sm" ? "h-7 w-7 text-white" : "h-9 w-9 text-white"}
          strokeWidth={2}
          aria-hidden="true"
        />
      </span>
    );
  }

  if (kind === "alfred") {
    return (
      <span
        className={`flex shrink-0 items-center justify-center rounded-full border border-[#E5DDD0] bg-white ${dimClass}`}
      >
        <AlfredClocheIcon />
      </span>
    );
  }

  if (kind === "member") {
    return (
      <MemberAvatar
        id={memberId}
        name={memberName}
        initials={memberInitials}
        size={size === "sm" ? "sm" : "md"}
      />
    );
  }

  if (kind === "raclette-collage") {
    const subDim = size === "sm" ? "h-4 w-4" : "h-[22px] w-[22px]";
    return (
      <span
        className={`grid shrink-0 grid-cols-2 place-items-center gap-0.5 ${dimClass}`}
      >
        <span className={`overflow-hidden rounded-full bg-[#6FA6DF] ${subDim}`}>
          <svg viewBox="0 0 24 24" className="h-full w-full" aria-hidden="true">
            <rect width="24" height="24" fill="#6FA6DF" />
            <circle cx="12" cy="10" r="4" fill="#E3B394" />
            <path d="M5 24C5 18 19 18 19 24" fill="#2E4A3E" />
          </svg>
        </span>
        <span className={`overflow-hidden rounded-full bg-[#87C1C8] ${subDim}`}>
          <svg viewBox="0 0 24 24" className="h-full w-full" aria-hidden="true">
            <rect width="24" height="24" fill="#87C1C8" />
            <circle cx="12" cy="10" r="4" fill="#F0C7B1" />
            <path d="M5 24C5 18 19 18 19 24" fill="#3A4E6C" />
          </svg>
        </span>
        <span className={`overflow-hidden rounded-full bg-[#6E8B4B] ${subDim}`}>
          <svg viewBox="0 0 24 24" className="h-full w-full" aria-hidden="true">
            <rect width="24" height="24" fill="#6E8B4B" />
            <circle cx="12" cy="10" r="4" fill="#E8B89A" />
            <path d="M5 24C5 18 19 18 19 24" fill="#4A3323" />
          </svg>
        </span>
        <span
          className={`flex items-center justify-center rounded-full bg-[#D9DFEA] text-[10px] font-semibold text-[#141413] ${subDim}`}
        >
          +2
        </span>
      </span>
    );
  }

  if (kind === "art") {
    return (
      <span
        className={`shrink-0 overflow-hidden rounded-full border border-[#E5DDD0] bg-[#D9DDE3] ${dimClass}`}
      >
        <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true">
          <rect width="48" height="48" fill="#CFD4DC" />
          <path
            d="M24 10C18 10 15 16 17 22C14 25 14 34 24 37C34 34 34 25 31 22C33 16 30 10 24 10Z"
            fill="#FAF8F5"
            stroke="#3B4252"
            strokeWidth="1.5"
          />
          <circle cx="21" cy="20" r="2.2" fill="#2E3440" />
          <circle cx="27" cy="20" r="2.2" fill="#2E3440" />
          <path d="M12 31L18 26" stroke="#3B4252" strokeWidth="1.4" />
          <path d="M36 31L30 26" stroke="#3B4252" strokeWidth="1.4" />
          <circle cx="14" cy="36" r="5" fill="#D59A9A" />
        </svg>
      </span>
    );
  }

  if (kind === "santa") {
    return (
      <span
        className={`shrink-0 overflow-hidden rounded-full border border-[#E5DDD0] bg-[#C84B31] ${dimClass}`}
      >
        <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden="true">
          <rect width="48" height="48" fill="#B83B28" />
          <rect x="6" y="18" width="36" height="24" rx="4" fill="#F8E7C9" />
          <polygon points="10,16 24,6 38,16" fill="#3D5A45" />
          <circle cx="15" cy="28" r="4" fill="#C84B31" />
          <circle cx="24" cy="26" r="4" fill="#2E4A3E" />
          <circle cx="33" cy="28" r="4" fill="#E6A141" />
        </svg>
      </span>
    );
  }

  const artVariant =
    kind === "hackathon"
      ? "hackathon"
      : kind === "language"
        ? "language"
        : "run-club";

  return (
    <span
      className={`shrink-0 overflow-hidden rounded-full border border-[#E5DDD0] ${dimClass}`}
    >
      <CohabsArtwork variant={artVariant} className="h-full w-full" />
    </span>
  );
}

function renderMessageBodyWithLinks(body: string) {
  const tokens = body.split(/(https?:\/\/[^\s]+)/g);
  return tokens.map((part, idx) => {
    if (/^https?:\/\//.test(part)) {
      return (
        <a
          key={`link-${idx}`}
          href={part}
          target="_blank"
          rel="noreferrer"
          className="text-[#1A65F1] underline break-all"
        >
          {part}
        </a>
      );
    }
    return <Fragment key={`txt-${idx}`}>{part}</Fragment>;
  });
}

export function CohabsThreadOverlay({
  thread,
  onClose,
  onSendMessage,
  onShowToast,
}: {
  thread: CohabsChatThread | null;
  onClose: () => void;
  onSendMessage: (threadId: string, body: string) => void;
  onShowToast: (msg: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (thread) {
      scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [thread, thread?.messages.length]);

  if (!thread) {
    return null;
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!thread) return;
    const trimmed = draft.trim();
    if (!trimmed) {
      return;
    }
    onSendMessage(thread.id, trimmed);
    setDraft("");
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-center bg-[#F8F1E7]"
      role="dialog"
      aria-modal="true"
      aria-label={thread.title}
    >
      <div className="flex h-full w-full max-w-[430px] flex-col bg-[#F8F1E7] text-[#141413]">
        <header className="flex items-center justify-between gap-2 px-3 pt-4 pb-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to Chat"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#141413] hover:bg-black/5"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="flex min-w-0 items-center gap-2.5">
            <ChatThreadAvatar
              kind={thread.avatarKind}
              size="sm"
              memberId={thread.id}
              memberName={thread.title}
              memberInitials={thread.memberInitials}
            />
            <h2 className="truncate font-serif text-lg font-medium text-[#141413]">
              {thread.title}
            </h2>
          </div>

          <button
            type="button"
            aria-label="Thread options"
            onClick={() => onShowToast(`${thread.title} · Notifications on`)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#141413] hover:bg-black/5"
          >
            <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 pb-4">
          <div className="flex flex-col gap-3">
            {thread.messages.map((msg) => (
              <div key={msg.id} className="flex flex-col gap-1.5">
                {msg.dateGroup ? (
                  <div className="my-2 flex justify-center">
                    <span className="rounded-full bg-[#ECE7DF] px-3 py-1 text-xs font-medium text-[#5C5852]">
                      {msg.dateGroup}
                    </span>
                  </div>
                ) : null}

                {msg.isSelf ? (
                  <div className="ml-auto flex max-w-[82%] flex-col items-end">
                    <div className="rounded-2xl rounded-br-sm bg-[#D9DFEA] px-4 py-2.5 text-[14px] leading-relaxed whitespace-pre-line text-[#141413] shadow-2xs">
                      {renderMessageBodyWithLinks(msg.body)}
                    </div>
                    <span className="mt-1 text-xs text-[#9F958A]">
                      {msg.senderName} · {msg.timeLabel}
                    </span>
                  </div>
                ) : (
                  <div className="flex max-w-[84%] flex-col items-start">
                    <div className="rounded-2xl rounded-bl-sm bg-white px-4 py-3 text-[14px] leading-relaxed whitespace-pre-line text-[#141413] shadow-2xs">
                      {renderMessageBodyWithLinks(msg.body)}
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <CohabsSmileyAvatar
                        size="xs"
                        className="border border-[#E5DDD0] bg-white"
                      />
                      <span className="text-xs font-semibold text-[#6B655D]">
                        {msg.senderName}
                      </span>
                      <span className="text-xs text-[#9F958A]">
                        {msg.timeLabel}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ))}
            <div ref={scrollEndRef} />
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2.5 border-t border-[#E5DDD0] bg-[#F8F1E7] px-4 py-3"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Send a message..."
            aria-label="Send a message"
            className="h-10 min-w-0 flex-1 bg-transparent text-sm text-[#141413] placeholder:text-[#9F958A] focus:outline-none"
          />
          <button
            type="button"
            aria-label="Attach photo"
            onClick={() => onShowToast("Photo attachment ready")}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#141413] bg-white text-[#141413] shadow-[0_2px_0_#141413] transition active:translate-y-px"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
          </button>
          {draft.trim().length > 0 ? (
            <button
              type="submit"
              aria-label="Send message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#141413] bg-[#BDD1FF] text-[#141413] shadow-[0_2px_0_#141413] transition active:translate-y-px"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              aria-label="Voice message"
              onClick={() => onShowToast("Voice message ready")}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#141413] bg-[#D9DFEA] text-[#141413] shadow-[0_2px_0_#141413] transition active:translate-y-px"
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </form>
      </div>
    </div>
  );
}

export function StartConversationModal({
  open,
  members,
  houses,
  activeMemberId,
  onClose,
  onSelectMember,
}: {
  open: boolean;
  members: CommunityMember[];
  houses: CommunityHouse[];
  activeMemberId: string;
  onClose: () => void;
  onSelectMember: (member: CommunityMember) => void;
}) {
  const [query, setQuery] = useState("");
  const houseMap = useMemo(
    () => new Map(houses.map((h) => [h.id, h])),
    [houses],
  );

  const candidates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members
      .filter((m) => m.id !== activeMemberId)
      .filter((m) =>
        q
          ? `${m.name} ${houseMap.get(m.houseId)?.name ?? ""} ${m.job ?? ""}`
              .toLowerCase()
              .includes(q)
          : true,
      )
      .slice(0, 24);
  }, [activeMemberId, houseMap, members, query]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#141413]/45 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Start a conversation"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[82vh] w-full max-w-md flex-col rounded-t-3xl border border-[#E5DDD0] bg-[#F8F1E7] p-5 shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-xl font-medium text-[#141413]">
            Start a conversation
          </h2>
          <button
            type="button"
            aria-label="Close member picker"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E5DDD0] bg-white text-[#6B655D]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="relative mt-3">
          <Search
            className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[#8E877E]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search housemates or community members..."
            className="h-10 w-full rounded-full border border-[#DDD5C9] bg-white pr-4 pl-10 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
          />
        </div>

        <div className="mt-3 flex-1 divide-y divide-[#E5DDD0] overflow-y-auto">
          {candidates.map((member) => {
            const h = houseMap.get(member.houseId);
            return (
              <button
                key={member.id}
                type="button"
                onClick={() => {
                  onSelectMember(member);
                  onClose();
                }}
                className="flex w-full items-center gap-3 py-3 text-left transition hover:bg-black/[0.03]"
              >
                <MemberAvatar
                  id={member.id}
                  name={member.name}
                  initials={member.avatarInitials}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-serif text-base font-medium text-[#141413]">
                    {member.name}
                  </p>
                  <p className="truncate text-xs text-[#6B655D]">
                    {h?.name ?? "Cohabs House"}
                    {member.job ? ` · ${member.job}` : ""}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
