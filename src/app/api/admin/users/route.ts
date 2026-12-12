import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import {
  assignUserHouse,
  deleteUserAccount,
  linkUserToMember,
  listAllUsers,
  setUserRole,
} from "@/lib/auth-service";
import { getAdminOverviewData } from "@/lib/pantry-store";
import { adminUserPatchSchema } from "@/lib/pantry-validation";
import { deleteUserSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) {
    return auth.response;
  }

  const [users, overview] = await Promise.all([
    listAllUsers(),
    getAdminOverviewData(),
  ]);

  return NextResponse.json(
    { users, members: overview.members },
    { status: 200 },
  );
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) {
    return auth.response;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsed = adminUserPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid admin user update payload." },
      { status: 400 },
    );
  }

  if (parsed.data.userId && parsed.data.role) {
    const result = await setUserRole(
      auth.user.id,
      parsed.data.userId,
      parsed.data.role,
    );
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }
    return NextResponse.json({ user: result.user }, { status: 200 });
  }

  if (parsed.data.linkMemberId) {
    const updated = await linkUserToMember(
      parsed.data.linkUserId ?? null,
      parsed.data.linkMemberId,
    );
    if (!updated) {
      return NextResponse.json(
        { error: "House member not found." },
        { status: 404 },
      );
    }
    return NextResponse.json({ ok: true }, { status: 200 });
  }

  if (parsed.data.assignHouseUserId && parsed.data.houseId) {
    const result = await assignUserHouse(
      parsed.data.assignHouseUserId,
      parsed.data.houseId,
    );
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error ?? "House assignment failed." },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { ok: true, userId: parsed.data.assignHouseUserId, houseId: parsed.data.houseId },
      { status: 200 },
    );
  }

  return NextResponse.json({ error: "No action performed." }, { status: 400 });
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) {
    return auth.response;
  }

  let candidateUserId: unknown = new URL(request.url).searchParams.get("userId");
  if (!candidateUserId) {
    try {
      const text = await request.text();
      if (text) {
        const body = JSON.parse(text) as { userId?: unknown };
        candidateUserId = body?.userId;
      }
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 },
      );
    }
  }

  const parsed = deleteUserSchema.safeParse({ userId: candidateUserId });
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Valid userId is required." },
      { status: 400 },
    );
  }

  const result = await deleteUserAccount(auth.user.id, parsed.data.userId);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      deletedUser: result.deletedUser,
      removedMemberIds: result.removedMemberIds,
    },
    { status: 200 },
  );
}
