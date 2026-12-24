"use client";

import { AlertTriangle, Info, RefreshCw, Sparkles } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { CommunityHealthReport, CommunityHouse } from "@/lib/community-types";
import { RENEWAL_RISK_CUTOFF_MS } from "./types";

export function HealthTab({
  cities,
  cityFilter,
  setCityFilter,
  showAllIsolated,
  setShowAllIsolated,
  openKpiInfo,
  setOpenKpiInfo,
  filteredHealth,
  scopedMeetupsCount,
  matchingBusyId,
  handleRunAdminMatchmaker,
  houseMap,
}: {
  cities: string[];
  cityFilter: string;
  setCityFilter: (city: string) => void;
  showAllIsolated: boolean;
  setShowAllIsolated: React.Dispatch<React.SetStateAction<boolean>>;
  openKpiInfo: string | null;
  setOpenKpiInfo: React.Dispatch<React.SetStateAction<string | null>>;
  filteredHealth: CommunityHealthReport;
  scopedMeetupsCount: number;
  matchingBusyId: string | null;
  handleRunAdminMatchmaker: (targetMemberId?: string) => Promise<void>;
  houseMap: Map<string, CommunityHouse>;
}) {
  return (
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

          {/* Grounded Business & Community KPIs */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                id: "avg-stay",
                label: "Average stay",
                value: `${(filteredHealth.avgStayMonths ?? 0).toFixed(1)} mo`,
                valueClass: "text-[#1C1917]",
                sub: `Across ${filteredHealth.homeMembers} active residents`,
                info: "Calculated from resident move-in and move-out dates across active houses in this city scope.",
              },
              {
                id: "active-30d",
                label: "Active residents (30d)",
                value: `${filteredHealth.activeLast30DaysPct ?? 0}%`,
                valueClass: "text-[#3D5A45]",
                sub: `${filteredHealth.engagedMembers}/${filteredHealth.homeMembers} active${cityFilter === "all" ? "" : ` in ${cityFilter}`}`,
                info: "Share of residents who joined a meetup, posted in chat, or updated their availability in the last 30 days.",
              },
              {
                id: "meetups-created",
                label: "Meetups created",
                value: `${scopedMeetupsCount}`,
                valueClass: "text-[#1C1917]",
                sub: `${filteredHealth.confirmedMeetupsCount} reached quorum`,
                info: "Total active resident and Alfred-proposed meetups in the selected city scope.",
              },
              {
                id: "leases-60d",
                label: "Leases ending within 60 days",
                value: `${filteredHealth.renewalRiskCount ?? 0}`,
                valueClass: "text-[#C85A32]",
                sub: "Prioritized in Community Manager watchlist",
                info: "Residents whose lease ends within 60 days and have 0 joined meetups are surfaced first below.",
              },
            ].map((kpi) => {
              const infoOpen = openKpiInfo === kpi.id;
              return (
                <div
                  key={kpi.id}
                  className="rounded-2xl border border-[#E7E2DA] bg-white p-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[11px] font-medium text-[#57534E]">
                      {kpi.label}
                    </p>
                    <button
                      type="button"
                      aria-label={`Explain ${kpi.label}`}
                      onClick={() =>
                        setOpenKpiInfo((prev) =>
                          prev === kpi.id ? null : kpi.id,
                        )
                      }
                      className="rounded-full p-0.5 text-[#6B655D] hover:bg-black/5 hover:text-[#141413]"
                    >
                      <Info className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <p className={`mt-1 text-2xl font-bold ${kpi.valueClass}`}>
                    {kpi.value}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#57534E]">
                    {kpi.sub}
                  </p>
                  {infoOpen ? (
                    <p className="mt-2 rounded-lg bg-[#FAF8F5] px-2.5 py-1.5 text-[11px] text-[#354039]">
                      {kpi.info}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>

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
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#1C1917]">
                House Engagement Pulse ({filteredHealth.houseMetrics.length}{" "}
                houses)
              </h2>
              <button
                type="button"
                aria-label="Explain House Engagement Pulse"
                onClick={() =>
                  setOpenKpiInfo((prev) =>
                    prev === "house-pulse" ? null : "house-pulse",
                  )
                }
                className="rounded-full p-1 text-[#6B655D] hover:bg-black/5 hover:text-[#141413]"
              >
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            {openKpiInfo === "house-pulse" ? (
              <p className="mt-2 rounded-lg bg-[#FAF8F5] px-3 py-1.5 text-[11px] text-[#354039]">
                Compares active meetup participation against real house resident
                counts (for example Flagey 10 = 15, Jourdan 20 = 17).
              </p>
            ) : null}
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
  );
}
