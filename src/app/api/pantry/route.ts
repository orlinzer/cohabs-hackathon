import { connection, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getPantrySnapshot, isDemoMode } from "@/lib/pantry-store";

export async function GET(request: Request) {
  await connection();
  const { searchParams } = new URL(request.url);
  const houseId = searchParams.get("houseId") ?? undefined;

  let user = null;
  try {
    user = await getCurrentUser();
  } catch (error) {
    console.error("Failed to check session for /api/pantry:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }

  if (!isDemoMode() && !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const snapshot = await getPantrySnapshot(houseId, user);
    return NextResponse.json(snapshot, { status: 200 });
  } catch (error) {
    console.error("Failed to load pantry snapshot:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}
