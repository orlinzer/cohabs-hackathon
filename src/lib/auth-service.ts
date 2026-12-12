import "server-only";

import { asc, count, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  houseMembers,
  houses,
  users,
  type PublicUser,
  type UserRole,
} from "@/db/schema";
import {
  evaluateUserRemovalPolicy,
  isSyntheticUserMemberId,
} from "./admin-user-policy";
import { hashPassword, verifyPassword } from "./password";
import { assignRandomDemoHouseToNewUser } from "./community-store";
import { deriveInitials } from "./remembered-accounts";
import { createSession, deleteSession } from "./session";
import {
  deleteUserSchema,
  loginSchema,
  signupSchema,
  updateRoleSchema,
} from "./validation";

export type AuthFieldErrors = Partial<
  Record<"name" | "email" | "password", string[]>
>;

export type AuthServiceResult =
  | { ok: true; user: PublicUser }
  | {
      ok: false;
      status: number;
      error: string;
      fieldErrors?: AuthFieldErrors;
    };

export type RoleUpdateResult =
  | { ok: true; user: PublicUser }
  | { ok: false; status: number; error: string };

export type DeleteUserResult =
  | { ok: true; deletedUser: PublicUser; removedMemberIds: string[] }
  | { ok: false; status: number; error: string };

export function getOwnerAdminEmail(): string {
  return (process.env.INITIAL_ADMIN_EMAIL ?? "orlinzer@gmail.com")
    .trim()
    .toLowerCase();
}

export async function registerUser(input: unknown): Promise<AuthServiceResult> {
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) {
    const flattened = z.flattenError(parsed.error);
    return {
      ok: false,
      status: 400,
      error: "Please fix the highlighted fields.",
      fieldErrors: flattened.fieldErrors,
    };
  }

  const { name, email, password } = parsed.data;
  const db = getDb();
  const passwordHash = await hashPassword(password);
  const ownerEmail = getOwnerAdminEmail();

  try {
    const createdUser = await db.transaction(async (tx) => {
      const existing = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      if (existing.length > 0) {
        return null;
      }

      // Only the configured owner account receives admin automatically;
      // all other signups start as member unless promoted by an admin.
      const role: UserRole = email === ownerEmail ? "admin" : "member";

      const [inserted] = await tx
        .insert(users)
        .values({
          name,
          email,
          passwordHash,
          role,
        })
        .returning({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          createdAt: users.createdAt,
        });

      return inserted;
    });

    if (!createdUser) {
      return {
        ok: false,
        status: 409,
        error: "An account with this email already exists.",
        fieldErrors: {
          email: ["An account with this email already exists."],
        },
      };
    }

    await deleteSession();
    await createSession(createdUser.id);
    try {
      await assignRandomDemoHouseToNewUser(createdUser);
    } catch (assignError) {
      console.error(
        "Deferred random house assignment during signup:",
        assignError,
      );
    }
    return { ok: true, user: createdUser };
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      return {
        ok: false,
        status: 409,
        error: "An account with this email already exists.",
        fieldErrors: {
          email: ["An account with this email already exists."],
        },
      };
    }
    throw error;
  }
}

export async function authenticateUser(
  input: unknown,
): Promise<AuthServiceResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    const flattened = z.flattenError(parsed.error);
    return {
      ok: false,
      status: 400,
      error: "Please enter a valid email and password.",
      fieldErrors: flattened.fieldErrors,
    };
  }

  const { email, password } = parsed.data;
  const db = getDb();

  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      passwordHash: users.passwordHash,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  const user = rows[0];
  if (!user) {
    return {
      ok: false,
      status: 401,
      error: "Invalid email or password",
    };
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    return {
      ok: false,
      status: 401,
      error: "Invalid email or password",
    };
  }

  await deleteSession();
  await createSession(user.id);

  return {
    ok: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    },
  };
}

export async function listAllUsers(): Promise<PublicUser[]> {
  const db = getDb();
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(asc(users.createdAt));
}

export async function setUserRole(
  _actorUserId: string,
  targetUserId: string,
  role: UserRole,
): Promise<RoleUpdateResult> {
  const parsed = updateRoleSchema.safeParse({ userId: targetUserId, role });
  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      error: "Invalid role update request.",
    };
  }

  const db = getDb();
  const ownerEmail = getOwnerAdminEmail();

  return db.transaction(async (tx) => {
    const [target] = await tx
      .select({
        id: users.id,
        email: users.email,
        role: users.role,
      })
      .from(users)
      .where(eq(users.id, parsed.data.userId))
      .limit(1);

    if (!target) {
      return { ok: false, status: 404, error: "User not found." };
    }

    if (
      target.email.toLowerCase() === ownerEmail &&
      parsed.data.role !== "admin"
    ) {
      return {
        ok: false,
        status: 400,
        error: "The owner account cannot be demoted from admin.",
      };
    }

    if (target.role === "admin" && parsed.data.role !== "admin") {
      const [{ adminCount }] = await tx
        .select({ adminCount: count() })
        .from(users)
        .where(eq(users.role, "admin"));

      if (adminCount <= 1) {
        return {
          ok: false,
          status: 400,
          error: "Cannot demote the last remaining admin.",
        };
      }
    }

    const [updated] = await tx
      .update(users)
      .set({
        role: parsed.data.role,
        updatedAt: new Date(),
      })
      .where(eq(users.id, parsed.data.userId))
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        createdAt: users.createdAt,
      });

    return { ok: true, user: updated };
  });
}

