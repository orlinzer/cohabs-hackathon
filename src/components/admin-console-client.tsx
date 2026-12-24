"use client";

import { Activity, Building2, Sparkles, Users } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Logo } from "@/components/hackathon/logo";
import type {
  CommunityHealthReport,
  CommunityHouse,
  CommunityMember,
  MeetupParticipantRecord,
  MeetupRecord,
} from "@/lib/community-types";
import { computeCommunityHealth } from "@/lib/matcher";
import { forgetAccountOnDevice } from "@/lib/remembered-accounts";
import { HealthTab } from "./admin/HealthTab";
import { HousesTab } from "./admin/HousesTab";
import { MeetupsTab } from "./admin/MeetupsTab";
import { UsersTab } from "./admin/UsersTab";
import type { AdminTab, AdminUserRow } from "./admin/types";

export type { AdminUserRow } from "./admin/types";

export function AdminConsoleClient({
  currentUserId,
  ownerEmail,
  initialUsers,
  initialHouses,
  initialMembers,
  initialMeetups,
  initialParticipants,
  initialHealth,
}: {
  currentUserId: string;
  ownerEmail: string;
  initialUsers: AdminUserRow[];
  initialHouses: CommunityHouse[];
  initialMembers: CommunityMember[];
  initialMeetups: MeetupRecord[];
  initialParticipants: MeetupParticipantRecord[];
  initialHealth: CommunityHealthReport;
}) {
  const [tab, setTab] = useState<AdminTab>("health");
  const [users, setUsers] = useState<AdminUserRow[]>(initialUsers);
  const [houses, setHouses] = useState<CommunityHouse[]>(initialHouses);
  const [members, setMembers] = useState<CommunityMember[]>(initialMembers);
  const [meetups, setMeetups] = useState<MeetupRecord[]>(initialMeetups);
  const [participants, setParticipants] =
    useState<MeetupParticipantRecord[]>(initialParticipants);
  const [cityFilter, setCityFilter] = useState<string>("all");
  const [showAllIsolated, setShowAllIsolated] = useState(false);
  const [openKpiInfo, setOpenKpiInfo] = useState<string | null>(null);
  const [linkHouseId, setLinkHouseId] = useState<string>(
    initialHouses.find((h) => h.id === "flagey-10")?.id ??
      initialHouses[0]?.id ??
      "flagey-10",
  );

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [newHouseName, setNewHouseName] = useState("");
  const [newHouseCity, setNewHouseCity] = useState("Brussels");
  const [newHouseNeighborhood, setNewHouseNeighborhood] =
    useState("Saint-Gilles, Brussels");
  const [newHouseAtmosphere, setNewHouseAtmosphere] = useState("Cosy");
  const [creatingHouse, setCreatingHouse] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [matchingBusyId, setMatchingBusyId] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(
    null,
  );
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);

  const cities = useMemo(
    () => Array.from(new Set(houses.map((h) => h.city))),
    [houses],
  );

  const filteredHealth = useMemo<CommunityHealthReport>(() => {
    if (
      cityFilter === "all" &&
      houses === initialHouses &&
      members === initialMembers &&
      meetups === initialMeetups &&
      participants === initialParticipants
    ) {
      return initialHealth;
    }
    const scopedHouses =
      cityFilter === "all"
        ? houses
        : houses.filter((h) => h.city === cityFilter);
    const scopedHouseIds = new Set(scopedHouses.map((h) => h.id));
    const scopedMembers = members.filter((m) => scopedHouseIds.has(m.houseId));
    const scopedMeetups =
      cityFilter === "all"
        ? meetups
        : meetups.filter((s) => s.city === cityFilter);
    const scopedMeetupIds = new Set(scopedMeetups.map((s) => s.id));
    const scopedParticipants = participants.filter((p) =>
      scopedMeetupIds.has(p.meetupId),
    );
    return computeCommunityHealth(
      scopedHouses,
      scopedMembers,
      scopedMeetups,
      scopedParticipants,
    );
  }, [
    cityFilter,
    houses,
    initialHealth,
    initialHouses,
    initialMembers,
    initialParticipants,
    initialMeetups,
    members,
    participants,
    meetups,
  ]);

  const scopedMeetupsCount = useMemo(
    () =>
      cityFilter === "all"
        ? meetups.length
        : meetups.filter((m) => m.city === cityFilter).length,
    [cityFilter, meetups],
  );

  function showNotice(msg: string) {
    setErrorMessage(null);
    setStatusMessage(msg);
  }

  function showError(msg: string) {
    setStatusMessage(null);
    setErrorMessage(msg);
  }

  async function handleToggleUserRole(user: AdminUserRow) {
    const nextRole = user.role === "admin" ? "member" : "admin";
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: user.id, role: nextRole }),
    });
    const payload = (await res.json()) as {
      user?: AdminUserRow;
      error?: string;
    };
    if (!res.ok || !payload.user) {
      showError(payload.error ?? "Failed to update role.");
      return;
    }

    setUsers((prev) =>
      prev.map((entry) =>
        entry.id === user.id ? { ...entry, role: payload.user!.role } : entry,
      ),
    );
    showNotice(`Updated ${user.email} to ${payload.user.role}.`);
  }

  async function handleDeleteUser(user: AdminUserRow) {
    setDeletingUserId(user.id);
    try {
      const res = await fetch(
        `/api/admin/users?userId=${encodeURIComponent(user.id)}`,
        { method: "DELETE" },
      );
      const payload = (await res.json()) as {
        ok?: boolean;
        removedMemberIds?: string[];
        error?: string;
      };
      if (!res.ok || !payload.ok) {
        showError(payload.error ?? "Failed to remove user.");
        return;
      }

      const removedMemberSet = new Set(payload.removedMemberIds ?? []);
      setUsers((prev) => prev.filter((entry) => entry.id !== user.id));
      setConfirmDeleteUserId(null);
      setMembers((prev) =>
        prev
          .filter((member) => !removedMemberSet.has(member.id))
          .map((member) =>
            member.userId === user.id ? { ...member, userId: null } : member,
          ),
      );
      forgetAccountOnDevice(user.email);

      const overviewRes = await fetch("/api/admin/community");
      if (overviewRes.ok) {
        const overview = (await overviewRes.json()) as {
          houses: CommunityHouse[];
          members: CommunityMember[];
          meetups: MeetupRecord[];
          participants: MeetupParticipantRecord[];
          health: CommunityHealthReport;
        };
        setHouses(overview.houses);
        setMembers(overview.members);
        setMeetups(overview.meetups);
        setParticipants(overview.participants);
      }

      showNotice(`Removed user ${user.email}.`);
    } finally {
      setDeletingUserId(null);
    }
  }

  async function handleAssignUserHouse(user: AdminUserRow, houseId: string) {
    if (!houseId) {
      return;
    }
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assignHouseUserId: user.id, houseId }),
    });
    const payload = (await res.json()) as {
      assignedMemberId?: string;
      houseId?: string;
      error?: string;
    };
    if (!res.ok || !payload.houseId) {
      showError(payload.error ?? "Failed to assign house.");
      return;
    }
    const targetHouseName = houseMap.get(payload.houseId)?.name ?? payload.houseId;
    setMembers((prev) => {
      const hasLinked = prev.some((m) => m.userId === user.id);
      if (hasLinked) {
        return prev.map((m) =>
          m.userId === user.id ? { ...m, houseId: payload.houseId! } : m,
        );
      }
      if (payload.assignedMemberId) {
        return prev.map((m) =>
          m.id === payload.assignedMemberId
            ? { ...m, userId: user.id, houseId: payload.houseId! }
            : m,
        );
      }
      return prev;
    });
    const overviewRes = await fetch("/api/admin/community");
    if (overviewRes.ok) {
      const overview = (await overviewRes.json()) as {
        houses: CommunityHouse[];
        members: CommunityMember[];
        meetups: MeetupRecord[];
        participants: MeetupParticipantRecord[];
      };
      setHouses(overview.houses);
      setMembers(overview.members);
      setMeetups(overview.meetups);
      setParticipants(overview.participants);
    }
    showNotice(`Assigned ${user.email} to ${targetHouseName}.`);
  }

  async function handleLinkMember(memberId: string, userId: string) {
    const resolvedUserId = userId || null;
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        linkMemberId: memberId,
        linkUserId: resolvedUserId,
      }),
    });
    if (!res.ok) {
      const payload = (await res.json()) as { error?: string };
      showError(payload.error ?? "Failed to link member.");
      return;
    }
    setMembers((prev) =>
      prev.map((member) =>
        member.id === memberId ? { ...member, userId: resolvedUserId } : member,
      ),
    );
    showNotice("Updated resident account link.");
  }

  async function handleCreateHouse(event: FormEvent) {
    event.preventDefault();
    if (!newHouseName.trim()) {
      return;
    }
    setCreatingHouse(true);
    try {
      const res = await fetch("/api/admin/houses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newHouseName.trim(),
          neighborhood: newHouseNeighborhood.trim(),
          city: newHouseCity.trim() || "Brussels",
          atmosphere: newHouseAtmosphere.trim() || "Lively",
          energyClass: "B",
        }),
      });
      const payload = (await res.json()) as {
        house?: CommunityHouse;
        error?: string;
      };
      if (!res.ok || !payload.house) {
        showError(payload.error ?? "Failed to create house.");
        return;
      }
      setHouses((prev) => [...prev, payload.house!]);
      setNewHouseName("");
      showNotice(`Created ${payload.house.name} (${payload.house.inviteCode}).`);
    } finally {
      setCreatingHouse(false);
    }
  }

  async function handleCopyInvite(code: string) {
    const url = `${window.location.origin}/join/${code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedCode(code);
      showNotice(`Copied invite link: ${url}`);
      window.setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      showNotice(`Invite link: ${url}`);
    }
  }

  async function handleRunAdminMatchmaker(targetMemberId?: string) {
    setMatchingBusyId(targetMemberId ?? "all");
    try {
      const res = await fetch("/api/admin/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          targetMemberId ? { targetMemberId } : {},
        ),
      });
      const payload = (await res.json()) as {
        created?: MeetupRecord[];
        overview?: {
          houses: CommunityHouse[];
          members: CommunityMember[];
          meetups: MeetupRecord[];
          participants: MeetupParticipantRecord[];
          health: CommunityHealthReport;
        };
        error?: string;
      };
      if (!res.ok || !payload.overview) {
        showError(payload.error ?? "Failed to run matchmaker.");
        return;
      }
      setHouses(payload.overview.houses);
      setMembers(payload.overview.members);
      setMeetups(payload.overview.meetups);
      setParticipants(payload.overview.participants);

      const count = payload.created?.length ?? 0;
      showNotice(
        count > 0
          ? `Created ${count} new proactive Meetup${count > 1 ? "s" : ""}!`
          : "All matching slots already have active Meetups.",
      );
    } finally {
      setMatchingBusyId(null);
    }
  }

  async function handleDeleteMeetup(meetup: MeetupRecord) {
    const res = await fetch(
      `/api/admin/community?meetupId=${encodeURIComponent(meetup.id)}`,
      { method: "DELETE" },
    );
    if (!res.ok) {
      showError("Failed to remove Meetup.");
      return;
    }
    setMeetups((prev) => prev.filter((s) => s.id !== meetup.id));
    showNotice(`Removed "${meetup.title}".`);
  }

  async function handleResetDemo() {
    setResetting(true);
    try {
      const res = await fetch("/api/community/reset", { method: "POST" });
      if (!res.ok) {
        showError("Failed to reset community seed data.");
        return;
      }
      const overviewRes = await fetch("/api/admin/community");
      if (overviewRes.ok) {
        const overview = (await overviewRes.json()) as {
          houses: CommunityHouse[];
          members: CommunityMember[];
          meetups: MeetupRecord[];
          participants: MeetupParticipantRecord[];
          health: CommunityHealthReport;
        };
        setHouses(overview.houses);
        setMembers(overview.members);
        setMeetups(overview.meetups);
        setParticipants(overview.participants);
      }
      showNotice("Community seed data reset cleanly.");
    } finally {
      setResetting(false);
    }
  }

  const tabs: { id: AdminTab; label: string; icon: typeof Users }[] = [
    { id: "health", label: "Ops Health Radar", icon: Activity },
    { id: "meetups", label: `Meetups (${meetups.length})`, icon: Sparkles },
    { id: "users", label: `Users (${users.length})`, icon: Users },
    { id: "houses", label: `Houses (${houses.length})`, icon: Building2 },
  ];

  const houseMap = new Map(houses.map((h) => [h.id, h]));

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-[#E5DDD0] bg-white p-5">
        <div>
          <Logo variant="compact" tone="black" className="h-7 w-auto" />
          <h1 className="mt-2 font-serif text-2xl font-normal tracking-tight text-[#141413]">
            Cohabs Community &amp; Ops Radar
          </h1>
          <p className="mt-0.5 text-xs text-[#6B655D]">
            Monitor house engagement, rescue isolated residents, and support
            Community Manager outreach.
          </p>
        </div>
      </div>

      {/* Feedback banners */}
      {statusMessage ? (
        <div
          role="status"
          className="rounded-xl border border-[#3D5A45]/30 bg-[#3D5A45]/10 px-4 py-2.5 text-xs font-medium text-[#3D5A45]"
        >
          {statusMessage}
        </div>
      ) : null}
      {errorMessage ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
        >
          {errorMessage}
        </div>
      ) : null}

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs transition ${
                active
                  ? "cohabs-filter-pill-active"
                  : "cohabs-filter-pill bg-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>

      {tab === "health" ? (
        <HealthTab
          cities={cities}
          cityFilter={cityFilter}
          setCityFilter={setCityFilter}
          showAllIsolated={showAllIsolated}
          setShowAllIsolated={setShowAllIsolated}
          openKpiInfo={openKpiInfo}
          setOpenKpiInfo={setOpenKpiInfo}
          filteredHealth={filteredHealth}
          scopedMeetupsCount={scopedMeetupsCount}
          matchingBusyId={matchingBusyId}
          handleRunAdminMatchmaker={handleRunAdminMatchmaker}
          houseMap={houseMap}
        />
      ) : null}

      {tab === "meetups" ? (
        <MeetupsTab
          meetups={meetups}
          participants={participants}
          houseMap={houseMap}
          resetting={resetting}
          handleResetDemo={handleResetDemo}
          handleDeleteMeetup={handleDeleteMeetup}
        />
      ) : null}

      {tab === "users" ? (
        <UsersTab
          users={users}
          houses={houses}
          members={members}
          houseMap={houseMap}
          ownerEmail={ownerEmail}
          currentUserId={currentUserId}
          linkHouseId={linkHouseId}
          setLinkHouseId={setLinkHouseId}
          confirmDeleteUserId={confirmDeleteUserId}
          setConfirmDeleteUserId={setConfirmDeleteUserId}
          deletingUserId={deletingUserId}
          handleAssignUserHouse={handleAssignUserHouse}
          handleToggleUserRole={handleToggleUserRole}
          handleDeleteUser={handleDeleteUser}
          handleLinkMember={handleLinkMember}
        />
      ) : null}

      {tab === "houses" ? (
        <HousesTab
          houses={houses}
          members={members}
          newHouseName={newHouseName}
          setNewHouseName={setNewHouseName}
          newHouseCity={newHouseCity}
          setNewHouseCity={setNewHouseCity}
          newHouseNeighborhood={newHouseNeighborhood}
          setNewHouseNeighborhood={setNewHouseNeighborhood}
          newHouseAtmosphere={newHouseAtmosphere}
          setNewHouseAtmosphere={setNewHouseAtmosphere}
          creatingHouse={creatingHouse}
          copiedCode={copiedCode}
          handleCreateHouse={handleCreateHouse}
          handleCopyInvite={handleCopyInvite}
        />
      ) : null}
    </div>
  );
}
