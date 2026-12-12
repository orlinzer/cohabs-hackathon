export interface RemovalPolicyTarget {
  id: string;
  email: string;
  role: "member" | "admin";
}

export type RemovalPolicyDecision =
  | { ok: true }
  | { ok: false; status: number; error: string };

/**
 * Identifies synthetic `house_members` profiles auto-created for registered
 * user accounts (`cm-<uuid8>-<house6>` or `m-<uuid8>`), so they can be
 * cleaned up when deleting the user while preserving seeded residents.
 */
export function isSyntheticUserMemberId(
  memberId: string,
  userId: string,
): boolean {
  const prefix = userId.slice(0, 8);
  if (prefix.length !== 8) {
    return false;
  }
  return memberId.startsWith(`cm-${prefix}-`) || memberId === `m-${prefix}`;
}

/**
 * Pure RBAC guard for admin user account removal. Protects the configured
 * owner account, the caller's own active session, and the last remaining admin.
 */
export function evaluateUserRemovalPolicy(params: {
  actorUserId: string;
  target: RemovalPolicyTarget;
  ownerEmail: string;
  adminCount: number;
}): RemovalPolicyDecision {
  const normalizedTarget = params.target.email.trim().toLowerCase();
  const normalizedOwner = params.ownerEmail.trim().toLowerCase();

  if (normalizedTarget === normalizedOwner) {
    return {
      ok: false,
      status: 400,
      error: "The owner account cannot be removed.",
    };
  }

  if (params.target.id === params.actorUserId) {
    return {
      ok: false,
      status: 400,
      error: "You cannot remove your own currently signed-in account.",
    };
  }

  if (params.target.role === "admin" && params.adminCount <= 1) {
    return {
      ok: false,
      status: 400,
      error: "Cannot remove the last remaining admin.",
    };
  }

  return { ok: true };
}
