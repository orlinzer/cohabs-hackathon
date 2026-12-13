import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import type { PublicUser, UserRole } from "@/db/schema";
import { getSessionUser } from "./session";

export const getCurrentUser = cache(
  async (): Promise<PublicUser | null> => getSessionUser(),
);

export async function requireAuth(): Promise<PublicUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireRole(role: UserRole): Promise<PublicUser> {
  const user = await requireAuth();
  if (user.role !== role) {
    redirect("/dashboard?error=forbidden");
  }
  return user;
}

export function hasRole(user: PublicUser | null, role: UserRole): boolean {
  return user?.role === role;
}
