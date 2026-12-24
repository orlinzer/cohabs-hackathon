"use client";

import {
  ChevronDown,
  ChevronRight,
  Languages,
  ListChecks,
  MapPin,
  Search,
  UserCircle2,
  X,
} from "lucide-react";
import {
  useMemo,
  useState,
} from "react";
import {
  COHABS_INTEREST_CATEGORIES,
  COHABS_LANGUAGES,
  DEFAULT_HOTSPOTS,
} from "@/lib/cohabs-profile-catalog";
import {
  type AuthUserSummary,
  type CommunityMember,
} from "@/lib/community-types";
import { SubViewHeader } from "./shared";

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

