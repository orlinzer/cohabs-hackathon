"use client";

import {
  ArrowLeftRight,
  Ban,
  Bell,
  Building2,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  FolderLock,
  Globe,
  HeartHandshake,
  Home,
  Lock,
  Plane,
  Sparkles,
  UserCheck,
  UserCircle2,
  Video,
} from "lucide-react";
import {
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  BUDGET_OPTIONS,
  AVAILABILITY_SLOTS,
  WANT_TO_TRY_OPTIONS,
  formatWantToTryLabel,
  type AuthUserSummary,
  type AvailabilitySlot,
  type BudgetPref,
  type CommunityHouse,
  type CommunityMember,
  type DietaryTag,
  type GroupSizePref,
  type NotificationDelivery,
  type SocialScope,
} from "@/lib/community-types";
import {
  CohabsProfileArc,
} from "../cohabs-ui";
import {
  AlfredPushDigestModal,
} from "../notification-center-modal";
import {
  Switch,
} from "../ui/switch";
import Link from "next/link";
import { SubViewHeader } from "./shared";

const GROUP_SIZE_OPTIONS: { id: GroupSizePref; label: string }[] = [
  { id: "buddy", label: "2–3 Buddies" },
  { id: "small", label: "3–5 Small Group" },
  { id: "group", label: "6–8 Social" },
  { id: "any", label: "Any size" },
];

const DIETARY_OPTIONS: { id: DietaryTag; label: string }[] = [
  { id: "none", label: "No restriction" },
  { id: "vegetarian", label: "Vegetarian" },
  { id: "vegan", label: "Vegan" },
  { id: "pescetarian", label: "Pescetarian" },
];

function parseTimeWindow(windowStr?: string): [string, string] {
  if (!windowStr) return ["18:00", "22:00"];
  const parts = windowStr.split(/[-–]/).map((s) => s.trim());
  const start = parts[0] && /^\d{2}:\d{2}$/.test(parts[0]) ? parts[0] : "18:00";
  const end = parts[1] && /^\d{2}:\d{2}$/.test(parts[1]) ? parts[1] : "22:00";
  return [start, end];
}

