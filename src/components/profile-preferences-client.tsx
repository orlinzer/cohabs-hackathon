"use client";

import {
  ChevronRight,
  ClipboardList,
  CreditCard,
  KeyRound,
  LogOut,
  Settings,
  Shield,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { logoutAction } from "@/app/actions/auth";
import {
  computeProfileCompletionPct,
  getShortHouseName,
} from "@/lib/cohabs-app-data";
import { COHABS_PERKS_CATALOG } from "@/lib/cohabs-perks";
import { COHABS_MILESTONE_GROUPS } from "@/lib/cohabs-profile-catalog";
import { deriveInitials } from "@/lib/remembered-accounts";
import {
  EditProfileSubView,
  FeedbackSubView,
  MilestoneStickerIcon,
  MilestonesSubView,
  MyStaySubView,
  PaymentsSubView,
  SettingsViews,
} from "./account-sub-views";
import { CohabsProfileArc, PerkLogoBadge } from "./cohabs-ui";
import { useCommunity } from "./community-provider";

const VALID_VIEWS = new Set([
  "you",
  "edit-profile",
  "edit-details",
  "edit-hotspots",
  "milestones",
  "feedback",
  "my-stay",
  "payments",
  "settings",
  "settings-contact",
  "settings-emergency",
  "settings-privacy",
  "settings-push",
  "settings-blocked",
  "settings-matching",
  "settings-availability",
  "settings-alfred",
]);

export function ProfilePreferencesClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawView = searchParams.get("view") ?? "you";
  const view = VALID_VIEWS.has(rawView) ? rawView : "you";

  const {
    house,
    currentUser,
    activeMember,
    setNotificationsOpen,
    updateProfile,
    showToast,
  } = useCommunity();

  const completionPct = useMemo(
    () => computeProfileCompletionPct(activeMember),
    [activeMember],
  );
  const houseShort = getShortHouseName(house.name);
  const initials = deriveInitials(currentUser.name);

  function navigateView(nextView: string) {
    if (nextView === "you") {
      router.push("/account");
    } else {
      router.push(`/account?view=${encodeURIComponent(nextView)}`);
    }
  }

  if (
    view === "edit-profile" ||
    view === "edit-details" ||
    view === "edit-hotspots"
  ) {
    return (
      <EditProfileSubView
        view={view}
        currentUser={currentUser}
        activeMember={activeMember}
        initials={initials}
        onNavigate={navigateView}
        onSaveInterests={(next) => {
          void updateProfile({ interests: next });
          showToast("Interests updated");
        }}
        onShowToast={showToast}
      />
    );
  }

  if (view === "milestones") {
    return <MilestonesSubView onBack={() => navigateView("you")} />;
  }

  if (view === "feedback") {
    return (
      <FeedbackSubView
        onShowToast={showToast}
        onBack={() => navigateView("you")}
      />
    );
  }

  if (view === "my-stay") {
    return (
      <MyStaySubView
        house={house}
        activeMember={activeMember}
        onShowToast={showToast}
        onBack={() => navigateView("you")}
      />
    );
  }

  if (view === "payments") {
    return (
      <PaymentsSubView
        house={house}
        activeMember={activeMember}
        onShowToast={showToast}
        onBack={() => navigateView("you")}
      />
    );
  }

  if (view.startsWith("settings")) {
    return (
      <SettingsViews
        view={view as Parameters<typeof SettingsViews>[0]["view"]}
        house={house}
        currentUser={currentUser}
        activeMember={activeMember}
        onNavigate={navigateView}
        onUpdateProfile={updateProfile}
        onOpenNotifications={() => setNotificationsOpen(true)}
        onShowToast={showToast}
      />
    );
  }

  // Default "You" tab — quiet, clean editorial layout matching img_09 / img_15 / img_45 / img_75
  return (
    <div className="flex flex-col gap-5 pb-4">
      <section className="pt-1 text-center">
        <CohabsProfileArc
          completionPct={completionPct}
          initials={initials}
          name={currentUser.name}
        />

        <h1 className="mt-3 font-serif text-[32px] leading-tight font-normal tracking-tight text-[#141413]">
          {currentUser.name}
        </h1>
        <p className="mt-0.5 text-sm text-[#141413]">{houseShort}</p>
        <p className="text-sm text-[#141413]">{house.city}, Belgium</p>

        <button
          type="button"
          onClick={() => navigateView("edit-profile")}
          className="cohabs-cta-pill mt-4 h-11 w-full px-5 text-sm"
        >
          Edit profile
        </button>
      </section>

      {/* Badges preview strip (img_09 / img_15) */}
      <section className="border-t border-[#E5DDD0] pt-4">
        <button
          type="button"
          onClick={() => navigateView("milestones")}
          className="flex w-full items-center justify-between text-left text-[#141413]"
        >
          <h2 className="text-sm font-semibold">Badges</h2>
          <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => navigateView("milestones")}
          className="mt-3 flex w-full items-center gap-3 overflow-x-auto pb-1 opacity-55 transition hover:opacity-80"
        >
          {COHABS_MILESTONE_GROUPS.slice(0, 4).map((group) => (
            <MilestoneStickerIcon
              key={group.id}
              icon={group.featured.icon}
              compact
            />
          ))}
        </button>
        <p className="mt-2 text-xs text-[#6B655D]">
          Hit milestones, earn badges and collect rewards
        </p>
      </section>

      {/* Overlapping Perks preview strip (img_09 / img_15) */}
      <section className="border-t border-[#E5DDD0] pt-4">
        <Link
          href="/perks"
          className="flex items-center justify-between text-[#141413]"
        >
          <h2 className="text-sm font-semibold">Perks</h2>
          <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
        </Link>

        <Link
          href="/perks"
          className="mt-3 flex items-center -space-x-2 overflow-hidden py-0.5"
        >
          {COHABS_PERKS_CATALOG.slice(0, 8).map((perk) => (
            <PerkLogoBadge
              key={perk.id}
              perk={perk}
              size="md"
              className="ring-2 ring-[#F8F1E7]"
            />
          ))}
        </Link>
        <p className="mt-2 text-xs text-[#6B655D]">
          Exclusive partner offers to enjoy your Cohabs life.
        </p>
      </section>

      {/* Clean utility list matching img_15 / img_75 */}
      <div className="divide-y divide-[#E5DDD0] border-t border-[#E5DDD0]">
        <button
          type="button"
          onClick={() => navigateView("feedback")}
          className="flex w-full items-center justify-between py-3.5 text-left transition hover:bg-black/[0.02]"
        >
          <span className="flex items-center gap-3 font-serif text-base text-[#141413]">
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
            Feedback
          </span>
          <span className="flex items-center gap-2">
            <span className="rounded-full bg-[#D9DFEA] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#141413]">
              2 PENDING
            </span>
            <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigateView("my-stay")}
          className="flex w-full items-center justify-between py-3.5 text-left transition hover:bg-black/[0.02]"
        >
          <span className="flex items-center gap-3 font-serif text-base text-[#141413]">
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            My stay
          </span>
          <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => navigateView("payments")}
          className="flex w-full items-center justify-between py-3.5 text-left transition hover:bg-black/[0.02]"
        >
          <span className="flex items-center gap-3 font-serif text-base text-[#141413]">
            <CreditCard className="h-4 w-4" aria-hidden="true" />
            Payments
          </span>
          <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => navigateView("settings")}
          className="flex w-full items-center justify-between py-3.5 text-left transition hover:bg-black/[0.02]"
        >
          <span className="flex items-center gap-3 font-serif text-base text-[#141413]">
            <Settings className="h-4 w-4" aria-hidden="true" />
            Settings
          </span>
          <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
        </button>

        {currentUser.role === "admin" ? (
          <Link
            href="/admin"
            className="flex items-center justify-between py-3.5 transition hover:bg-black/[0.02]"
          >
            <span className="flex items-center gap-3 font-serif text-base text-[#141413]">
              <Shield className="h-4 w-4" aria-hidden="true" />
              Admin console
            </span>
            <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
          </Link>
        ) : null}

        <form action={logoutAction}>
          <button
            type="submit"
            className="flex w-full items-center gap-3 py-3.5 text-left font-serif text-base text-[#141413] transition hover:bg-black/[0.02]"
          >
            <LogOut className="h-4 w-4 text-[#E46747]" aria-hidden="true" />
            Log out
          </button>
        </form>
      </div>
    </div>
  );
}
