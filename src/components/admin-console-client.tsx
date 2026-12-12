"use client";

import {
  Activity,
  AlertTriangle,
  Building2,
  Check,
  Copy,
  Plus,
  RefreshCw,
  RotateCcw,
  Shield,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { Logo } from "@/components/hackathon/logo";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type {
  CommunityHealthReport,
  CommunityHouse,
  CommunityMember,
  MeetupParticipantRecord,
  MeetupRecord,
} from "@/lib/community-types";
import { computeCommunityHealth } from "@/lib/matcher";
import { forgetAccountOnDevice } from "@/lib/remembered-accounts";

const RENEWAL_RISK_CUTOFF_MS = Date.parse("2027-02-10T00:00:00Z");

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: "member" | "admin";
  createdAt: string;
}

type AdminTab = "health" | "meetups" | "users" | "houses";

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
          <div className="flex flex-wrap items-center gap-3">
            <Logo variant="compact" tone="black" className="h-7 w-auto" />
            <Badge tone="success">
              <Shield className="h-3 w-3" aria-hidden="true" />
              Admin Console · RBAC Protected
            </Badge>
          </div>
          <h1 className="mt-2 font-serif text-2xl font-normal tracking-tight text-[#141413]">
            Cohabs Community &amp; Ops Radar
          </h1>
          <p className="mt-0.5 text-xs text-[#6B655D]">
            Owner: <span className="font-mono">{ownerEmail}</span> · Monitor
            house engagement, rescue isolated residents, and track lease
            retention lift.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/pitch"
            className="cohabs-outline-pill inline-flex h-9 items-center justify-center bg-[#FAF8F5] px-3.5 text-xs"
          >
            Live QR Pitch
          </Link>
          <Link
            href="/matches"
            className="cohabs-cta-pill inline-flex h-9 items-center justify-center px-4 text-xs"
          >
            Open Meetups
          </Link>
          <Link
            href="/dashboard"
            className="cohabs-outline-pill inline-flex h-9 items-center justify-center bg-white px-3.5 text-xs"
          >
            Dashboard
          </Link>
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

      {/* Tab 1: Ops Health & Retention Radar */}
      {tab === "health" ? (
        <div className="flex flex-col gap-5">
          {/* City Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setCityFilter("all");
                setShowAllIsolated(false);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs transition ${
                cityFilter === "all"
                  ? "cohabs-filter-pill-active"
                  : "cohabs-filter-pill bg-white"
              }`}
            >
              All Cities ({cities.length})
            </button>
            {cities.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => {
                  setCityFilter(city);
                  setShowAllIsolated(false);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs transition ${
                  cityFilter === city
                    ? "cohabs-filter-pill-active"
                    : "cohabs-filter-pill bg-white"
                }`}
              >
                {city}
              </button>
            ))}
          </div>

          {/* Business Value KPIs */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-[#E7E2DA] bg-white p-4 shadow-xs">
              <p className="text-[11px] font-medium text-[#57534E]">
                Resident Engagement
              </p>
              <p className="mt-1 text-2xl font-bold text-[#3D5A45]">
                {filteredHealth.overallEngagementPct}%
              </p>
              <p className="mt-0.5 text-[11px] text-[#57534E]">
                {filteredHealth.engagedMembers}/{filteredHealth.homeMembers}{" "}
                active{cityFilter === "all" ? "" : ` in ${cityFilter}`}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E7E2DA] bg-white p-4 shadow-xs">
              <p className="text-[11px] font-medium text-[#57534E]">
                Cross-House Links
              </p>
              <p className="mt-1 text-2xl font-bold text-[#C85A32]">
                {filteredHealth.crossHousePct}%
              </p>
              <p className="mt-0.5 text-[11px] text-[#57534E]">
                {filteredHealth.crossHouseLinksCount} inter-house joins
              </p>
            </div>

            <div className="rounded-2xl border border-[#E7E2DA] bg-white p-4 shadow-xs">
              <p className="text-[11px] font-medium text-[#57534E]">
                CM Hours Saved
              </p>
              <p className="mt-1 text-2xl font-bold text-[#1C1917]">
                {filteredHealth.cmHoursSaved}h
              </p>
              <p className="mt-0.5 text-[11px] text-[#57534E]">
                {filteredHealth.autoMatchedMeetupsCount} auto-matched Meetups
              </p>
            </div>

            <div className="rounded-2xl border border-[#E7E2DA] bg-white p-4 shadow-xs">
              <p className="text-[11px] font-medium text-[#57534E]">
                Retention Protected
              </p>
              <p className="mt-1 text-2xl font-bold text-[#3D5A45]">
                €{filteredHealth.estimatedRetentionEur.toLocaleString("en-US")}
              </p>
              <p className="mt-0.5 text-[11px] text-[#57534E]">
                Est. monthly renewal value
              </p>
            </div>
          </div>

          {/* Meetup vs. Static Ben Clubs Differentiation Strip (Theo / Inigo / Artur) */}
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#3D5A45]/25 bg-white p-4 shadow-xs sm:grid-cols-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#3D5A45]">
                Weekend Opt-Ins
              </p>
              <p className="mt-1 text-xl font-bold text-[#1C1917]">
                {filteredHealth.optedInWeekendCount}
              </p>
              <p className="text-[11px] text-[#57534E]">
                Active committers vs passive profiles
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#3D5A45]">
                Attendance Lock-In
              </p>
              <p className="mt-1 text-xl font-bold text-[#3D5A45]">
                {filteredHealth.lockedInRatePct}%
              </p>
              <p className="text-[11px] text-[#57534E]">
                {filteredHealth.lockedInCount} confirmed showing up
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#C85A32]">
                House-First Cozy
              </p>
              <p className="mt-1 text-xl font-bold text-[#1C1917]">
                {filteredHealth.inHouseOnlyCount}
              </p>
              <p className="text-[11px] text-[#57534E]">
                Preferring own-house plans
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#C85A32]">
                Zero-Host Meetups
              </p>
              <p className="mt-1 text-xl font-bold text-[#1C1917]">
                {filteredHealth.autoMatchedMeetupsCount}
              </p>
              <p className="text-[11px] text-[#57534E]">
                {filteredHealth.confirmedMeetupsCount} reached quorum
              </p>
            </div>
          </div>

          {/* Stay Length & Retention Impact (from leases.csv) */}
          <Card corners="diagonal" className="bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <Badge tone="success">Retention Impact · leases.csv</Badge>
                <h2 className="mt-1.5 text-sm font-semibold text-[#1C1917]">
                  Stay Length &amp; Lease Renewal Correlation
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="info">
                  +{(filteredHealth.stayLengthLiftMonths ?? 0).toFixed(1)} mo lift
                </Badge>
                <Badge
                  tone={
                    (filteredHealth.renewalRiskCount ?? 0) > 0
                      ? "warning"
                      : "success"
                  }
                >
                  {filteredHealth.renewalRiskCount ?? 0} leases &le; 60d
                </Badge>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="rounded-sm border border-[#E7E2DA] bg-[#FAF8F5] p-3">
                <p className="text-[11px] text-[#57534E]">
                  Meetup Engaged Avg Stay
                </p>
                <p className="mt-0.5 text-xl font-bold text-[#3D5A45]">
                  {(filteredHealth.meetupUsersAvgStayMonths ?? 0).toFixed(1)} mo
                </p>
              </div>
              <div className="rounded-sm border border-[#E7E2DA] bg-[#FAF8F5] p-3">
                <p className="text-[11px] text-[#57534E]">
                  Non-Participant Avg Stay
                </p>
                <p className="mt-0.5 text-xl font-bold text-[#1C1917]">
                  {(filteredHealth.nonUsersAvgStayMonths ?? 0).toFixed(1)} mo
                </p>
              </div>
              <div className="rounded-sm border border-[#E7E2DA] bg-[#FAF8F5] p-3">
                <p className="text-[11px] text-[#57534E]">
                  Renewal Risk (&le; 60d)
                </p>
                <p className="mt-0.5 text-xl font-bold text-[#C85A32]">
                  {filteredHealth.renewalRiskCount ?? 0} residents
                </p>
              </div>
            </div>
          </Card>

          {/* City-Wide Matchmaker Action */}
          <Alert tone="info" className="bg-white">
            <RefreshCw
              className={matchingBusyId === "all" ? "animate-spin" : ""}
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <strong>Autonomous Community Engine</strong>
                <p className="text-xs">
                  Scan all houses for unscheduled interest + availability
                  overlaps and launch Meetups automatically.
                </p>
              </div>
              <Button
                variant="highlight"
                disabled={matchingBusyId === "all"}
                onClick={() => void handleRunAdminMatchmaker()}
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${matchingBusyId === "all" ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                {matchingBusyId === "all"
                  ? "Matching..."
                  : "Run City-Wide Matchmaker"}
              </Button>
            </div>
          </Alert>

          {/* Per-House Health Bars */}
          <section className="rounded-2xl border border-[#E7E2DA] bg-white p-4 shadow-xs">
            <h2 className="text-sm font-semibold text-[#1C1917]">
              House Engagement Pulse ({filteredHealth.houseMetrics.length}{" "}
              houses)
            </h2>
            <div className="mt-3 flex flex-col gap-3">
              {filteredHealth.houseMetrics.map((metric) => (
                <div key={metric.houseId} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1C1917]">
                      {metric.houseName}{" "}
                      <span className="font-normal text-[#57534E]">
                        ({metric.city} · {metric.atmosphere}
                        {typeof metric.occupancyPct === "number"
                          ? ` · ${metric.occupancyPct}% occ`
                          : ""}
                        {typeof metric.openTicketCount === "number"
                          ? ` · ${metric.openTicketCount} open tickets`
                          : ""}
                        )
                      </span>
                    </span>
                    <span className="font-semibold text-[#3D5A45]">
                      {metric.engagementRatePct}% ({metric.engagedMembers}/
                      {metric.homeMembers})
                    </span>
                  </div>
                  <Progress value={metric.engagementRatePct} />
                </div>
              ))}
            </div>
          </section>

          {/* Isolated Residents Watchlist */}
          <section className="rounded-2xl border border-[#E7E2DA] bg-white p-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle
                  className="h-4 w-4 text-[#C85A32]"
                  aria-hidden="true"
                />
                <h2 className="text-sm font-semibold text-[#1C1917]">
                  Isolated Residents Watchlist (
                  {filteredHealth.isolatedResidents.length})
                </h2>
              </div>
              {filteredHealth.isolatedResidents.length > 12 ? (
                <button
                  type="button"
                  onClick={() => setShowAllIsolated((prev) => !prev)}
                  className="text-xs font-semibold text-[#C85A32] hover:underline"
                >
                  {showAllIsolated
                    ? "Show top 12"
                    : `Show all (${filteredHealth.isolatedResidents.length})`}
                </button>
              ) : null}
            </div>
            <p className="mt-0.5 text-xs text-[#57534E]">
              Home this week with 0 joined Meetups — early churn intervention
              targets.
            </p>

            {filteredHealth.isolatedResidents.length === 0 ? (
              <p className="mt-3 rounded-xl bg-[#3D5A45]/10 px-3 py-2 text-xs font-medium text-[#3D5A45]">
                Every active resident is connected to at least one Meetup!
              </p>
            ) : (
              <div className="mt-3 flex flex-col gap-2">
                {(showAllIsolated
                  ? filteredHealth.isolatedResidents
                  : filteredHealth.isolatedResidents.slice(0, 12)
                ).map((resident) => {
                  const h = houseMap.get(resident.houseId);
                  const leaseMs = resident.leaseEndDate
                    ? Date.parse(resident.leaseEndDate)
                    : Number.NaN;
                  const isRenewalRisk =
                    Number.isFinite(leaseMs) &&
                    leaseMs <= RENEWAL_RISK_CUTOFF_MS;
                  return (
                    <div
                      key={resident.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-xs font-semibold text-[#1C1917]">
                            {resident.name}{" "}
                            <span className="font-normal text-[#57534E]">
                              · {h?.name ?? resident.houseId}
                            </span>
                          </p>
                          {isRenewalRisk ? (
                            <Badge tone="danger">Lease &le; 60d</Badge>
                          ) : null}
                          {typeof resident.stayMonths === "number" ? (
                            <Badge tone="neutral">
                              {resident.stayMonths.toFixed(1)} mo stay
                            </Badge>
                          ) : null}
                        </div>
                        <p className="text-[11px] text-[#57534E]">
                          Interests: {resident.interests.join(", ") || "None"} ·
                          Free slots: {resident.availability.length}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        disabled={matchingBusyId === resident.id}
                        onClick={() =>
                          void handleRunAdminMatchmaker(resident.id)
                        }
                      >
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        {matchingBusyId === resident.id
                          ? "Matching..."
                          : "Auto-Match Meetup"}
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : null}

      {/* Tab 2: Meetups Moderation */}
      {tab === "meetups" ? (
        <section className="rounded-2xl border border-[#E7E2DA] bg-white p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#1C1917]">
                All City Meetups ({meetups.length})
              </h2>
              <p className="text-xs text-[#57534E]">
                Audit quorum status, origin, and moderate active Meetups.
              </p>
            </div>
            <button
              type="button"
              disabled={resetting}
              onClick={() => void handleResetDemo()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#C85A32]/35 bg-[#C85A32]/8 px-3 py-1.5 text-xs font-semibold text-[#C85A32] hover:bg-[#C85A32]/15 disabled:opacity-60"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {resetting ? "Resetting..." : "Reset Seed Data"}
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {meetups.map((meetup) => {
              const joinedCount = participants.filter(
                (p) => p.meetupId === meetup.id && p.status === "joined",
              ).length;
              const h = houseMap.get(meetup.houseId);
              return (
                <div
                  key={meetup.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1C1917]">
                      {meetup.title}
                    </p>
                    <p className="text-[11px] text-[#57534E]">
                      {meetup.cohabsCategory} · {h?.name ?? meetup.houseId} ·{" "}
                      {meetup.scheduledLabel} · {joinedCount}/
                      {meetup.maxParticipants} joined ({meetup.status})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteMeetup(meetup)}
                    aria-label={`Delete ${meetup.title}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Tab 3: Users & Roles */}
      {tab === "users" ? (
        <div className="flex flex-col gap-5">
          <section className="overflow-hidden rounded-2xl border border-[#E7E2DA] bg-white shadow-xs">
            <div className="border-b border-[#E7E2DA] px-4 py-3">
              <h2 className="text-sm font-semibold text-[#1C1917]">
                Registered Accounts &amp; Admin Grants
              </h2>
              <p className="text-xs text-[#57534E]">
                Only admins can access <code>/admin</code> and{" "}
                <code>/api/admin/*</code>. The owner account cannot be demoted
                or removed.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E7E2DA] bg-[#FAF8F5] text-[11px] uppercase text-[#57534E]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">User</th>
                    <th className="px-4 py-2.5 font-medium">Cohabs House</th>
                    <th className="px-4 py-2.5 font-medium">Role</th>
                    <th className="px-4 py-2.5 text-right font-medium">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7E2DA]/70">
                  {users.map((u) => {
                    const isOwner = u.email.toLowerCase() === ownerEmail;
                    const isSelf = u.id === currentUserId;
                    const linkedMember = members.find((m) => m.userId === u.id);
                    return (
                      <tr key={u.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#1C1917]">
                            {u.name} {isSelf ? "(you)" : ""}
                          </p>
                          <p className="text-[11px] text-[#57534E]">
                            {u.email}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            aria-label={`Assign house for ${u.email}`}
                            value={linkedMember?.houseId ?? ""}
                            onChange={(event) =>
                              void handleAssignUserHouse(u, event.target.value)
                            }
                            className="h-8 max-w-[200px] rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] px-2 text-xs text-[#1C1917]"
                          >
                            {!linkedMember ? (
                              <option value="" disabled>
                                Unassigned
                              </option>
                            ) : null}
                            {houses.map((h) => (
                              <option key={h.id} value={h.id}>
                                {h.name} ({h.city})
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                              u.role === "admin"
                                ? "bg-[#3D5A45]/12 text-[#3D5A45]"
                                : "bg-[#EFEAE2] text-[#57534E]"
                            }`}
                          >
                            {u.role}
                            {isOwner ? " · Owner" : ""}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {isOwner ? (
                            <span className="text-[11px] text-[#57534E]">
                              Protected
                            </span>
                          ) : (
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleToggleUserRole(u)}
                                className="rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1 text-[11px] font-semibold text-[#1C1917] transition hover:border-[#C85A32]/50"
                              >
                                {u.role === "admin"
                                  ? "Revoke admin"
                                  : "Grant admin"}
                              </button>
                              {!isSelf ? (
                                confirmDeleteUserId === u.id ? (
                                  <>
                                    <button
                                      type="button"
                                      disabled={deletingUserId === u.id}
                                      onClick={() => void handleDeleteUser(u)}
                                      className="rounded-lg border border-red-600 bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                                    >
                                      {deletingUserId === u.id
                                        ? "Removing..."
                                        : "Confirm remove"}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={deletingUserId === u.id}
                                      onClick={() =>
                                        setConfirmDeleteUserId(null)
                                      }
                                      className="rounded-lg border border-[#E7E2DA] bg-white px-2 py-1 text-[11px] font-medium text-[#57534E] hover:text-[#1C1917] disabled:opacity-60"
                                    >
                                      Cancel
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteUserId(u.id)}
                                    aria-label={`Remove ${u.email}`}
                                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-[11px] font-medium text-red-700 transition hover:bg-red-50"
                                  >
                                    <Trash2
                                      className="h-3 w-3"
                                      aria-hidden="true"
                                    />
                                    Remove
                                  </button>
                                )
                              ) : null}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-2xl border border-[#E7E2DA] bg-white p-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[#1C1917]">
                  Link User Accounts to Residents
                </h2>
                <p className="mt-0.5 text-xs text-[#57534E]">
                  Connect signed-in user accounts to seeded Cohabs residents.
                </p>
              </div>
              <select
                aria-label="Filter residents by house"
                value={linkHouseId}
                onChange={(e) => setLinkHouseId(e.target.value)}
                className="h-8 rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 text-xs font-medium text-[#1C1917]"
              >
                {houses.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} ({h.city})
                  </option>
                ))}
              </select>
            </div>
            <div className="mt-3 flex flex-col gap-2">
              {members
                .filter((member) => member.houseId === linkHouseId)
                .map((member) => (
                <div
                  key={member.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1C1917]">
                      {member.name} · {member.room}
                    </p>
                    <p className="text-[11px] text-[#57534E]">
                      {houseMap.get(member.houseId)?.name ?? member.houseId}
                    </p>
                  </div>
                  <select
                    aria-label={`Link account for ${member.name}`}
                    value={member.userId ?? ""}
                    onChange={(event) =>
                      void handleLinkMember(member.id, event.target.value)
                    }
                    className="h-8 rounded-lg border border-[#E7E2DA] bg-white px-2 text-xs text-[#1C1917]"
                  >
                    <option value="">Unlinked</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.email})
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : null}

      {/* Tab 4: Houses & Invites */}
      {tab === "houses" ? (
        <div className="flex flex-col gap-5">
          <form
            onSubmit={(event) => void handleCreateHouse(event)}
            className="rounded-2xl border border-[#E7E2DA] bg-white p-4 shadow-xs"
          >
            <h2 className="text-sm font-semibold text-[#1C1917]">
              Create New Cohabs House
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-4">
              <input
                type="text"
                required
                value={newHouseName}
                onChange={(e) => setNewHouseName(e.target.value)}
                placeholder="House name (e.g. Cohabs Horta 187)"
                className="h-9 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 text-xs text-[#1C1917]"
              />
              <select
                aria-label="City"
                value={newHouseCity}
                onChange={(e) => setNewHouseCity(e.target.value)}
                className="h-9 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 text-xs text-[#1C1917]"
              >
                <option value="Brussels">Brussels</option>
                <option value="Paris">Paris</option>
                <option value="London">London</option>
                <option value="New York">New York</option>
                <option value="Madrid">Madrid</option>
                <option value="Milan">Milan</option>
              </select>
              <input
                type="text"
                required
                value={newHouseNeighborhood}
                onChange={(e) => setNewHouseNeighborhood(e.target.value)}
                placeholder="Neighborhood"
                className="h-9 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 text-xs text-[#1C1917]"
              />
              <input
                type="text"
                value={newHouseAtmosphere}
                onChange={(e) => setNewHouseAtmosphere(e.target.value)}
                placeholder="Atmosphere (e.g. Cosy, Lively)"
                className="h-9 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 text-xs text-[#1C1917]"
              />
            </div>
            <button
              type="submit"
              disabled={creatingHouse}
              className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#3D5A45] px-4 text-xs font-semibold text-white hover:bg-[#324B39] disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {creatingHouse ? "Creating..." : "Create House & Invite Code"}
            </button>
          </form>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {houses.map((h) => {
              const count = members.filter((m) => m.houseId === h.id).length;
              return (
                <div
                  key={h.id}
                  className="rounded-2xl border border-[#E7E2DA] bg-white p-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-[#1C1917]">
                        {h.name}
                      </h3>
                      <p className="text-xs text-[#57534E]">
                        {h.neighborhood} · {h.atmosphere} · {count} residents
                      </p>
                    </div>
                    {h.inviteCode ? (
                      <button
                        type="button"
                        onClick={() => void handleCopyInvite(h.inviteCode!)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E7E2DA] bg-[#FAF8F5] px-2.5 py-1 text-[11px] font-semibold text-[#1C1917]"
                      >
                        {copiedCode === h.inviteCode ? (
                          <Check className="h-3 w-3 text-[#3D5A45]" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3 w-3" aria-hidden="true" />
                        )}
                        {h.inviteCode}
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