export function SettingsViews({
  view,
  house,
  currentUser,
  activeMember,
  onNavigate,
  onUpdateProfile,
  onShowToast,
}: {
  view:
    | "settings"
    | "settings-contact"
    | "settings-emergency"
    | "settings-privacy"
    | "settings-push"
    | "settings-blocked"
    | "settings-matching"
    | "settings-availability"
    | "settings-alfred";
  house: CommunityHouse;
  currentUser: AuthUserSummary;
  activeMember: CommunityMember;
  onNavigate: (nextView: string) => void;
  onUpdateProfile: (patch: Record<string, unknown>) => Promise<void>;
  onOpenNotifications?: () => void;
  onShowToast: (msg: string) => void;
}) {
  const contactStorageKey = `cohabs_contact_${activeMember.id}`;
  const savedContactJson = useSyncExternalStore(
    (onStoreChange) => {
      window.addEventListener("storage", onStoreChange);
      window.addEventListener("cohabs:contact-updated", onStoreChange);
      return () => {
        window.removeEventListener("storage", onStoreChange);
        window.removeEventListener("cohabs:contact-updated", onStoreChange);
      };
    },
    () => window.localStorage.getItem(contactStorageKey) ?? "",
    () => "",
  );
  const savedContact = useMemo(() => {
    if (!savedContactJson) {
      return { prefix: "+32", phone: "0000000000" };
    }
    try {
      const parsed = JSON.parse(savedContactJson) as {
        prefix?: string;
        phone?: string;
      };
      return {
        prefix: parsed.prefix || "+32",
        phone: parsed.phone || "0000000000",
      };
    } catch {
      return { prefix: "+32", phone: "0000000000" };
    }
  }, [savedContactJson]);

  const [phoneDraft, setPhoneDraft] = useState<string | null>(null);
  const [prefixDraft, setPrefixDraft] = useState<string | null>(null);
  const prefix = prefixDraft ?? savedContact.prefix;
  const phone = phoneDraft ?? savedContact.phone;
  const [adjustTimesOpen, setAdjustTimesOpen] = useState(false);
  const [emergName, setEmergName] = useState("Sophie");
  const [emergLast, setEmergLast] = useState("Vermeulen");
  const [emergEmail, setEmergEmail] = useState("sophie.family@example.com");

  const [nickname, setNickname] = useState(currentUser.name);
  const [privacyDiscoverable, setPrivacyDiscoverable] = useState(true);
  const [privacyLastName, setPrivacyLastName] = useState(true);
  const [privacyAge, setPrivacyAge] = useState(true);
  const [privacyNationality, setPrivacyNationality] = useState(true);

  const [pushAll, setPushAll] = useState(true);
  const [pushRent, setPushRent] = useState(true);
  const [pushCommunity, setPushCommunity] = useState(true);
  const [pushInvite, setPushInvite] = useState(true);
  const [pushClub, setPushClub] = useState(true);

  const [initialStart, initialEnd] = parseTimeWindow(activeMember.preferredTimeWindow);
  const [prefStartDraft, setPrefStartDraft] = useState(initialStart);
  const [prefEndDraft, setPrefEndDraft] = useState(initialEnd);
  const [quietStartDraft, setQuietStartDraft] = useState(
    activeMember.quietHoursStart ?? "22:00",
  );
  const [quietEndDraft, setQuietEndDraft] = useState(
    activeMember.quietHoursEnd ?? "09:00",
  );
  const [pushPreviewOpen, setPushPreviewOpen] = useState(false);

  const activeScopes: SocialScope[] = useMemo(() => {
    if (activeMember.socialScopes && activeMember.socialScopes.length > 0) {
      return activeMember.socialScopes;
    }
    return [activeMember.socialScope ?? "city"];
  }, [activeMember.socialScope, activeMember.socialScopes]);

  function toggleSocialScope(scopeId: SocialScope) {
    const exists = activeScopes.includes(scopeId);
    const next = exists
      ? activeScopes.length > 1
        ? activeScopes.filter((s) => s !== scopeId)
        : activeScopes
      : [...activeScopes, scopeId];
    void onUpdateProfile({
      socialScopes: next,
      socialScope: next[0] ?? "city",
      openToCrossHouse: next.some((s) => s !== "house_only"),
    });
  }

  function toggleWantToTry(tag: string) {
    const exists = activeMember.wantToTry.includes(tag);
    const next = exists
      ? activeMember.wantToTry.filter((t) => t !== tag)
      : [...activeMember.wantToTry, tag];
    void onUpdateProfile({ wantToTry: next });
  }

  function toggleGroupSize(sizeId: GroupSizePref) {
    const current =
      activeMember.groupSizePrefs && activeMember.groupSizePrefs.length > 0
        ? activeMember.groupSizePrefs
        : [activeMember.groupSizePref ?? "small"];
    let next: GroupSizePref[];
    if (sizeId === "any") {
      next = ["any"];
    } else {
      const withoutAny = current.filter((s) => s !== "any");
      if (withoutAny.includes(sizeId)) {
        next =
          withoutAny.length > 1
            ? withoutAny.filter((s) => s !== sizeId)
            : withoutAny;
      } else {
        next = [...withoutAny, sizeId];
      }
    }
    void onUpdateProfile({
      groupSizePrefs: next,
      groupSizePref: next[0] ?? "small",
    });
  }

  function toggleSlot(slotId: AvailabilitySlot) {
    const exists = activeMember.availability.includes(slotId);
    const next = exists
      ? activeMember.availability.filter((s) => s !== slotId)
      : [...activeMember.availability, slotId];
    void onUpdateProfile({ availability: next });
  }

  if (view === "settings-contact") {
    return (
      <div className="flex flex-col gap-6 pb-8">
        <SubViewHeader title="My contact details" onBack={() => onNavigate("settings")} />
        <div className="flex flex-col gap-5">
          <div className="border-b border-[#E5DDD0] pb-3">
            <p className="text-xs font-medium text-[#141413]">Email</p>
            <p className="mt-1.5 text-sm text-[#6B655D]">{currentUser.email}</p>
            <p className="mt-1.5 text-[11px] text-[#8E877E]">
              If you need to change your email, please contact your Community Manager.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4 border-b border-[#E5DDD0] pb-3">
            <div>
              <p className="text-xs font-medium text-[#141413]">Prefix</p>
              <select
                aria-label="Phone prefix"
                value={prefix}
                onChange={(e) => setPrefixDraft(e.target.value)}
                className="mt-1.5 w-full bg-transparent text-sm text-[#141413] focus:outline-none"
              >
                <option>+32</option>
                <option>+33</option>
                <option>+44</option>
                <option>+972</option>
              </select>
            </div>
            <div className="col-span-2">
              <p className="text-xs font-medium text-[#141413]">Phone number</p>
              <input
                value={phone}
                placeholder="0000000000"
                onChange={(e) => setPhoneDraft(e.target.value)}
                className="mt-1.5 w-full bg-transparent text-sm text-[#141413] focus:outline-none"
              />
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            if (typeof window !== "undefined") {
              try {
                window.localStorage.setItem(
                  contactStorageKey,
                  JSON.stringify({ prefix, phone }),
                );
                window.dispatchEvent(new Event("cohabs:contact-updated"));
              } catch {
                // Ignore storage quota issues
              }
            }
            setPrefixDraft(null);
            setPhoneDraft(null);
            onShowToast("Contact details saved");
            onNavigate("settings");
          }}
          className="cohabs-cta-pill mt-auto h-12 w-full text-base"
        >
          Save
        </button>
      </div>
    );
  }

  if (view === "settings-emergency") {
    return (
      <div className="flex flex-col gap-5 pb-8">
        <SubViewHeader title="My emergency contact" onBack={() => onNavigate("settings")} />
        <div className="flex flex-col gap-4 divide-y divide-[#E5DDD0]">
          <div className="pb-2">
            <p className="text-xs font-medium text-[#141413]">Name</p>
            <input
              value={emergName}
              onChange={(e) => setEmergName(e.target.value)}
              className="mt-1 w-full bg-transparent text-sm text-[#141413] focus:outline-none"
            />
          </div>
          <div className="pt-2 pb-2">
            <p className="text-xs font-medium text-[#141413]">Last name</p>
            <input
              value={emergLast}
              onChange={(e) => setEmergLast(e.target.value)}
              className="mt-1 w-full bg-transparent text-sm text-[#141413] focus:outline-none"
            />
          </div>
          <div className="pt-2 pb-2">
            <p className="text-xs font-medium text-[#141413]">Email</p>
            <input
              value={emergEmail}
              onChange={(e) => setEmergEmail(e.target.value)}
              className="mt-1 w-full bg-transparent text-sm text-[#141413] focus:outline-none"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            onShowToast("Emergency contact saved");
            onNavigate("settings");
          }}
          className="cohabs-cta-pill h-12 w-full text-base"
        >
          Save
        </button>
      </div>
    );
  }

  if (view === "settings-privacy") {
    return (
      <div className="flex flex-col gap-5 pb-6">
        <SubViewHeader title="Privacy settings" onBack={() => onNavigate("settings")} />

        <div>
          <p className="text-xs font-semibold text-[#141413]">Profile preview</p>
          <p className="text-xs text-[#6B655D]">
            This is how other members will see you.
          </p>
          <div className="mt-3 flex items-center gap-3">
            <div className="scale-75 origin-left -my-6 -mr-6">
              <CohabsProfileArc
                completionPct={85}
                initials={currentUser.name.slice(0, 2).toUpperCase()}
                name={currentUser.name}
              />
            </div>
            <div>
              <p className="font-serif text-base font-medium text-[#141413]">
                {nickname}
              </p>
              {privacyLastName ? (
                <p className="text-xs text-[#6B655D]">{currentUser.name}</p>
              ) : null}
              <p className="text-xs text-[#6B655D]">
                {privacyAge ? "28 years old · " : ""}
                {privacyNationality ? house.city : "Cohabs resident"}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-end justify-between gap-3 border-y border-[#E5DDD0] py-3">
          <div className="min-w-0 flex-1">
            <div className="flex justify-between text-xs text-[#6B655D]">
              <span>Nickname</span>
              <span>{nickname.length}/256</span>
            </div>
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="mt-1 w-full bg-transparent text-sm text-[#141413] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => onShowToast("Nickname updated")}
            className="cohabs-outline-pill h-8 bg-white px-4 text-xs"
          >
            Save
          </button>
        </div>

        <div className="divide-y divide-[#E5DDD0]">
          {[
            {
              title: "Profile discoverability",
              desc: "When this option is turned on, anyone in the Cohabs community can find your profile.",
              checked: privacyDiscoverable,
              set: setPrivacyDiscoverable,
            },
            {
              title: "Last name",
              desc: "Shown only when you have no nickname.",
              checked: privacyLastName,
              set: setPrivacyLastName,
            },
            {
              title: "Age",
              desc: "When this option is off, you won't appear on the Birthdays page.",
              checked: privacyAge,
              set: setPrivacyAge,
            },
            {
              title: "Nationality",
              desc: "Visible in house demographics & community stats.",
              checked: privacyNationality,
              set: setPrivacyNationality,
            },
          ].map((row) => (
            <div key={row.title} className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <p className="text-sm font-semibold text-[#141413]">{row.title}</p>
                <p className="mt-0.5 text-xs text-[#6B655D]">{row.desc}</p>
              </div>
              <Switch
                checked={row.checked}
                onCheckedChange={row.set}
                aria-label={row.title}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (view === "settings-push") {
    return (
      <div className="flex flex-col gap-5 pb-6">
        <SubViewHeader title="Push notifications" onBack={() => onNavigate("settings")} />

        <div className="divide-y divide-[#E5DDD0]">
          <section className="pb-4">
            <h2 className="font-serif text-base font-medium text-[#141413]">
              Push Notifications
            </h2>
            <div className="mt-2.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#141413]">
                  Enable push notifications
                </p>
                <p className="text-xs text-[#6B655D]">
                  Receive notifications on this device.
                </p>
              </div>
              <Switch
                checked={pushAll}
                onCheckedChange={setPushAll}
                aria-label="Enable push notifications"
              />
            </div>
          </section>

          <section className="py-4">
            <h2 className="font-serif text-base font-medium text-[#141413]">
              Rent and Lease
            </h2>
            <div className="mt-2.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#141413]">Rent due soon</p>
                <p className="text-xs text-[#6B655D]">
                  Notify me 7 days before my payment due date.
                </p>
              </div>
              <Switch
                checked={pushRent}
                onCheckedChange={setPushRent}
                aria-label="Rent due soon"
              />
            </div>
          </section>

          <section className="py-4">
            <h2 className="font-serif text-base font-medium text-[#141413]">Events</h2>
            <div className="mt-3 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[#141413]">
                    Community announcements
                  </p>
                  <p className="text-xs text-[#6B655D]">
                    Notify me about Cohabs events and clubs.
                  </p>
                </div>
                <Switch
                  checked={pushCommunity}
                  onCheckedChange={setPushCommunity}
                  aria-label="Community announcements"
                />
              </div>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[#141413]">
                    Event invitation
                  </p>
                  <p className="text-xs text-[#6B655D]">
                    Notify me when someone invites me to join an event.
                  </p>
                </div>
                <Switch
                  checked={pushInvite}
                  onCheckedChange={setPushInvite}
                  aria-label="Event invitation"
                />
              </div>
            </div>
          </section>

          <section className="py-4">
            <h2 className="font-serif text-base font-medium text-[#141413]">Clubs</h2>
            <div className="mt-2.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#141413]">Club invitation</p>
                <p className="text-xs text-[#6B655D]">
                  Notify me when someone invites me to join a club.
                </p>
              </div>
              <Switch
                checked={pushClub}
                onCheckedChange={setPushClub}
                aria-label="Club invitation"
              />
            </div>
          </section>

          <section className="pt-4">
            <h2 className="font-serif text-base font-medium text-[#141413]">
              Meetups &amp; Alfred
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("settings-alfred")}
              className="mt-2 flex w-full items-center justify-between py-2 text-left transition hover:bg-black/[0.02]"
            >
              <div>
                <p className="text-sm font-medium text-[#141413]">
                  Meetup &amp; Alfred notification settings
                </p>
                <p className="text-xs text-[#6B655D]">
                  Manage weekly caps, summary delivery, and quiet hours.
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
            </button>
          </section>
        </div>
      </div>
    );
  }

  if (view === "settings-blocked") {
    return (
      <div className="flex flex-col gap-5 pb-6">
        <SubViewHeader title="Blocked members" onBack={() => onNavigate("settings")} />
        <p className="py-12 text-center text-sm text-[#6B655D]">
          You haven&apos;t blocked anyone.
        </p>
      </div>
    );
  }

  if (view === "settings-matching") {
    return (
      <div className="flex flex-col gap-5 pb-6">
        <SubViewHeader
          title="Matching & social scope"
          onBack={() => onNavigate("settings")}
        />

        <div className="divide-y divide-[#E5DDD0] border-t border-[#E5DDD0]">
          <div className="flex items-center justify-between gap-4 py-3.5">
            <div className="flex items-center gap-3">
              {activeMember.isAwayThisWeek ? (
                <Plane className="h-4 w-4 text-[#E46747]" aria-hidden="true" />
              ) : (
                <Home className="h-4 w-4 text-[#3D5A45]" aria-hidden="true" />
              )}
              <div>
                <p className="text-sm font-semibold text-[#141413]">
                  {activeMember.isAwayThisWeek
                    ? "Away from Cohabs this week"
                    : `In ${house.city} this week (open to Meetups)`}
                </p>
                <p className="text-xs text-[#6B655D]">
                  Automatically pauses event suggestions while traveling.
                </p>
              </div>
            </div>
            <Switch
              checked={!activeMember.isAwayThisWeek}
              onCheckedChange={(inTown) =>
                void onUpdateProfile({ isAwayThisWeek: !inTown })
              }
              aria-label="In town this week"
            />
          </div>

          <div className="py-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#6B655D]">
              Matching Social Scope (select one or more)
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {[
                { id: "house_only" as const, label: "My House", Icon: Home },
                { id: "city" as const, label: `All ${house.city}`, Icon: Globe },
                { id: "global_virtual" as const, label: "Virtual", Icon: Video },
              ].map(({ id, label, Icon }) => {
                const active = activeScopes.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleSocialScope(id)}
                    className={`inline-flex h-10 items-center justify-center gap-1 rounded-full border text-xs font-medium ${
                      active
                        ? "border-[#C9AE7E] bg-[#EFE2C4] font-semibold text-[#141413]"
                        : "border-[#E5DDD0] bg-white text-[#5E5A54]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="py-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#6B655D]">
              Group Size Preference (select one or more)
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {GROUP_SIZE_OPTIONS.map((opt) => {
                const selectedSizes =
                  activeMember.groupSizePrefs &&
                  activeMember.groupSizePrefs.length > 0
                    ? activeMember.groupSizePrefs
                    : [activeMember.groupSizePref ?? "small"];
                const active = selectedSizes.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleGroupSize(opt.id)}
                    className={`rounded-full border px-3 py-2 text-xs transition ${
                      active
                        ? "border-[#C9AE7E] bg-[#EFE2C4] font-semibold text-[#141413]"
                        : "border-[#E5DDD0] bg-white text-[#5E5A54]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="py-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#6B655D]">
              Meetup Budget Preference
            </p>
            <p className="mt-0.5 text-xs text-[#6B655D]">
              Used as a hard filter when matching paid venues vs free house or outdoor meetups.
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {BUDGET_OPTIONS.map((opt) => {
                const active = (activeMember.budgetPref ?? "any") === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      void onUpdateProfile({ budgetPref: opt.id as BudgetPref })
                    }
                    className={`rounded-full border px-3 py-2 text-xs transition ${
                      active
                        ? "border-[#C9AE7E] bg-[#EFE2C4] font-semibold text-[#141413]"
                        : "border-[#E5DDD0] bg-white text-[#5E5A54]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="py-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#6B655D]">
              Dietary Preference (cooking &amp; food meetups only)
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {DIETARY_OPTIONS.map((opt) => {
                const active = activeMember.dietary === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => void onUpdateProfile({ dietary: opt.id })}
                    className={active ? "cohabs-chip-selected" : "cohabs-chip"}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="py-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#6B655D]">
              Want to Try or Learn
            </p>
            <p className="mt-0.5 text-xs text-[#6B655D]">
              Alfred pairs curious beginners together so no one feels out of place.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {WANT_TO_TRY_OPTIONS.map((tag) => {
                const selected = activeMember.wantToTry.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleWantToTry(tag)}
                    className={selected ? "cohabs-chip-selected" : "cohabs-chip"}
                  >
                    {formatWantToTryLabel(tag)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="py-4">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-medium text-[#141413]">
                <Building2 className="h-4 w-4" aria-hidden="true" />
                {house.name} · {activeMember.room}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EFEAE2] px-2.5 py-0.5 text-[10px] font-semibold text-[#6B655D]">
                <Lock className="h-3 w-3" aria-hidden="true" />
                Admin assigned
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (view === "settings-availability") {
    return (
      <div className="flex flex-col gap-5 pb-6">
        <SubViewHeader
          title="Availability & free hours"
          onBack={() => onNavigate("settings")}
        />
        <p className="text-xs text-[#6B655D]">
          Pick when you are usually free — Alfred only proposes meetups in overlapping hours.
        </p>

        <div className="grid grid-cols-2 gap-2">
          {AVAILABILITY_SLOTS.map((slot) => {
            const active = activeMember.availability.includes(slot.id);
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => toggleSlot(slot.id)}
                className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                  active
                    ? "border-[#C9AE7E] bg-[#EFE2C4] font-semibold text-[#141413]"
                    : "border-[#E5DDD0] bg-white text-[#5E5A54]"
                }`}
              >
                <span>{slot.shortLabel}</span>
                {active ? <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : null}
              </button>
            );
          })}
        </div>

        <div className="rounded-xl border border-[#E5DDD0] bg-white p-4">
          <button
            type="button"
            onClick={() => setAdjustTimesOpen((prev) => !prev)}
            className="flex w-full items-center justify-between text-left"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#6B655D]">
                Adjust times
              </p>
              <p className="mt-0.5 text-xs text-[#141413]">
                Preferred hours: {prefStartDraft} – {prefEndDraft}
              </p>
            </div>
            <ChevronDown
              className={`h-4 w-4 text-[#141413] transition-transform ${
                adjustTimesOpen ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>

          {adjustTimesOpen ? (
            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[#E5DDD0] pt-3">
              <label className="flex flex-col gap-1 text-xs text-[#6B655D]">
                From
                <input
                  type="time"
                  value={prefStartDraft}
                  onChange={(e) => {
                    const v = e.target.value;
                    setPrefStartDraft(v);
                    if (/^\d{2}:\d{2}$/.test(v) && /^\d{2}:\d{2}$/.test(prefEndDraft)) {
                      void onUpdateProfile({ preferredTimeWindow: `${v}-${prefEndDraft}` });
                    }
                  }}
                  className="h-9 rounded-lg border border-[#DDD5C9] bg-[#FAF8F5] px-2.5 text-xs text-[#141413]"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-[#6B655D]">
                Until
                <input
                  type="time"
                  value={prefEndDraft}
                  onChange={(e) => {
                    const v = e.target.value;
                    setPrefEndDraft(v);
                    if (/^\d{2}:\d{2}$/.test(prefStartDraft) && /^\d{2}:\d{2}$/.test(v)) {
                      void onUpdateProfile({ preferredTimeWindow: `${prefStartDraft}-${v}` });
                    }
                  }}
                  className="h-9 rounded-lg border border-[#DDD5C9] bg-[#FAF8F5] px-2.5 text-xs text-[#141413]"
                />
              </label>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  if (view === "settings-alfred") {
    return (
      <div className="flex flex-col gap-5 pb-6">
        <SubViewHeader
          title="Alfred notifications"
          onBack={() => onNavigate("settings")}
        />

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5DDD0] bg-white p-4">
          <div>
            <p className="text-sm font-semibold text-[#141413]">
              Pause / Snooze Alfred Meetups
            </p>
            <p className="mt-0.5 text-xs text-[#6B655D]">
              Temporarily pause new meetup prompts while keeping existing group chats.
            </p>
          </div>
          <Switch
            checked={Boolean(activeMember.suggestionsPaused)}
            onCheckedChange={(checked) =>
              void onUpdateProfile({ suggestionsPaused: checked })
            }
            aria-label="Pause or snooze Alfred Meetups"
          />
        </div>

        <div className="divide-y divide-[#E5DDD0] border-y border-[#E5DDD0]">
          <div className="py-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#6B655D]">
              Push &amp; Summary Notifications per Week
            </p>
            <div className="mt-2.5 flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => void onUpdateProfile({ weeklyNotificationCap: n })}
                  className={`h-9 flex-1 rounded-full border text-xs font-semibold ${
                    (activeMember.weeklyNotificationCap ?? 3) === n
                      ? "border-[#C9AE7E] bg-[#EFE2C4] text-[#141413]"
                      : "border-[#E5DDD0] bg-white text-[#141413]"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="py-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#6B655D]">
              Delivery Mode
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {(
                [
                  { id: "instant", label: "Instant Push" },
                  { id: "batched_digest", label: "Daily / Weekly Summary" },
                  { id: "in_app_only", label: "In-App Only" },
                ] as { id: NotificationDelivery; label: string }[]
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => void onUpdateProfile({ notificationDelivery: mode.id })}
                  className={`rounded-xl border px-2 py-2 text-[11px] font-medium ${
                    (activeMember.notificationDelivery ?? "batched_digest") === mode.id
                      ? "border-[#C9AE7E] bg-[#EFE2C4] font-semibold text-[#141413]"
                      : "border-[#E5DDD0] bg-white text-[#6B655D]"
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 py-4">
            <span className="flex items-center gap-1.5 text-sm font-medium text-[#141413]">
              <Clock className="h-4 w-4 text-[#3D5A45]" aria-hidden="true" />
              Quiet Hours
            </span>
            <div className="flex items-center gap-1.5">
              <input
                type="time"
                value={quietStartDraft}
                onChange={(e) => {
                  setQuietStartDraft(e.target.value);
                  if (/^\d{2}:\d{2}$/.test(e.target.value)) {
                    void onUpdateProfile({ quietHoursStart: e.target.value });
                  }
                }}
                aria-label="Quiet hours start"
                className="h-9 rounded-lg border border-[#DDD5C9] bg-white px-2 text-xs"
              />
              <span className="text-xs text-[#6B655D]">to</span>
              <input
                type="time"
                value={quietEndDraft}
                onChange={(e) => {
                  setQuietEndDraft(e.target.value);
                  if (/^\d{2}:\d{2}$/.test(e.target.value)) {
                    void onUpdateProfile({ quietHoursEnd: e.target.value });
                  }
                }}
                aria-label="Quiet hours end"
                className="h-9 rounded-lg border border-[#DDD5C9] bg-white px-2 text-xs"
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPushPreviewOpen(true)}
          className="cohabs-cta-pill h-11 w-full px-5 text-sm"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Preview Summary / Test Push
        </button>

        <AlfredPushDigestModal
          open={pushPreviewOpen}
          onClose={() => setPushPreviewOpen(false)}
        />
      </div>
    );
  }

  // Root Settings menu (exact mirror of img_76 + new Meetups & Alfred section)
  return (
    <div className="flex flex-col gap-5 pb-6">
      <SubViewHeader title="Settings" onBack={() => onNavigate("you")} />

      <div className="divide-y divide-[#E5DDD0]">
        <section className="pb-4">
          <h2 className="font-serif text-base font-medium text-[#141413]">
            Account settings
          </h2>
          <div className="mt-2 flex flex-col">
            <button
              type="button"
              onClick={() => onNavigate("settings-contact")}
              className="flex items-center justify-between py-3 text-left text-sm text-[#141413] hover:bg-black/[0.02]"
            >
              <span className="flex items-center gap-3">
                <UserCircle2 className="h-4 w-4" aria-hidden="true" />
                My contact details
              </span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate("settings-emergency")}
              className="flex items-center justify-between py-3 text-left text-sm text-[#141413] hover:bg-black/[0.02]"
            >
              <span className="flex items-center gap-3">
                <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                My emergency contact
              </span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <Link
              href="/login?switch=1"
              className="flex items-center justify-between py-3 text-sm text-[#141413] hover:bg-black/[0.02]"
            >
              <span className="flex items-center gap-3">
                <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                Switch user
              </span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="py-4">
          <h2 className="font-serif text-base font-medium text-[#141413]">
            Preferences
          </h2>
          <div className="mt-2 flex flex-col">
            <button
              type="button"
              onClick={() => onNavigate("settings-privacy")}
              className="flex items-center justify-between py-3 text-left text-sm text-[#141413] hover:bg-black/[0.02]"
            >
              <span className="flex items-center gap-3">
                <Lock className="h-4 w-4" aria-hidden="true" />
                Privacy settings
              </span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate("settings-push")}
              className="flex items-center justify-between py-3 text-left text-sm text-[#141413] hover:bg-black/[0.02]"
            >
              <span className="flex items-center gap-3">
                <Bell className="h-4 w-4" aria-hidden="true" />
                Push notifications
              </span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate("settings-blocked")}
              className="flex items-center justify-between py-3 text-left text-sm text-[#141413] hover:bg-black/[0.02]"
            >
              <span className="flex items-center gap-3">
                <Ban className="h-4 w-4" aria-hidden="true" />
                Blocked members
              </span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* Dedicated Meetups & Alfred section organized identically to Cohabs Settings */}
        <section className="py-4">
          <h2 className="font-serif text-base font-medium text-[#141413]">
            Meetups &amp; Alfred
          </h2>
          <div className="mt-2 flex flex-col">
            <button
              type="button"
              onClick={() => onNavigate("settings-matching")}
              className="flex items-center justify-between py-3 text-left text-sm text-[#141413] hover:bg-black/[0.02]"
            >
              <span className="flex items-center gap-3">
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                Matching &amp; social scope
              </span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate("settings-availability")}
              className="flex items-center justify-between py-3 text-left text-sm text-[#141413] hover:bg-black/[0.02]"
            >
              <span className="flex items-center gap-3">
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
                Availability &amp; free hours
              </span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate("settings-alfred")}
              className="flex items-center justify-between py-3 text-left text-sm text-[#141413] hover:bg-black/[0.02]"
            >
              <span className="flex items-center gap-3">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Alfred notifications &amp; quiet hours
              </span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>

        <section className="pt-4">
          <h2 className="font-serif text-base font-medium text-[#141413]">Legal</h2>
          <div className="mt-2 flex flex-col">
            <button
              type="button"
              onClick={() => onShowToast("Cohabs Terms of service opened")}
              className="flex items-center justify-between py-3 text-left text-sm text-[#141413] hover:bg-black/[0.02]"
            >
              <span className="flex items-center gap-3">
                <FileText className="h-4 w-4" aria-hidden="true" />
                Terms of service
              </span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onShowToast("Cohabs Data privacy policy opened")}
              className="flex items-center justify-between py-3 text-left text-sm text-[#141413] hover:bg-black/[0.02]"
            >
              <span className="flex items-center gap-3">
                <FolderLock className="h-4 w-4" aria-hidden="true" />
                Data privacy
              </span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
