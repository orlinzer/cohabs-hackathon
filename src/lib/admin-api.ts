import "server-only";

import { NextResponse } from "next/server";
import type { PublicUser } from "@/db/schema";
import { getCurrentUser } from "./auth";
import { isDemoMode } from "./pantry-store";

export async function requireAdminApi(): Promise<
  { ok: true; user: PublicUser } | { ok: false; response: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  if (user.role !== "admin") {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return { ok: true, user };
}

export async function requirePantryWriteAccess(): Promise<NextResponse | null> {
  if (isDemoMode()) {
    return null;
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return null;
}

export async function requireCommunityAccess(): Promise<
  { ok: true; user: PublicUser | null } | { ok: false; response: NextResponse }
> {
  const user = await getCurrentUser();
  if (!isDemoMode() && !user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { ok: true, user };
}
