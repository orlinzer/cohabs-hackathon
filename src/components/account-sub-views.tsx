"use client";

import {
  ArrowLeft,
  ArrowLeftRight,
  Ban,
  Bell,
  Building2,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  Copy,
  DoorOpen,
  ExternalLink,
  FileText,
  Files,
  FolderLock,
  Globe,
  HeartHandshake,
  Home,
  Languages,
  List,
  ListChecks,
  Lock,
  MapPin,
  Plane,
  ReceiptText,
  Search,
  ShoppingCart,
  Sparkles,
  UserCheck,
  UserCircle2,
  Video,
  Wallet,
  X,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  COHABS_FEEDBACK_ITEMS,
  COHABS_INTEREST_CATEGORIES,
  COHABS_LANGUAGES,
  COHABS_MILESTONE_GROUPS,
  DEFAULT_HOTSPOTS,
  getHouseStayMockDetails,
  TOTAL_MILESTONE_BADGES,
  type CohabsChatMessage,
  type CohabsChatThread,
  type MilestoneBadgeItem,
  type MilestoneCategoryGroup,
} from "@/lib/cohabs-profile-catalog";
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
import { CohabsThreadOverlay } from "./cohabs-chat-views";
import {
  AlfredClocheIcon,
  CohabsProfileArc,
  CohabsStayDiningHero,
  FeedbackMoodFace,
} from "./cohabs-ui";
import { AlfredPushDigestModal } from "./notification-center-modal";
import { Switch } from "./ui/switch";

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

