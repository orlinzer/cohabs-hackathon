"use client";

import {
  Bell,
  BellRing,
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
import { useMemo, useState } from "react";
import { recommendPerksForMember } from "@/lib/cohabs-perks";
import { useCommunity } from "./community-provider";

export function NotificationCenterModal() {
  const {
    house,
    activeMember,
    matchedMeetups,
    budgetStatus,
    demoNotifications,
    isNotificationsOpen,
    setNotificationsOpen,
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

  if (!isNotificationsOpen) {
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
      onClick={() => setNotificationsOpen(false)}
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
            aria-label="Close notifications"
            onClick={() => setNotificationsOpen(false)}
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
            onClick={() => setNotificationsOpen(false)}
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
