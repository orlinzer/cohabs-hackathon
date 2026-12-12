"use client";

import {
  ArrowLeft,
  Check,
  Copy,
  Map as MapIcon,
  MapPin,
  Plus,
  QrCode,
  Search,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState, type FormEvent } from "react";
import {
  CohabsArtwork,
  inferArtworkVariant,
  MemberAvatar,
} from "@/components/cohabs-ui";
import { useCommunity } from "@/components/community-provider";
import { getCityClubs, getShortHouseName } from "@/lib/cohabs-app-data";
import {
  AVAILABILITY_SLOTS,
  INTEREST_OPTIONS,
  type AvailabilitySlot,
  type CohabsCategory,
} from "@/lib/community-types";
import { getSlotMeta, inferCategoryForTag } from "@/lib/matcher";

type ExploreTab = "events" | "clubs" | "people" | "houses";
const TABS: { id: ExploreTab; label: string }[] = [
  { id: "events", label: "Events & Meetups" },
  { id: "clubs", label: "Clubs" },
  { id: "people", label: "People" },
  { id: "houses", label: "Houses" },
];

const PILLARS: ("All" | CohabsCategory)[] = ["All", "Move", "Create", "Connect"];

function ExploreDirectoryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramTab = searchParams.get("tab") as ExploreTab | null;
  const activeTab: ExploreTab =
    paramTab && ["events", "clubs", "people", "houses"].includes(paramTab)
      ? paramTab
      : "events";

  const {
    house,
    houses,
    members,
    clubs,
    currentUser,
    activeMember,
    matchedMeetups,
    respondMeetup,
    createMeetup,
    switchHouse,
    showToast,
  } = useCommunity();

  const [query, setQuery] = useState("");
  const [pillar, setPillar] = useState<"All" | CohabsCategory>("All");
  const [scope, setScope] = useState<"all" | "my_house">("all");
  const [slotFilter, setSlotFilter] = useState<"all" | AvailabilitySlot>("all");
  const [peopleFilter, setPeopleFilter] = useState<
    "city" | "shared_interests" | "my_house"
  >("city");
  const [housesCity, setHousesCity] = useState<string | null>(null);
  const [joinedClubs, setJoinedClubs] = useState<Record<string, boolean>>({
    clb_bru_language: true,
  });
  const [detailMeetupId, setDetailMeetupId] = useState<string | null>(null);
  const [invitingMemberId, setMeetupingMemberId] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [activityTag, setActivityTag] = useState("Cooking");
  const [category, setCategory] = useState<CohabsCategory>("Create");
  const [timeSlot, setTimeSlot] = useState<AvailabilitySlot>("fri_eve");
  const [location, setLocation] = useState(
    `${getShortHouseName(house.name)} Living Room`,
  );
  const [description, setDescription] = useState("");
  const [minParticipants, setMinParticipants] = useState(2);
  const [maxParticipants, setMaxParticipants] = useState(5);
  const [creating, setCreating] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const houseMap = useMemo(
    () => new Map(houses.map((h) => [h.id, h])),
    [houses],
  );
  const memberMap = useMemo(
    () => new Map(members.map((m) => [m.id, m])),
    [members],
  );
  const cities = useMemo(
    () => Array.from(new Set(houses.map((h) => h.city))),
    [houses],
  );
  const selectedHousesCity = housesCity ?? house.city;

  const filteredMeetups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return matchedMeetups.filter((entry) => {
      const { meetup } = entry;
      if (pillar !== "All" && meetup.cohabsCategory !== pillar) {
        return false;
      }
      if (scope === "my_house" && meetup.houseId !== house.id) {
        return false;
      }
      if (slotFilter !== "all" && meetup.timeSlot !== slotFilter) {
        return false;
      }
      if (q) {
        const hay =
          `${meetup.title} ${meetup.activityTag} ${meetup.description} ${meetup.location}`.toLowerCase();
        if (!hay.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [house.id, matchedMeetups, pillar, query, scope, slotFilter]);

  const cityClubs = useMemo(() => {
    const q = query.trim().toLowerCase();
    const baseClubs =
      clubs.length > 0
        ? clubs.map((club) => ({
            ...club,
            artwork: inferArtworkVariant(`${club.name} ${club.category}`),
          }))
        : getCityClubs(house.city);
    return baseClubs.filter((club) =>
      q
        ? `${club.name} ${club.description} ${club.category}`
            .toLowerCase()
            .includes(q)
        : true,
    );
  }, [clubs, house.city, query]);

  const directoryMembers = useMemo(() => {
    const q = query.trim().toLowerCase();
    const myInterestSet = new Set(
      activeMember.interests.map((i) => i.toLowerCase()),
    );
    return members.filter((member) => {
      if (member.id === activeMember.id) {
        return false;
      }
      if (peopleFilter === "my_house" && member.houseId !== house.id) {
        return false;
      }
      if (
        peopleFilter === "shared_interests" &&
        !member.interests.some((i) => myInterestSet.has(i.toLowerCase()))
      ) {
        return false;
      }
      if (q) {
        const hName = houseMap.get(member.houseId)?.name ?? "";
        const hay = `${member.name} ${hName} ${member.interests.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [activeMember, house.id, houseMap, members, peopleFilter, query]);

  const directoryHouses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return houses.filter((h) => {
      if (!q && h.city !== selectedHousesCity) {
        return false;
      }
      if (
        q &&
        !`${h.name} ${h.neighborhood} ${h.city}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [houses, query, selectedHousesCity]);

  const detailEntry = useMemo(
    () => matchedMeetups.find((entry) => entry.meetup.id === detailMeetupId) ?? null,
    [detailMeetupId, matchedMeetups],
  );

  function switchTab(nextTab: ExploreTab) {
    router.replace(`/explore?tab=${nextTab}`);
  }

  async function handleCreateSubmit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || !description.trim()) {
      return;
    }
    setCreating(true);
    try {
      const slotMeta = getSlotMeta(timeSlot);
      const created = await createMeetup({
        title: title.trim(),
        activityTag,
        cohabsCategory: category,
        description: description.trim(),
        timeSlot,
        scheduledLabel: slotMeta.defaultScheduleLabel,
        location:
          location.trim() || `${getShortHouseName(house.name)} Living Room`,
        houseId: house.id,
        minParticipants,
        maxParticipants: Math.max(minParticipants, maxParticipants),
        origin: "member_meetup",
      });
      if (created) {
        setTitle("");
        setDescription("");
        setCreateOpen(false);
        switchTab("events");
      }
    } finally {
      setCreating(false);
    }
  }

  async function handleCopyInvite() {
    const code = house.inviteCode ?? "FLAGEY-2026";
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/join/${encodeURIComponent(code)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedInvite(true);
      showToast(`Copied invite link for ${code}`);
      window.setTimeout(() => setCopiedInvite(false), 2000);
    } catch {
      showToast(`Invite code: ${code}`);
    }
  }

  async function handleMeetupPerson(targetMemberId: string, name: string, tag: string) {
    setMeetupingMemberId(targetMemberId);
    try {
      const firstName = name.split(" ")[0] || name;
      await createMeetup({
        title: `${tag} Meetup with ${firstName}`,
        activityTag: tag,
        cohabsCategory: inferCategoryForTag(tag),
        description: `1-on-1 or 3-person Meetup created from the Cohabs People directory.`,
        timeSlot: activeMember.availability[0] ?? "sat_aft",
        scheduledLabel: getSlotMeta(
          activeMember.availability[0] ?? "sat_aft",
        ).defaultScheduleLabel,
        location: `${getShortHouseName(house.name)} Living Room`,
        houseId: house.id,
        minParticipants: 2,
        maxParticipants: 3,
        origin: "auto_match",
        inviteMemberId: targetMemberId,
      });
    } finally {
      setMeetupingMemberId(null);
    }
  }

  return (
    <div className="flex flex-col gap-4 pb-4">
      {/* Native Cohabs Search Top Bar (Screenshots 10-13) */}
      <div className="flex items-center gap-2 pt-1">
        <Link
          href="/matches"
          aria-label="Back to Community"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#141413] hover:bg-black/5"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </Link>

        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[#6B655D]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              activeTab === "clubs"
                ? "Search clubs"
                : activeTab === "people"
                  ? "Search people"
                  : activeTab === "houses"
                    ? "Search houses"
                    : "Search events & Meetups"
            }
            className="h-10 w-full rounded-full border border-[#DDD5C9] bg-white pr-4 pl-10 text-sm text-[#141413] placeholder:text-[#8E877E] focus:border-[#141413] focus:outline-none"
          />
        </div>

        {activeTab === "houses" ? (
          <button
            type="button"
            onClick={() =>
              showToast(`Showing houses in ${selectedHousesCity}`)
            }
            aria-label="Map view"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#141413] hover:bg-black/5"
          >
            <MapIcon className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCreateOpen((prev) => !prev)}
            aria-label="Create new Meetup"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#141413] hover:bg-black/5"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Directory Sub-Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => switchTab(t.id)}
            className={`px-3.5 py-1.5 text-sm ${
              activeTab === t.id
                ? "cohabs-filter-pill-active"
                : "cohabs-filter-pill"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Collapsible Create Meetup Form */}
      {createOpen ? (
        <form
          onSubmit={(event) => void handleCreateSubmit(event)}
          className="flex flex-col gap-3 rounded-sm border border-[#141413]/25 bg-white p-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-medium text-[#141413]">
              Meetup a Micro-Activity
            </h2>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="font-serif text-xs text-[#6B655D] underline"
            >
              Cancel
            </button>
          </div>

          <input
            type="text"
            required
            minLength={3}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Sunday Homemade Gnocchi Crew"
            className="h-10 rounded-full border border-[#DDD5C9] bg-[#F8F1E7] px-4 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
          />

          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-[11px] font-medium text-[#6B655D]">
              Activity Tag
              <select
                value={activityTag}
                onChange={(e) => {
                  const tag = e.target.value;
                  setActivityTag(tag);
                  setCategory(inferCategoryForTag(tag));
                }}
                className="h-9 rounded-full border border-[#DDD5C9] bg-[#F8F1E7] px-3 text-xs text-[#141413]"
              >
                {INTEREST_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-[11px] font-medium text-[#6B655D]">
              Cohabs Pillar
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CohabsCategory)}
                className="h-9 rounded-full border border-[#DDD5C9] bg-[#F8F1E7] px-3 text-xs text-[#141413]"
              >
                <option value="Move">Move</option>
                <option value="Create">Create</option>
                <option value="Connect">Connect</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-[11px] font-medium text-[#6B655D]">
              Time Slot
              <select
                value={timeSlot}
                onChange={(e) =>
                  setTimeSlot(e.target.value as AvailabilitySlot)
                }
                className="h-9 rounded-full border border-[#DDD5C9] bg-[#F8F1E7] px-3 text-xs text-[#141413]"
              >
                {AVAILABILITY_SLOTS.map((slot) => (
                  <option key={slot.id} value={slot.id}>
                    {slot.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-[11px] font-medium text-[#6B655D]">
              Location
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="h-9 rounded-full border border-[#DDD5C9] bg-[#F8F1E7] px-3 text-xs text-[#141413]"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-[11px] font-medium text-[#6B655D]">
              Min to Confirm
              <input
                type="number"
                min={2}
                max={8}
                value={minParticipants}
                onChange={(e) =>
                  setMinParticipants(Number.parseInt(e.target.value, 10) || 2)
                }
                className="h-9 rounded-full border border-[#DDD5C9] bg-[#F8F1E7] px-3 text-xs text-[#141413]"
              />
            </label>
            <label className="flex flex-col gap-1 text-[11px] font-medium text-[#6B655D]">
              Max Group Size
              <input
                type="number"
                min={2}
                max={12}
                value={maxParticipants}
                onChange={(e) =>
                  setMaxParticipants(Number.parseInt(e.target.value, 10) || 5)
                }
                className="h-9 rounded-full border border-[#DDD5C9] bg-[#F8F1E7] px-3 text-xs text-[#141413]"
              />
            </label>
          </div>

          <textarea
            required
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Quick note on vibe, pace, or what to bring..."
            className="rounded-sm border border-[#DDD5C9] bg-[#F8F1E7] p-3 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
          />

          <button
            type="submit"
            disabled={creating}
            className="cohabs-cta-pill h-11 px-4 text-sm"
          >
            {creating ? "Publishing Meetup..." : "Publish & Auto-Notify Matches"}
          </button>
        </form>
      ) : null}

      {/* TAB 1: EVENTS & MEETUPS */}
      {activeTab === "events" ? (
        <>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="cohabs-filter-pill px-3 py-1 text-xs">
              <MapPin className="h-3 w-3" aria-hidden="true" />
              {house.city}
            </span>
            {PILLARS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setPillar(item)}
                className={`px-3 py-1 text-xs ${
                  pillar === item
                    ? "cohabs-filter-pill-active"
                    : "cohabs-filter-pill"
                }`}
              >
                {item === "All" ? "Recommended" : item}
              </button>
            ))}

            <button
              type="button"
              onClick={() =>
                setScope((prev) => (prev === "all" ? "my_house" : "all"))
              }
              className={`ml-auto px-3 py-1 text-xs ${
                scope === "my_house"
                  ? "cohabs-filter-pill-active"
                  : "cohabs-filter-pill"
              }`}
            >
              {scope === "my_house"
                ? getShortHouseName(house.name)
                : `All ${house.city}`}
            </button>
          </div>

          <select
            aria-label="Filter by availability slot"
            value={slotFilter}
            onChange={(e) =>
              setSlotFilter(e.target.value as "all" | AvailabilitySlot)
            }
            className="h-9 rounded-full border border-[#DDD5C9] bg-white px-3.5 text-xs text-[#141413]"
          >
            <option value="all">Any time slot this week</option>
            {AVAILABILITY_SLOTS.map((slot) => (
              <option key={slot.id} value={slot.id}>
                {slot.label}
              </option>
            ))}
          </select>

          {/* Live House Join Card */}
          <section className="rounded-sm bg-[#DCEEE1] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-[#2E4A3E]">
                  <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                  Live House Join
                </span>
                <h2 className="mt-1 font-serif text-base font-medium text-[#141413]">
                  Invite neighbors to {getShortHouseName(house.name)}
                </h2>
                <p className="mt-0.5 text-xs text-[#354039]">
                  Share code{" "}
                  <span className="font-mono font-bold text-[#141413]">
                    {house.inviteCode ?? "FLAGEY-2026"}
                  </span>{" "}
                  to onboard &amp; match instantly.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyInvite()}
                className="cohabs-outline-pill shrink-0 bg-white px-3 py-1.5 text-xs"
              >
                {copiedInvite ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {copiedInvite ? "Copied" : "Copy Link"}
              </button>
            </div>
          </section>

          <section className="divide-y divide-[#E5DDD0]">
            {filteredMeetups.length === 0 ? (
              <div className="rounded-sm border border-[#E5DDD0] bg-white p-5 text-center text-xs text-[#6B655D]">
                No Meetups match this filter yet — tap <strong>+</strong> to
                launch one!
              </div>
            ) : (
              filteredMeetups.map((entry) => {
                const { meetup } = entry;
                const hostHouse = houseMap.get(meetup.houseId);
                const joined = entry.myStatus === "joined";

                return (
                  <article
                    key={meetup.id}
                    className="flex items-start gap-3 py-4"
                  >
                    <button
                      type="button"
                      onClick={() => setDetailMeetupId(meetup.id)}
                      className="h-24 w-24 shrink-0 overflow-hidden rounded-sm border border-[#E5DDD0] text-left"
                    >
                      <CohabsArtwork
                        variant={inferArtworkVariant(
                          `${meetup.title} ${meetup.activityTag}`,
                        )}
                        className="h-full w-full"
                      />
                    </button>

                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => setDetailMeetupId(meetup.id)}
                        className="text-left font-serif text-lg leading-snug text-[#141413] hover:underline"
                      >
                        {meetup.title}
                      </button>
                      <p className="mt-0.5 text-xs text-[#6B655D]">
                        {meetup.scheduledLabel} ·{" "}
                        {getShortHouseName(hostHouse?.name ?? meetup.houseId)}
                      </p>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="flex -space-x-2">
                            {entry.joinedMemberIds.slice(0, 3).map((mId) => {
                              const m = memberMap.get(mId);
                              return (
                                <MemberAvatar
                                  key={mId}
                                  id={mId}
                                  name={m?.name ?? "Member"}
                                  initials={m?.avatarInitials ?? "M"}
                                  size="sm"
                                  className="ring-2 ring-[#F8F1E7]"
                                />
                              );
                            })}
                          </div>
                          <span className="text-xs text-[#141413]">
                            {entry.joinedCount} attendees
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            void respondMeetup(
                              meetup.id,
                              joined ? "leave" : "join",
                            )
                          }
                          className={`px-4 py-1 text-sm ${
                            joined
                              ? "cohabs-filter-pill-active"
                              : "cohabs-outline-pill"
                          }`}
                        >
                          {joined ? "Joined" : "Join"}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </section>
        </>
      ) : null}

      {/* TAB 2: CLUBS (Screenshot 10) */}
      {activeTab === "clubs" ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <span className="cohabs-filter-pill px-3.5 py-1.5 text-sm">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {house.city}
            </span>
            <span className="cohabs-filter-pill-active px-3.5 py-1.5 text-sm">
              Recommended
            </span>
            <span className="cohabs-filter-pill px-3.5 py-1.5 text-sm">
              By Cohabs
            </span>
          </div>

          <section className="divide-y divide-[#E5DDD0]">
            {cityClubs.map((club) => {
              const isJoined = Boolean(joinedClubs[club.id]);
              return (
                <div key={club.id} className="flex items-center gap-3.5 py-4">
                  <div className="h-24 w-24 shrink-0 overflow-hidden rounded-sm border border-[#E5DDD0]">
                    <CohabsArtwork
                      variant={club.artwork}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-serif text-lg leading-snug text-[#141413]">
                      {club.name}
                    </h2>
                    <p className="mt-0.5 line-clamp-1 text-xs text-[#6B655D]">
                      {club.description}
                    </p>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-xs text-[#141413]">
                        {club.memberCount} members
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setJoinedClubs((prev) => ({
                            ...prev,
                            [club.id]: !isJoined,
                          }));
                          showToast(
                            isJoined
                              ? `Left ${club.name}`
                              : `Joined ${club.name}! Check Matches for small-group runs.`,
                          );
                        }}
                        className={`px-4 py-1 text-sm ${
                          isJoined
                            ? "cohabs-filter-pill-active"
                            : "cohabs-outline-pill"
                        }`}
                      >
                        {isJoined ? "Joined" : "Join"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        </>
      ) : null}

      {/* TAB 3: PEOPLE (Screenshot 12) */}
      {activeTab === "people" ? (
        <>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {[
              { id: "city" as const, label: house.city },
              { id: "shared_interests" as const, label: "Shared interests" },
              {
                id: "my_house" as const,
                label: getShortHouseName(house.name),
              },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setPeopleFilter(pill.id)}
                className={`px-3.5 py-1.5 text-sm ${
                  peopleFilter === pill.id
                    ? "cohabs-filter-pill-active"
                    : "cohabs-filter-pill"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <section className="grid grid-cols-2 gap-x-4 gap-y-6 pt-2">
            {directoryMembers.slice(0, 24).map((member) => {
              const memberHouse = houseMap.get(member.houseId);
              const firstTag = member.interests[0] ?? "Coffee";
              return (
                <div
                  key={member.id}
                  className="flex flex-col items-center text-center"
                >
                  <MemberAvatar
                    id={member.id}
                    name={member.name}
                    initials={member.avatarInitials}
                    size="xl"
                    className="border border-[#E5DDD0]"
                  />
                  <p className="mt-2 font-serif text-base font-medium text-[#141413]">
                    {member.name}
                  </p>
                  <p className="text-xs text-[#6B655D]">
                    {getShortHouseName(memberHouse?.name ?? member.houseId)}
                  </p>
                  <button
                    type="button"
                    disabled={invitingMemberId === member.id}
                    onClick={() =>
                      void handleMeetupPerson(member.id, member.name, firstTag)
                    }
                    className="cohabs-outline-pill mt-2 px-3 py-1 text-xs"
                  >
                    {invitingMemberId === member.id
                      ? "Meetuping..."
                      : `Meetup · ${firstTag}`}
                  </button>
                </div>
              );
            })}
          </section>
        </>
      ) : null}

      {/* TAB 4: HOUSES (Screenshot 13) */}
      {activeTab === "houses" ? (
        <>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {cities.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => setHousesCity(city)}
                className={`px-4 py-1.5 text-sm ${
                  selectedHousesCity === city
                    ? "cohabs-filter-pill-active"
                    : "cohabs-filter-pill"
                }`}
              >
                {city}
              </button>
            ))}
          </div>

          <section className="flex flex-col gap-5 pt-1">
            {directoryHouses.map((h, index) => {
              const residentIds = members.filter((m) => m.houseId === h.id);
              const isCurrent = h.id === house.id;
              return (
                <article
                  key={h.id}
                  className="border-b border-[#E5DDD0] pb-5 last:border-none"
                >
                  <div className="h-52 w-full overflow-hidden rounded-sm border border-[#E5DDD0]">
                    <CohabsArtwork
                      variant={index % 2 === 0 ? "living-room" : "courtyard"}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="mt-2.5 flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-serif text-xl text-[#141413]">
                        {getShortHouseName(h.name)}
                      </h2>
                      <p className="text-xs text-[#6B655D]">
                        {h.neighborhood}
                      </p>
                    </div>
                    {currentUser.role === "admin" ? (
                      <button
                        type="button"
                        onClick={() => switchHouse(h.id)}
                        className={`px-4 py-1.5 text-xs ${
                          isCurrent
                            ? "cohabs-filter-pill-active"
                            : "cohabs-cta-pill"
                        }`}
                      >
                        {isCurrent ? "Current House" : "Switch Here"}
                      </button>
                    ) : (
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          isCurrent
                            ? "bg-[#C2E5CE] text-[#141413]"
                            : "border border-[#DDD5C9] bg-[#F8F1E7] text-[#6B655D]"
                        }`}
                      >
                        {isCurrent ? "Your House" : `${h.city} House`}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex -space-x-2">
                      {residentIds.slice(0, 3).map((m) => (
                        <MemberAvatar
                          key={m.id}
                          id={m.id}
                          name={m.name}
                          initials={m.avatarInitials}
                          size="xs"
                          className="ring-2 ring-[#F8F1E7]"
                        />
                      ))}
                    </div>
                    <span className="text-xs text-[#141413]">
                      {residentIds.length} residents
                    </span>
                  </div>
                </article>
              );
            })}
          </section>
        </>
      ) : null}

      {/* Event Detail Modal (Screenshot 14) */}
      {detailEntry ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={detailEntry.meetup.title}
          onClick={() => setDetailMeetupId(null)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#141413]/50 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-t-3xl bg-[#F8F1E7] shadow-2xl sm:rounded-3xl"
          >
            <div className="relative h-56 w-full">
              <CohabsArtwork
                variant={inferArtworkVariant(
                  `${detailEntry.meetup.title} ${detailEntry.meetup.activityTag}`,
                )}
                className="h-full w-full"
              />
              <button
                type="button"
                aria-label="Close event details"
                onClick={() => setDetailMeetupId(null)}
                className="absolute top-3 left-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#141413] shadow-sm"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 text-center">
              <h2 className="font-serif text-2xl leading-snug text-[#141413]">
                {detailEntry.meetup.title}
              </h2>
              <p className="mt-1 text-xs text-[#6B655D]">
                {detailEntry.meetup.scheduledLabel} · {detailEntry.meetup.location}
              </p>

              <div className="mt-2.5 flex items-center justify-center gap-1.5 text-xs text-[#141413]">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Members only Meetup</span>
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#141413] text-[9px] font-bold text-white">
                  C
                </span>
              </div>

              <div className="mt-1.5 flex items-center justify-center gap-1.5 text-xs text-[#141413]">
                <span>
                  {detailEntry.joinedCount}/{detailEntry.meetup.maxParticipants}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                    detailEntry.spotsLeft === 0
                      ? "bg-[#F7C8BA] text-[#141413]"
                      : "bg-[#C2E5CE] text-[#141413]"
                  }`}
                >
                  {detailEntry.spotsLeft === 0
                    ? "FULL"
                    : `${detailEntry.spotsLeft} LEFT`}
                </span>
              </div>

              <p className="mt-4 font-serif text-sm leading-relaxed text-[#141413]">
                {detailEntry.meetup.description}
              </p>

              <button
                type="button"
                onClick={async () => {
                  const joined = detailEntry.myStatus === "joined";
                  await respondMeetup(
                    detailEntry.meetup.id,
                    joined ? "leave" : "join",
                  );
                  setDetailMeetupId(null);
                }}
                className="cohabs-cta-pill mt-6 h-12 w-full text-base"
              >
                {detailEntry.myStatus === "joined"
                  ? "Leave event"
                  : "Join event"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 w-full animate-pulse rounded-sm border border-[#E5DDD0] bg-white" />
      }
    >
      <ExploreDirectoryContent />
    </Suspense>
  );
}