export function EditProfileSubView({
  view,
  currentUser,
  activeMember,
  initials,
  onNavigate,
  onSaveInterests,
  onShowToast,
}: {
  view: "edit-profile" | "edit-details" | "edit-hotspots";
  currentUser: AuthUserSummary;
  activeMember: CommunityMember;
  initials: string;
  onNavigate: (nextView: string) => void;
  onSaveInterests: (next: string[]) => void;
  onShowToast: (msg: string) => void;
}) {
  const [nickname, setNickname] = useState(currentUser.name.split(" ")[0]);
  const [bio, setBio] = useState(
    `Living at Cohabs ${activeMember.houseId.replace("-", " ")} — always up for great coffee, neighborhood walks, and house dinners.`,
  );
  const [birthDate, setBirthDate] = useState("1995-01-01");
  const [gender, setGender] = useState("Female");
  const [pronouns, setPronouns] = useState("she/her");
  const [nationality, setNationality] = useState("Belgian");
  const [instagram, setInstagram] = useState("");
  const [xHandle, setXHandle] = useState("");

  const [hotspots, setHotspots] = useState(DEFAULT_HOTSPOTS);
  const [spotQuery, setSpotQuery] = useState("");

  const [sheet, setSheet] = useState<"languages" | "interests" | null>(null);
  const [languages, setLanguages] = useState<string[]>(["English", "French"]);
  const [langQuery, setLangQuery] = useState("");
  const [interestQuery, setInterestQuery] = useState("");
  const [interestDraft, setInterestDraft] = useState<string[]>(activeMember.interests);
  const [viewSelectedOnly, setViewSelectedOnly] = useState(false);

  const filteredLanguages = useMemo(() => {
    const q = langQuery.trim().toLowerCase();
    return q
      ? COHABS_LANGUAGES.filter((l) => l.label.toLowerCase().includes(q))
      : COHABS_LANGUAGES;
  }, [langQuery]);

  if (view === "edit-details") {
    return (
      <div className="flex flex-col gap-5 pb-20">
        <SubViewHeader
          title="My details"
          onBack={() => onNavigate("edit-profile")}
        />

        <div className="flex flex-col gap-4 divide-y divide-[#E5DDD0]">
          <div className="pb-3">
            <label className="text-xs font-medium text-[#141413]">Name</label>
            <p className="mt-1.5 text-sm text-[#6B655D]">{currentUser.name}</p>
            <p className="mt-1 text-[11px] text-[#8E877E]">
              If you wish to hide your last name, you can do so in your privacy settings
            </p>
          </div>

          <div className="pt-3 pb-3">
            <div className="flex items-center justify-between text-xs text-[#6B655D]">
              <label htmlFor="edit-nickname" className="font-medium text-[#141413]">
                Nickname
              </label>
              <span>{nickname.length}/256</span>
            </div>
            <input
              id="edit-nickname"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="mt-1.5 w-full bg-transparent text-sm text-[#141413] focus:outline-none"
            />
          </div>

          <div className="pt-3 pb-3">
            <label htmlFor="edit-bio" className="text-xs font-medium text-[#141413]">
              Bio
            </label>
            <textarea
              id="edit-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="mt-1.5 w-full resize-none bg-transparent text-sm leading-relaxed text-[#141413] focus:outline-none"
            />
          </div>

          <div className="pt-3 pb-3">
            <label htmlFor="edit-dob" className="text-xs font-medium text-[#141413]">
              Date of birth
            </label>
            <input
              id="edit-dob"
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="mt-1.5 w-full bg-transparent text-sm text-[#141413] focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-[#8E877E]">
              If you wish to hide your age, you can do so in your privacy settings
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-3 pb-3">
            <div>
              <p className="text-xs font-medium text-[#141413]">Gender</p>
              <div className="mt-1.5 flex items-center justify-between text-sm text-[#141413]">
                <select
                  aria-label="Gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full appearance-none bg-transparent focus:outline-none"
                >
                  <option>Female</option>
                  <option>Male</option>
                  <option>Non-binary</option>
                </select>
                <ChevronDown className="h-4 w-4 text-[#6B655D]" aria-hidden="true" />
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-[#141413]">Pronouns</p>
              <div className="mt-1.5 flex items-center justify-between text-sm text-[#141413]">
                <select
                  aria-label="Pronouns"
                  value={pronouns}
                  onChange={(e) => setPronouns(e.target.value)}
                  className="w-full appearance-none bg-transparent focus:outline-none"
                >
                  <option>she/her</option>
                  <option>he/him</option>
                  <option>they/them</option>
                </select>
                <ChevronDown className="h-4 w-4 text-[#6B655D]" aria-hidden="true" />
              </div>
            </div>
          </div>

          <div className="pt-3 pb-3">
            <p className="text-xs font-medium text-[#141413]">Nationality</p>
            <div className="mt-1.5 flex items-center justify-between text-sm text-[#141413]">
              <select
                aria-label="Nationality"
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                className="w-full appearance-none bg-transparent focus:outline-none"
              >
                <option>Belgian</option>
                <option>French</option>
                <option>Spanish</option>
                <option>German</option>
                <option>Israeli</option>
                <option>British</option>
              </select>
              <ChevronDown className="h-4 w-4 text-[#6B655D]" aria-hidden="true" />
            </div>
          </div>

          <div className="pt-3 pb-2 flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[#141413] text-xs font-bold">
              IG
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-[#141413]">Instagram</p>
              <input
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="Tap to add"
                className="w-full bg-transparent text-sm text-[#141413] placeholder:text-[#A39B90] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-3 pb-2 flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[#141413] text-xs font-bold">
              X
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-[#141413]">X</p>
              <input
                value={xHandle}
                onChange={(e) => setXHandle(e.target.value)}
                placeholder="Tap to add"
                className="w-full bg-transparent text-sm text-[#141413] placeholder:text-[#A39B90] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onShowToast("Profile details saved");
            onNavigate("edit-profile");
          }}
          className="cohabs-cta-pill h-12 w-full px-5 text-base"
        >
          Save changes
        </button>
      </div>
    );
  }

  if (view === "edit-hotspots") {
    const visibleSpots = hotspots.filter((spot) =>
      spotQuery.trim()
        ? `${spot.name} ${spot.category}`.toLowerCase().includes(spotQuery.trim().toLowerCase())
        : true,
    );
    return (
      <div className="flex flex-col gap-4 pb-8">
        <SubViewHeader
          title="Your favourite spots"
          onBack={() => onNavigate("edit-profile")}
        />
        <div className="flex h-11 items-center gap-2 rounded-full border border-[#E5DDD0] bg-[#EFE9DF]/70 px-4">
          <Search className="h-4 w-4 text-[#6B655D]" aria-hidden="true" />
          <input
            value={spotQuery}
            onChange={(e) => setSpotQuery(e.target.value)}
            placeholder="Search spots"
            className="w-full bg-transparent text-sm text-[#141413] placeholder:text-[#6B655D] focus:outline-none"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          {visibleSpots.map((spot) => (
            <div key={spot.id} className="flex flex-col items-center text-center">
              <div className="relative flex aspect-square w-full items-center justify-center rounded-sm bg-[#D8D8D8]">
                <MapPin className="h-7 w-7 text-[#141413]" aria-hidden="true" />
                <button
                  type="button"
                  aria-label={`Remove ${spot.name}`}
                  onClick={() =>
                    setHotspots((prev) => prev.filter((item) => item.id !== spot.id))
                  }
                  className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full border border-[#141413] bg-white text-[#141413]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <p className="mt-2 font-serif text-sm font-medium text-[#141413]">
                {spot.name}
              </p>
              <p className="text-xs text-[#6B655D]">{spot.category}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 pb-6">
      <SubViewHeader title="Edit profile" onBack={() => onNavigate("you")} />

      <div className="relative overflow-hidden rounded-sm border border-[#E5DDD0] bg-[#2E4A3E] py-12 text-center text-[#FAF8F5]">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border-2 border-white/60 bg-white/10 font-serif text-3xl font-semibold">
          {initials}
        </div>
        <p className="mt-2 font-serif text-lg">{currentUser.name}</p>
        <button
          type="button"
          onClick={() => onNavigate("edit-details")}
          className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#141413] bg-white px-4 py-1.5 text-xs font-medium text-[#141413] shadow-xs"
        >
          Edit
        </button>
      </div>

      {/* 12-pill progress bar matching img_46 */}
      <div>
        <div className="grid grid-cols-12 gap-1.5">
          {Array.from({ length: 12 }).map((_, idx) => (
            <span
              key={idx}
              className={`h-6 rounded-md ${idx < 10 ? "bg-[#79C79B]" : "bg-[#E3DDD2]"}`}
            />
          ))}
        </div>
        <p className="mt-2 text-xs text-[#6B655D]">
          A complete profile helps us better recommend you clubs and events to join,
          and connect you with the right people.
        </p>
      </div>

      <div className="divide-y divide-[#E5DDD0] border-t border-[#E5DDD0]">
        <button
          type="button"
          onClick={() => onNavigate("edit-details")}
          className="flex w-full items-center justify-between py-3.5 text-left hover:bg-black/[0.02]"
        >
          <span className="flex items-center gap-3 font-serif text-base text-[#141413]">
            <UserCircle2 className="h-4 w-4" aria-hidden="true" />
            My details
          </span>
          <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate("edit-hotspots")}
          className="flex w-full items-center justify-between py-3.5 text-left hover:bg-black/[0.02]"
        >
          <span className="flex items-center gap-3 font-serif text-base text-[#141413]">
            <MapPin className="h-4 w-4" aria-hidden="true" />
            Your hotspots
          </span>
          <span className="flex items-center gap-2">
            <span className="rounded-full bg-[#BCE1C8] px-2.5 py-0.5 text-[10px] font-semibold text-[#141413]">
              {hotspots.length} ANSWERS
            </span>
            <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSheet("languages")}
          className="flex w-full items-center justify-between py-3.5 text-left hover:bg-black/[0.02]"
        >
          <span className="flex items-center gap-3 font-serif text-base text-[#141413]">
            <Languages className="h-4 w-4" aria-hidden="true" />
            Languages I speak
          </span>
          <span className="flex items-center gap-2">
            <span className="rounded-full bg-[#BCE1C8] px-2.5 py-0.5 text-[10px] font-semibold text-[#141413]">
              {languages.length} ANSWERS
            </span>
            <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setInterestDraft(activeMember.interests);
            setViewSelectedOnly(false);
            setSheet("interests");
          }}
          className="flex w-full items-center justify-between py-3.5 text-left hover:bg-black/[0.02]"
        >
          <span className="flex items-center gap-3 font-serif text-base text-[#141413]">
            <ListChecks className="h-4 w-4" aria-hidden="true" />
            My interests
          </span>
          <span className="flex items-center gap-2">
            <span className="rounded-full bg-[#BCE1C8] px-2.5 py-0.5 text-[10px] font-semibold text-[#141413]">
              {activeMember.interests.length} ANSWERS
            </span>
            <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
          </span>
        </button>
      </div>

      {/* Bottom Sheet: Languages I speak (img_50 - img_56) */}
      {sheet === "languages" ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Languages I speak"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#141413]/45 sm:items-center"
          onClick={() => setSheet(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[82vh] w-full max-w-md flex-col rounded-t-3xl bg-[#F8F1E7] p-5 shadow-2xl sm:rounded-3xl"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#141413]/40" />
            <div className="relative flex items-center justify-center">
              <h2 className="font-serif text-lg font-medium text-[#141413]">
                Languages I speak
              </h2>
              <button
                type="button"
                aria-label="Close languages"
                onClick={() => setSheet(null)}
                className="absolute right-0 text-[#141413]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-3 flex h-10 items-center gap-2 rounded-full border border-[#E5DDD0] bg-[#EFE9DF]/70 px-3.5">
              <Search className="h-4 w-4 text-[#6B655D]" aria-hidden="true" />
              <input
                value={langQuery}
                onChange={(e) => setLangQuery(e.target.value)}
                placeholder="Search languages"
                className="w-full bg-transparent text-xs text-[#141413] placeholder:text-[#6B655D] focus:outline-none"
              />
            </div>

            <div className="mt-4 flex-1 overflow-y-auto pr-1">
              <p className="mb-2 text-center text-xs font-semibold text-[#141413]">
                {langQuery.trim() ? "Matching languages" : "Most popular"}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {filteredLanguages.map((lang) => {
                  const selected = languages.includes(lang.id);
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() =>
                        setLanguages((prev) =>
                          prev.includes(lang.id)
                            ? prev.filter((item) => item !== lang.id)
                            : [...prev, lang.id],
                        )
                      }
                      className={selected ? "cohabs-chip-selected" : "cohabs-chip"}
                    >
                      <span>{lang.label}</span>
                      <span aria-hidden="true">{lang.flag}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onShowToast(`Saved ${languages.length} languages`);
                setSheet(null);
              }}
              className="cohabs-cta-pill mt-4 h-11 w-full px-5 text-sm"
            >
              Done
            </button>
          </div>
        </div>
      ) : null}

      {/* Bottom Sheet: My interests (img_57 - img_63) */}
      {sheet === "interests" ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="My interests"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#141413]/45 sm:items-center"
          onClick={() => setSheet(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[84vh] w-full max-w-md flex-col rounded-t-3xl bg-[#F8F1E7] p-5 shadow-2xl sm:rounded-3xl"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#141413]/40" />
            <div className="relative flex items-center justify-center">
              <h2 className="font-serif text-lg font-medium text-[#141413]">
                My interests
              </h2>
              <button
                type="button"
                aria-label="Close interests"
                onClick={() => setSheet(null)}
                className="absolute right-0 text-[#141413]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-3 flex h-10 items-center gap-2 rounded-full border border-[#E5DDD0] bg-[#EFE9DF]/70 px-3.5">
              <Search className="h-4 w-4 text-[#6B655D]" aria-hidden="true" />
              <input
                value={interestQuery}
                onChange={(e) => setInterestQuery(e.target.value)}
                placeholder="Search interests"
                className="w-full bg-transparent text-xs text-[#141413] placeholder:text-[#6B655D] focus:outline-none"
              />
            </div>

            <div className="mt-4 flex-1 space-y-5 overflow-y-auto pr-1">
              {viewSelectedOnly ? (
                <div className="flex flex-wrap justify-center gap-2 pt-2">
                  {interestDraft.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() =>
                        setInterestDraft((prev) => prev.filter((item) => item !== tag))
                      }
                      className="cohabs-chip-selected"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              ) : (
                COHABS_INTEREST_CATEGORIES.map((group) => {
                  const items = group.items.filter((item) =>
                    interestQuery.trim()
                      ? item.label.toLowerCase().includes(interestQuery.trim().toLowerCase())
                      : true,
                  );
                  if (items.length === 0) return null;
                  return (
                    <div key={group.id}>
                      <p className="mb-2 text-center text-xs font-semibold text-[#141413]">
                        {group.title}
                      </p>
                      <div className="flex flex-wrap justify-center gap-2">
                        {items.map((item) => {
                          const selected = interestDraft.includes(item.id);
                          return (
                            <button
                              key={`${group.id}-${item.id}`}
                              type="button"
                              onClick={() =>
                                setInterestDraft((prev) =>
                                  prev.includes(item.id)
                                    ? prev.filter((x) => x !== item.id)
                                    : [...prev, item.id],
                                )
                              }
                              className={selected ? "cohabs-chip-selected" : "cohabs-chip"}
                            >
                              {item.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <p className="mt-3 text-center text-xs font-medium text-[#141413]">
              {interestDraft.length}/10 selected
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setViewSelectedOnly((prev) => !prev)}
                className="cohabs-outline-pill h-11 bg-white text-sm"
              >
                {viewSelectedOnly ? "Keep selecting" : "View selection"}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveInterests(interestDraft);
                  setSheet(null);
                }}
                className="cohabs-cta-pill h-11 text-sm"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function MilestonesSubView({
  onBack,
}: {
  onBack: () => void;
}) {
  const [activeGroup, setActiveGroup] = useState<MilestoneCategoryGroup | null>(null);

  return (
    <div className="flex flex-col gap-5 pb-6">
      <SubViewHeader title="Milestones" onBack={onBack} />

      <div className="grid grid-cols-2 divide-x divide-[#E5DDD0] border-b border-[#E5DDD0] pb-4 text-center">
        <div>
          <p className="text-xs text-[#6B655D]">Badges earned</p>
          <p className="mt-1 font-serif text-4xl font-normal text-[#141413]">0</p>
        </div>
        <div>
          <p className="text-xs text-[#6B655D]">Badges available</p>
          <p className="mt-1 font-serif text-4xl font-normal text-[#141413]">
            {TOTAL_MILESTONE_BADGES}
          </p>
        </div>
      </div>

      <section className="text-center">
        <p className="text-left text-xs font-medium text-[#141413]">Your badges gallery</p>
        <p className="mt-4 font-serif text-sm font-semibold text-[#141413]">
          Nothing here yet — but not for long
        </p>
        <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-[#6B655D]">
          Earn your first badge and it lands here in full color.{" "}
          {TOTAL_MILESTONE_BADGES} are waiting to be unlocked.
        </p>
      </section>

      <div className="divide-y divide-[#E5DDD0] border-t border-[#E5DDD0]">
        {COHABS_MILESTONE_GROUPS.map((group) => (
          <button
            key={group.id}
            type="button"
            onClick={() => setActiveGroup(group)}
            className="flex w-full flex-col py-5 text-left transition hover:bg-black/[0.015]"
          >
            <div className="flex w-full items-center justify-between">
              <div>
                <h2 className="font-serif text-base font-medium text-[#141413]">
                  {group.title}
                </h2>
                <p className="text-xs text-[#6B655D]">{group.unlockedText}</p>
              </div>
              <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
            </div>
            <div className="mt-4 flex flex-col items-center gap-1.5 self-center text-center">
              <MilestoneStickerIcon icon={group.featured.icon} />
              <p className="text-xs text-[#6B655D]">{group.featured.progressText}</p>
              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#E3DDD2]">
                <div
                  className="h-full rounded-full bg-[#79C79B]"
                  style={{ width: `${group.featured.progressPct}%` }}
                />
              </div>
            </div>
          </button>
        ))}
      </div>

      {activeGroup ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeGroup.title}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#141413]/45 sm:items-center"
          onClick={() => setActiveGroup(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[78vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-[#F8F1E7] p-5 shadow-2xl sm:rounded-3xl"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#141413]/40" />
            <div className="relative flex items-center justify-center">
              <h2 className="font-serif text-lg font-medium text-[#141413]">
                {activeGroup.title}
              </h2>
              <button
                type="button"
                aria-label="Close milestone details"
                onClick={() => setActiveGroup(null)}
                className="absolute right-0 text-[#141413]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-5">
              {activeGroup.badges.map((badge) => (
                <div key={badge.id} className="flex flex-col items-center gap-1.5 text-center">
                  <MilestoneStickerIcon icon={badge.icon} />
                  <p className="text-xs font-medium text-[#6B655D]">
                    {badge.requirementLabel}
                  </p>
                  {badge.progressPct > 0 ? (
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#E3DDD2]">
                      <div
                        className="h-full rounded-full bg-[#79C79B]"
                        style={{ width: `${badge.progressPct}%` }}
                      />
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function FeedbackSubView({
  onShowToast,
  onBack,
}: {
  onShowToast: (msg: string) => void;
  onBack: () => void;
}) {
  const [filterTab, setFilterTab] = useState<"pending" | "answered">("pending");
  const [ratings, setRatings] = useState<Record<string, 1 | 2 | 3 | 4 | 5>>(() => {
    const initial: Record<string, 1 | 2 | 3 | 4 | 5> = {};
    for (const item of COHABS_FEEDBACK_ITEMS) {
      if (item.defaultStatus === "answered" && item.defaultRating) {
        initial[item.id] = item.defaultRating;
      }
    }
    return initial;
  });

  const pendingItems = COHABS_FEEDBACK_ITEMS.filter(
    (item) => ratings[item.id] === undefined,
  );
  const answeredItems = COHABS_FEEDBACK_ITEMS.filter(
    (item) => ratings[item.id] !== undefined,
  );
  const visibleItems = filterTab === "pending" ? pendingItems : answeredItems;

  return (
    <div className="flex flex-col gap-4 pb-6">
      <SubViewHeader title="Feedback" onBack={onBack} />

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setFilterTab("pending")}
          className={`inline-flex h-9 items-center gap-2 rounded-full px-3.5 font-serif text-sm transition ${
            filterTab === "pending"
              ? "bg-[#D9DFEA] font-semibold text-[#141413]"
              : "border border-[#DDD5C9] bg-transparent text-[#141413]"
          }`}
        >
          <span>Pending</span>
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white font-sans text-[11px] font-bold text-[#141413]">
            {pendingItems.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFilterTab("answered")}
          className={`inline-flex h-9 items-center gap-2 rounded-full px-4 font-serif text-sm transition ${
            filterTab === "answered"
              ? "bg-[#D9DFEA] font-semibold text-[#141413]"
              : "border border-[#DDD5C9] bg-transparent text-[#141413]"
          }`}
        >
          <span>Answered</span>
        </button>
      </div>

      <div className="flex flex-col gap-3">
        {visibleItems.length === 0 ? (
          <div className="bg-white p-6 text-center text-sm text-[#6B655D]">
            {filterTab === "pending"
              ? "All caught up — zero pending feedback requests."
              : "No answered feedback yet."}
          </div>
        ) : (
          visibleItems.map((item) => {
            const chosen = ratings[item.id];
            return (
              <article key={item.id} className="bg-white p-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-serif text-[18px] leading-snug font-bold text-[#141413]">
                    {item.question}
                  </h2>
                  <span className="shrink-0 pt-0.5 text-xs text-[#6B655D]">
                    {item.dateLabel}
                  </span>
                </div>

                {item.detail ? (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-[#6B655D]">
                    <ClipboardList
                      className="h-3.5 w-3.5 shrink-0 text-[#6B655D]"
                      aria-hidden="true"
                    />
                    <span>{item.detail}</span>
                  </p>
                ) : null}

                <div className="mt-4 grid grid-cols-5 justify-items-center gap-2">
                  {([1, 2, 3, 4, 5] as const).map((level) => {
                    const selected = chosen === level;
                    return (
                      <button
                        key={level}
                        type="button"
                        aria-label={`Rate satisfaction ${level} of 5`}
                        onClick={() => {
                          setRatings((prev) => ({ ...prev, [item.id]: level }));
                          onShowToast("Feedback submitted — thank you!");
                        }}
                        className={`rounded-full p-0.5 transition ${
                          selected
                            ? "ring-2 ring-[#141413]"
                            : chosen !== undefined
                              ? "opacity-45 hover:opacity-80"
                              : ""
                        }`}
                      >
                        <FeedbackMoodFace level={level} />
                      </button>
                    );
                  })}
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}

export function MyStaySubView({
  house,
  activeMember,
  onShowToast,
  onBack,
}: {
  house: CommunityHouse;
  activeMember: CommunityMember;
  onShowToast: (msg: string) => void;
  onBack: () => void;
}) {
  const stay = getHouseStayMockDetails(house, activeMember);

  function handleCopyAddress() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(stay.address);
    }
    onShowToast("Address copied");
  }

  return (
    <div className="flex flex-col pb-6">
      <div className="mb-3">
        <SubViewHeader title="My stay" onBack={onBack} />
      </div>

      <CohabsStayDiningHero />

      <div className="pt-4">
        <h2 className="font-serif text-[22px] font-bold tracking-tight text-[#141413]">
          {stay.houseShort}
          <span className="mx-1.5 font-normal text-[#9F958A]">·</span>
          {stay.roomLabel}
        </h2>

        <div className="mt-1 flex items-center gap-2 text-xs text-[#141413]">
          <span>{stay.address}</span>
          <button
            type="button"
            aria-label="Copy residence address"
            onClick={handleCopyAddress}
            className="inline-flex h-6 w-6 items-center justify-center rounded-sm text-[#6B655D] hover:bg-black/5 hover:text-[#141413]"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 divide-x divide-[#E5DDD0] border-y border-[#E5DDD0] py-4 text-center">
        <div>
          <p className="text-xs text-[#6B655D]">Move in</p>
          <p className="mt-1 font-serif text-xl font-bold text-[#141413]">
            {stay.moveInDate}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6B655D]">Move out</p>
          <p className="mt-1 font-serif text-xl font-bold text-[#141413]">
            {stay.moveOutDate}
          </p>
        </div>
      </div>

      <div className="mt-2 divide-y divide-[#E5DDD0]">
        {[
          {
            label: "Documents",
            icon: Files,
            msg: `Lease & welcome pack ready for ${stay.houseShort}`,
          },
          {
            label: "Room inventory",
            icon: List,
            msg: `Check-in photos verified for ${stay.roomLabel}`,
          },
          {
            label: "Manage packs",
            icon: ShoppingCart,
            msg: "Bedding & welcome pack active",
          },
          {
            label: "Request move-out",
            icon: DoorOpen,
            msg: `Current notice period opens 60 days before ${stay.moveOutDate}`,
          },
        ].map(({ label, icon: Icon, msg }) => (
          <button
            key={label}
            type="button"
            onClick={() => onShowToast(msg)}
            className="flex w-full items-center justify-between py-4 text-left transition hover:bg-black/[0.02]"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-[#141413]">
              <Icon className="h-4 w-4 text-[#141413]" aria-hidden="true" />
              {label}
            </span>
            <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function PaymentsSubView({
  house,
  activeMember,
  onShowToast,
  onBack,
}: {
  house: CommunityHouse;
  activeMember: CommunityMember;
  onShowToast: (msg: string) => void;
  onBack: () => void;
}) {
  const stay = getHouseStayMockDetails(house, activeMember);
  const [invoiceChatOpen, setInvoiceChatOpen] = useState(false);
  const [extraInvoiceMessages, setExtraInvoiceMessages] = useState<
    CohabsChatMessage[]
  >([]);
  const invCounterRef = useRef(1);

  const welcomeInvoiceMessage = useMemo<CohabsChatMessage>(
    () => ({
      id: "alfred-inv-1",
      senderName: "Alfred",
      dateGroup: "Today",
      timeLabel: "Now",
      body: `Hi ${activeMember.name.split(" ")[0]}! Your current rent status is PAID. Next invoice is €${stay.amountOwingEur} due ${stay.nextDueDate} by ${stay.paymentMethod.toLowerCase()}. Ask me if you need your IBAN reference or PDF receipt.`,
    }),
    [activeMember.name, stay.amountOwingEur, stay.nextDueDate, stay.paymentMethod],
  );

  const invoiceThread: CohabsChatThread | null = invoiceChatOpen
    ? {
        id: "thread-alfred-invoices",
        category: "Tickets",
        inAllTab: false,
        title: "Alfred · Invoices & Rent",
        preview: `Next rent €${stay.amountOwingEur} due ${stay.nextDueDate}`,
        dateLabel: "Now",
        avatarKind: "alfred",
        messages: [welcomeInvoiceMessage, ...extraInvoiceMessages],
      }
    : null;

  function handleSendInvoiceMessage(_threadId: string, body: string) {
    invCounterRef.current += 1;
    const seq = invCounterRef.current;
    const firstName = activeMember.name.split(" ")[0] || "You";
    const lower = body.toLowerCase();
    const reply = lower.includes("iban") || lower.includes("bank") || lower.includes("pay")
      ? `You can transfer €${stay.amountOwingEur} before ${stay.nextDueDate} using reference "${stay.houseShort.toUpperCase()}-${stay.roomLabel.replace(/\s+/g, "")}".`
      : lower.includes("receipt") || lower.includes("pdf") || lower.includes("download")
        ? `Your latest paid invoice PDF for ${stay.houseShort} is ready in Documents and emailed to ${activeMember.name}.`
        : `Got it! For ${stay.houseShort} (${stay.roomLabel}), your next rent of €${stay.amountOwingEur} is scheduled for ${stay.nextDueDate} via ${stay.paymentMethod}.`;

    setExtraInvoiceMessages((prev) => [
      ...prev,
      {
        id: `self-inv-${seq}`,
        senderName: firstName,
        isSelf: true,
        timeLabel: "Just now",
        body,
      },
      {
        id: `alfred-inv-${seq}`,
        senderName: "Alfred",
        timeLabel: "Just now",
        body: reply,
      },
    ]);
  }

  return (
    <div className="flex flex-col gap-5 pb-6">
      <SubViewHeader title="Payments" onBack={onBack} />

      <div className="flex flex-col gap-3.5 pt-1">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-[#141413]">
            Current payment
          </span>
          <span className="rounded-full bg-[#BCE5C8] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#141413]">
            PAID
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-[#141413]">
            Next payment
          </span>
          <span className="rounded-full bg-[#D9DFEA] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#141413]">
            WAITING
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 divide-x divide-[#E5DDD0] border-y border-[#E5DDD0] py-5 text-center">
        <div>
          <p className="text-xs text-[#6B655D]">Due date</p>
          <p className="mt-1 font-serif text-2xl font-bold text-[#141413]">
            {stay.nextDueDate}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6B655D]">Amount owing</p>
          <p className="mt-1 font-serif text-2xl font-bold text-[#141413]">
            € {stay.amountOwingEur}
          </p>
        </div>
      </div>

      <p className="text-center text-xs text-[#141413]">
        Payments must be received by the 1st of the month
      </p>

      <section className="pt-2">
        <h2 className="font-serif text-lg font-medium text-[#141413]">
          Account settings
        </h2>

        <div className="mt-1 divide-y divide-[#E5DDD0]">
          <button
            type="button"
            onClick={() =>
              onShowToast(`Payment method: ${stay.paymentMethod}`)
            }
            className="flex w-full items-center justify-between py-4 text-left transition hover:bg-black/[0.02]"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-[#141413]">
              <Wallet className="h-4 w-4 text-[#141413]" aria-hidden="true" />
              Payment method
            </span>
            <span className="flex items-center gap-2">
              <span className="rounded-full border border-[#D7CFC3] bg-transparent px-3.5 py-1 font-serif text-sm text-[#141413]">
                {stay.paymentMethod}
              </span>
              <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              onShowToast(
                `Monthly rent invoices ready (${stay.nextDueDate} upcoming)`,
              )
            }
            className="flex w-full items-center justify-between py-4 text-left transition hover:bg-black/[0.02]"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-[#141413]">
              <ReceiptText
                className="h-4 w-4 text-[#141413]"
                aria-hidden="true"
              />
              Invoices
            </span>
            <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
          </button>
        </div>
      </section>

      <div className="border-t border-[#E5DDD0] pt-4">
        <h2 className="font-serif text-base font-medium text-[#141413]">
          Looking for more information?
        </h2>

        <button
          type="button"
          onClick={() => setInvoiceChatOpen(true)}
          className="mt-3 flex w-full items-center gap-[3px] text-left drop-shadow-[0_1px_2px_rgba(20,20,19,0.06)]"
        >
          <span className="flex h-11 w-12 shrink-0 items-center justify-center rounded-l-full rounded-r-[8px] bg-white pl-1">
            <AlfredClocheIcon />
          </span>
          <span className="flex h-11 min-w-0 flex-1 items-center rounded-l-[8px] rounded-r-full bg-white px-4 text-sm text-[#141413]">
            Ask Alfred about my invoices
          </span>
        </button>
      </div>

      <CohabsThreadOverlay
        thread={invoiceThread}
        onClose={() => setInvoiceChatOpen(false)}
        onSendMessage={handleSendInvoiceMessage}
        onShowToast={onShowToast}
      />
    </div>
  );
}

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