export async function deleteUserAccount(
  actorUserId: string,
  targetUserId: string,
): Promise<DeleteUserResult> {
  const parsed = deleteUserSchema.safeParse({ userId: targetUserId });
  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      error: "Invalid user deletion request.",
    };
  }

  const db = getDb();
  const ownerEmail = getOwnerAdminEmail();

  return db.transaction(async (tx) => {
    const [target] = await tx
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, parsed.data.userId))
      .limit(1);

    if (!target) {
      return { ok: false, status: 404, error: "User not found." };
    }

    const [{ adminCount }] = await tx
      .select({ adminCount: count() })
      .from(users)
      .where(eq(users.role, "admin"));

    const decision = evaluateUserRemovalPolicy({
      actorUserId,
      target,
      ownerEmail,
      adminCount,
    });
    if (!decision.ok) {
      return decision;
    }

    const linkedMembers = await tx
      .select({ id: houseMembers.id })
      .from(houseMembers)
      .where(eq(houseMembers.userId, target.id));

    const syntheticIds = linkedMembers
      .map((row) => row.id)
      .filter((id) => isSyntheticUserMemberId(id, target.id));
    const seededIds = linkedMembers
      .map((row) => row.id)
      .filter((id) => !isSyntheticUserMemberId(id, target.id));

    if (syntheticIds.length > 0) {
      await tx
        .delete(houseMembers)
        .where(inArray(houseMembers.id, syntheticIds));
    }

    if (seededIds.length > 0) {
      await tx
        .update(houseMembers)
        .set({ userId: null, updatedAt: new Date() })
        .where(inArray(houseMembers.id, seededIds));
    }

    await tx.delete(users).where(eq(users.id, target.id));

    return {
      ok: true,
      deletedUser: target,
      removedMemberIds: syntheticIds,
    };
  });
}

export async function linkUserToMember(
  userId: string | null,
  memberId: string,
): Promise<boolean> {
  const db = getDb();
  const [updated] = await db
    .update(houseMembers)
    .set({ userId, updatedAt: new Date() })
    .where(eq(houseMembers.id, memberId))
    .returning({ id: houseMembers.id });
  return Boolean(updated);
}

export async function assignUserHouse(
  userId: string,
  targetHouseId: string,
): Promise<{ ok: boolean; error?: string }> {
  const db = getDb();
  const [houseRow] = await db
    .select({ id: houses.id })
    .from(houses)
    .where(eq(houses.id, targetHouseId))
    .limit(1);

  if (!houseRow) {
    return { ok: false, error: "Target Cohabs house not found." };
  }

  const [userRow] = await db
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!userRow) {
    return { ok: false, error: "User not found." };
  }

  const existingRows = await db
    .select()
    .from(houseMembers)
    .where(eq(houseMembers.userId, userId))
    .orderBy(asc(houseMembers.sortOrder));

  if (existingRows.length > 0) {
    const primary = existingRows[0];
    await db
      .update(houseMembers)
      .set({ houseId: targetHouseId, updatedAt: new Date() })
      .where(eq(houseMembers.id, primary.id));
    if (existingRows.length > 1) {
      for (const extra of existingRows.slice(1)) {
        await db
          .update(houseMembers)
          .set({ userId: null, updatedAt: new Date() })
          .where(eq(houseMembers.id, extra.id));
      }
    }
    return { ok: true };
  }

  const memberId = `cm-${userRow.id.slice(0, 8)}-${targetHouseId.slice(0, 6)}`;
  await db
    .insert(houseMembers)
    .values({
      id: memberId,
      houseId: targetHouseId,
      userId: userRow.id,
      name: userRow.name.trim() || "Cohabs Resident",
      room: "Room 1",
      avatarInitials: deriveInitials(userRow.name),
      dietary: "none",
      isAwayThisWeek: false,
      interests: ["Cooking", "Coffee", "Running"],
      wantToTry: ["Padel", "Sourdough Baking"],
      availability: ["fri_eve", "sat_morn", "sun_aft"],
      groupSizePref: "small",
      job: "Resident",
      nationality: "BE",
      bio: "Cohabs resident",
      isHouseAmbassador: false,
      openToCrossHouse: true,
      socialScope: "city",
      socialScopes: ["city"],
      preferredTimeWindow: "18:00-22:00",
    })
    .onConflictDoNothing();

  return { ok: true };
}
