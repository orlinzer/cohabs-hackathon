"use client";

import { Trash2 } from "lucide-react";
import type { CommunityHouse, CommunityMember } from "@/lib/community-types";
import type { AdminUserRow } from "./types";

export function UsersTab({
  users,
  houses,
  members,
  houseMap,
  ownerEmail,
  currentUserId,
  linkHouseId,
  setLinkHouseId,
  confirmDeleteUserId,
  setConfirmDeleteUserId,
  deletingUserId,
  handleAssignUserHouse,
  handleToggleUserRole,
  handleDeleteUser,
  handleLinkMember,
}: {
  users: AdminUserRow[];
  houses: CommunityHouse[];
  members: CommunityMember[];
  houseMap: Map<string, CommunityHouse>;
  ownerEmail: string;
  currentUserId: string;
  linkHouseId: string;
  setLinkHouseId: (id: string) => void;
  confirmDeleteUserId: string | null;
  setConfirmDeleteUserId: (id: string | null) => void;
  deletingUserId: string | null;
  handleAssignUserHouse: (user: AdminUserRow, houseId: string) => Promise<void>;
  handleToggleUserRole: (user: AdminUserRow) => Promise<void>;
  handleDeleteUser: (user: AdminUserRow) => Promise<void>;
  handleLinkMember: (memberId: string, userId: string) => Promise<void>;
}) {
  return (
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
  );
}
