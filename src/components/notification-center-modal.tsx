"use client";

import {
  ArrowLeft,
  Bell,
  BellRing,
  Calendar,
  Check,
  Clock,
  Copy,
  Mail,
  Share2,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { recommendPerksForMember } from "@/lib/cohabs-perks";
import { COHABS_APP_NOTIFICATIONS } from "@/lib/cohabs-profile-catalog";
import { useCommunity } from "./community-provider";

function EventPosterArtwork({
  artwork,
}: {
  artwork?: "book" | "company";
}) {
  if (artwork === "book") {
    return (
      <svg
        viewBox="0 0 64 64"
        className="h-full w-full"
        aria-hidden="true"
      >
        <rect width="64" height="64" fill="#EFE87E" />
        <rect x="6" y="10" width="26" height="46" fill="#E3DB67" stroke="#141413" strokeWidth="1.2" />
        <rect x="9" y="16" width="6" height="9" fill="#F8F1E7" stroke="#141413" strokeWidth="0.9" />
        <rect x="18" y="16" width="6" height="9" fill="#F8F1E7" stroke="#141413" strokeWidth="0.9" />
        <rect x="9" y="30" width="6" height="9" fill="#F8F1E7" stroke="#141413" strokeWidth="0.9" />
        <rect x="18" y="30" width="6" height="9" fill="#F8F1E7" stroke="#141413" strokeWidth="0.9" />
        <rect x="14" y="44" width="8" height="12" fill="#141413" />
        <text x="35" y="14" fontSize="5.5" fontWeight="700" fill="#141413" fontFamily="serif">
          BOOK
        </text>
        <text x="35" y="21" fontSize="5.5" fontWeight="700" fill="#141413" fontFamily="serif">
          CLUB X
        </text>
        <text x="35" y="28" fontSize="5" fontWeight="700" fill="#141413" fontFamily="serif">
          COHABS
        </text>
        <line x1="35" y1="36" x2="56" y2="36" stroke="#141413" strokeWidth="1" />
        <line x1="35" y1="41" x2="52" y2="41" stroke="#141413" strokeWidth="1" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
      <rect width="64" height="64" fill="#C68958" />
      <polygon points="0,48 64,20 64,64 0,64" fill="#A96E42" />
      <rect x="18" y="22" width="28" height="22" rx="2" fill="#F8F1E7" stroke="#141413" strokeWidth="1.1" transform="rotate(-14 32 33)" />
      <circle cx="12" cy="14" r="7" fill="#E8B89A" />
      <circle cx="52" cy="12" r="7" fill="#F1C7B1" />
      <circle cx="10" cy="52" r="7" fill="#D49A7A" />
      <circle cx="54" cy="50" r="7" fill="#3B2F2F" />
      <rect x="24" y="28" width="4" height="6" fill="#141413" transform="rotate(-14 26 31)" />
      <rect x="31" y="26" width="4" height="6" fill="#E46747" transform="rotate(-14 33 29)" />
      <rect x="38" y="24" width="4" height="6" fill="#BDD1FF" transform="rotate(-14 40 27)" />
    </svg>
  );
}

export function NotificationCenterModal() {
  const { isNotificationsOpen, setNotificationsOpen } = useCommunity();
  const router = useRouter();

  if (!isNotificationsOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-center overflow-y-auto bg-[#F8F1E7]"
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
    >
      <div className="flex min-h-full w-full max-w-[430px] flex-col px-4 pb-10">
        <header className="sticky top-0 z-10 flex items-center justify-between bg-[#F8F1E7] pt-4 pb-3">
          <button
            type="button"
            onClick={() => setNotificationsOpen(false)}
            aria-label="Close notifications"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#141413] transition hover:bg-black/5"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <h1 className="font-serif text-[21px] font-medium tracking-[-0.01em] text-[#141413]">
            Notifications
          </h1>
          <span className="h-10 w-10" aria-hidden="true" />
        </header>

        <div className="divide-y divide-[#E5DDD0]">
          {COHABS_APP_NOTIFICATIONS.map((item) => (
            <article key={item.id} className="flex items-start gap-3.5 py-5">
              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#141413]">
                <span className="font-sans text-[21px] font-bold leading-none text-white">
                  C
                </span>
                {item.kind === "event" ? (
                  <span className="absolute -right-0.5 -bottom-0.5 flex h-[18px] w-[18px] items-center justify-center rounded-full border border-[#E5DDD0] bg-white text-[#141413] shadow-2xs">
                    <Calendar className="h-2.5 w-2.5" aria-hidden="true" />
                  </span>
                ) : null}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-serif text-[16px] font-medium leading-snug text-[#141413]">
                    {item.heading}
                  </h2>
                  <span className="shrink-0 text-xs text-[#9F958A]">
                    {item.dateShort}
                  </span>
                </div>
                <p className="mt-1 text-[13.5px] leading-snug text-[#141413]">
                  {item.body}
                </p>

                {item.kind === "event" && item.eventTitle ? (
                  <>
                    <div className="mt-3 flex items-center gap-3">
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[2px] border border-[#E5DDD0]">
                        <EventPosterArtwork artwork={item.eventArtwork} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-serif text-[16px] font-medium leading-tight text-[#141413]">
                          {item.eventTitle}
                        </p>
                        {item.eventWhen ? (
                          <p className="mt-1 text-xs text-[#6B655D]">
                            {item.eventWhen}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <div className="mt-3 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setNotificationsOpen(false);
                          router.push("/explore?tab=events");
                        }}
                        className="rounded-full border border-[#141413] bg-transparent px-5 py-1.5 font-serif text-sm font-medium text-[#141413] transition hover:bg-black/5"
                      >
                        View event
                      </button>
                    </div>
                  </>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AlfredPushDigestModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const {
    house,
    activeMember,
    matchedMeetups,
    budgetStatus,
    demoNotifications,
    sendTestNotification,
    showToast,
  } = useCommunity();

  const [tab, setTab] = useState<"alerts" | "digest">("alerts");
  const [permission, setPermission] = useState<string>(() =>
    typeof Notification !== "undefined" ? Notification.permission : "unsupported",
  );
  const [copiedDigest, setCopiedDigest] = useState(false);

  const topMatches = useMemo(
    () =>
      matchedMeetups
        .filter((m) => m.myStatus !== "declined")
        .slice(0, 3),
    [matchedMeetups],
  );
  const topPerk = useMemo(
    () => recommendPerksForMember(activeMember, house.city, 1)[0] ?? null,
    [activeMember, house.city],
  );

  const digestPreviewText = useMemo(() => {
    const modeLabel =
      activeMember.notificationDelivery === "batched_digest"
        ? "Daily / Weekly Summary"
        : activeMember.notificationDelivery === "instant"
          ? "Instant Push Mode"
          : "In-App Only Mode";
    const lines = [
      `Alfred by Cohabs — ${modeLabel} (${house.name})`,
      "",
      ...topMatches.map(
        (m, idx) =>
          `${idx + 1}. ${m.meetup.title} (${m.score}% fit) · ${m.meetup.scheduledLabel} @ ${m.meetup.location}`,
      ),
      ...(topPerk
        ? [
            "",
            `Featured House Perk: ${topPerk.perk.name} — ${topPerk.perk.offerHeadline}`,
          ]
        : []),
    ];
    return lines.join("\n");
  }, [
    activeMember.notificationDelivery,
    house.name,
    topMatches,
    topPerk,
  ]);

  if (!open) {
    return null;
  }

  async function handleEnableBrowserPush() {
    if (typeof Notification === "undefined") {
      showToast("Browser notifications not supported here — using in-app alerts.");
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      showToast(
        result === "granted"
          ? "Browser notifications enabled!"
          : "Using in-app alert banner fallback.",
      );
    } catch {
      showToast("Using in-app alert banner fallback.");
    }
  }

  async function handleCopyDigest() {
    try {
      await navigator.clipboard.writeText(digestPreviewText);
      setCopiedDigest(true);
      showToast("Copied Alfred Summary to clipboard!");
      window.setTimeout(() => setCopiedDigest(false), 1800);
    } catch {
      showToast("Copy unavailable in this browser.");
    }
  }

  function handleWhatsAppDigest() {
    window.open(
      `https://wa.me/?text=${encodeURIComponent(digestPreviewText)}`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  const notifCap = activeMember.weeklyNotificationCap ?? 3;
  const notifSent = activeMember.notificationsSentThisWeek ?? 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#141413]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Alfred Push & Summary Center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[#E5DDD0] bg-[#F8F1E7] p-5 shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#DCEEE1] text-[#141413]">
              <BellRing className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-serif text-xl font-medium text-[#141413]">
                Alfred Notifications &amp; Digest
              </h2>
              <p className="text-xs text-[#6B655D]">
                Live Web Notification push + Daily/Weekly Summary preview
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close Alfred push preview"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E5DDD0] bg-white text-[#6B655D]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Guardrail Live Status Bar */}
        <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-[#E5DDD0] bg-white p-3 text-center text-xs">
          <div>
            <p className="text-[10px] font-semibold uppercase text-[#6B655D]">
              Mode
            </p>
            <p className="mt-0.5 font-semibold text-[#141413]">
              {activeMember.notificationDelivery === "batched_digest"
                ? "Summary"
                : activeMember.notificationDelivery === "instant"
                  ? "Instant"
                  : "In-App"}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase text-[#6B655D]">
              Weekly Push
            </p>
            <p className="mt-0.5 font-semibold text-[#141413]">
              {notifSent} / {notifCap}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase text-[#6B655D]">
              Quiet Hours
            </p>
            <p className="mt-0.5 flex items-center justify-center gap-1 font-semibold text-[#141413]">
              <Clock className="h-3 w-3 text-[#3D5A45]" aria-hidden="true" />
              {activeMember.quietHoursStart ?? "22:00"}–
              {activeMember.quietHoursEnd ?? "09:00"}
            </p>
          </div>
        </div>

        {!budgetStatus.canNotify ? (
          <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-[#F7C8BA] bg-[#F7C8BA]/35 p-2.5 text-xs text-[#141413]">
            <ShieldAlert
              className="mt-0.5 h-4 w-4 shrink-0 text-[#E46747]"
              aria-hidden="true"
            />
            <span>
              <strong>Push suppressed right now:</strong>{" "}
              {budgetStatus.suppressReason ?? "Weekly limit or Quiet Hours active."}
              {" "}In-app Meetups remain available.
            </span>
          </div>
        ) : null}

        {/* Action Buttons */}
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void sendTestNotification()}
            className="cohabs-cta-pill h-10 flex-1 px-4 text-xs"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Send Test Alfred Push
          </button>
          {permission === "default" ? (
            <button
              type="button"
              onClick={() => void handleEnableBrowserPush()}
              className="cohabs-outline-pill h-10 bg-white px-3 text-xs"
            >
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              Allow Browser Push
            </button>
          ) : null}
        </div>

        {/* Tabs */}
        <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-full border border-[#E5DDD0] bg-white p-1">
          <button
            type="button"
            onClick={() => setTab("alerts")}
            className={`rounded-full py-1.5 text-xs font-semibold transition ${
              tab === "alerts"
                ? "bg-[#141413] text-white"
                : "text-[#6B655D] hover:text-[#141413]"
            }`}
          >
            Push Feed ({demoNotifications.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("digest")}
            className={`rounded-full py-1.5 text-xs font-semibold transition ${
              tab === "digest"
                ? "bg-[#141413] text-white"
                : "text-[#6B655D] hover:text-[#141413]"
            }`}
          >
            Daily / Weekly Summary
          </button>
        </div>

        {tab === "alerts" ? (
          <div className="mt-3 flex flex-col gap-2">
            {demoNotifications.length === 0 ? (
              <div className="rounded-xl border border-[#E5DDD0] bg-white p-4 text-center text-xs text-[#6B655D]">
                Tap <strong>Send Test Alfred Push</strong> above to trigger a live
                demo notification honoring Quiet Hours, Delivery Mode, and your
                weekly cap.
              </div>
            ) : (
              demoNotifications.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-[#E5DDD0] bg-white p-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-[#141413]">{item.title}</p>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        item.delivered
                          ? "bg-[#DCEEE1] text-[#141413]"
                          : "bg-[#F7C8BA] text-[#141413]"
                      }`}
                    >
                      {item.delivered ? "Delivered" : "Blocked by Rule"}
                    </span>
                  </div>
                  <p className="mt-1 text-[#6B655D]">{item.body}</p>
                  {item.suppressedReason ? (
                    <p className="mt-1 text-[11px] font-medium text-[#E46747]">
                      Rule: {item.suppressedReason}
                    </p>
                  ) : null}
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-3">
            <div className="rounded-xl border border-[#E5DDD0] bg-white p-3.5 text-xs">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#2E4A3E]">
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                Scheduled Alfred Digest Preview
              </div>
              <pre className="mt-2 whitespace-pre-wrap font-sans text-xs leading-relaxed text-[#141413]">
                {digestPreviewText}
              </pre>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void handleCopyDigest()}
                className="cohabs-outline-pill h-9 flex-1 bg-white px-3 text-xs"
              >
                {copiedDigest ? (
                  <Check className="h-3.5 w-3.5 text-[#3D5A45]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedDigest ? "Copied" : "Copy Digest"}
              </button>
              <button
                type="button"
                onClick={handleWhatsAppDigest}
                className="cohabs-cta-pill h-9 flex-1 px-3 text-xs"
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                Send to WhatsApp
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 flex justify-between border-t border-[#E5DDD0] pt-3 text-[11px] text-[#6B655D]">
          <Link
            href="/account?view=settings-alfred"
            onClick={onClose}
            className="font-semibold text-[#141413] underline"
          >
            Edit Quiet Hours &amp; Delivery Mode
          </Link>
          <span>{house.city}</span>
        </div>
      </div>
    </div>
  );
}
