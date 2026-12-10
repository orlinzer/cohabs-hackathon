import "server-only";

import { asc, count, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { users, type PublicUser, type UserRole } from "@/db/schema";
import { hashPassword, verifyPassword } from "./password";
import { createSession } from "./session";
import { loginSchema, signupSchema, updateRoleSchema } from "./validation";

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
  const initialAdminEmail = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();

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

      const [{ total }] = await tx.select({ total: count() }).from(users);
      const role: UserRole =
        total === 0 || (initialAdminEmail !== undefined && email === initialAdminEmail)
          ? "admin"
          : "member";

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

    await createSession(createdUser.id);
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

  return db.transaction(async (tx) => {
    const [target] = await tx
      .select({
        id: users.id,
        role: users.role,
      })
      .from(users)
      .where(eq(users.id, parsed.data.userId))
      .limit(1);

    if (!target) {
      return { ok: false, status: 404, error: "User not found." };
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
