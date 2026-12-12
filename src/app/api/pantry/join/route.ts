import { NextResponse } from "next/server";
import { requirePantryWriteAccess } from "@/lib/admin-api";
import { getCurrentUser } from "@/lib/auth";
import { joinHouseByInviteCode } from "@/lib/pantry-store";
import { joinHouseSchema } from "@/lib/pantry-validation";

export async function POST(request: Request) {
  const denied = await requirePantryWriteAccess();
  if (denied) {
    return denied;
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

  const parsed = joinHouseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid invite code or member details." },
      { status: 400 },
    );
  }

  try {
    const user = await getCurrentUser().catch(() => null);
    const result = await joinHouseByInviteCode({
      ...parsed.data,
      userId: user?.id ?? null,
    });
    if (!result) {
      return NextResponse.json(
        { error: "Invite code not found." },
        { status: 404 },
      );
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("Failed to join house:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}
