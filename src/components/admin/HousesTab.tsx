"use client";

import { Check, Copy, Plus } from "lucide-react";
import type { FormEvent } from "react";
import type { CommunityHouse, CommunityMember } from "@/lib/community-types";

export function HousesTab({
  houses,
  members,
  newHouseName,
  setNewHouseName,
  newHouseCity,
  setNewHouseCity,
  newHouseNeighborhood,
  setNewHouseNeighborhood,
  newHouseAtmosphere,
  setNewHouseAtmosphere,
  creatingHouse,
  copiedCode,
  handleCreateHouse,
  handleCopyInvite,
}: {
  houses: CommunityHouse[];
  members: CommunityMember[];
  newHouseName: string;
  setNewHouseName: (v: string) => void;
  newHouseCity: string;
  setNewHouseCity: (v: string) => void;
  newHouseNeighborhood: string;
  setNewHouseNeighborhood: (v: string) => void;
  newHouseAtmosphere: string;
  setNewHouseAtmosphere: (v: string) => void;
  creatingHouse: boolean;
  copiedCode: string | null;
  handleCreateHouse: (event: FormEvent) => Promise<void>;
  handleCopyInvite: (code: string) => Promise<void>;
}) {
  return (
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
  );
}
