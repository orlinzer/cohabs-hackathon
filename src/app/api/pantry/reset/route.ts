import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { isDemoMode, resetPantryData } from "@/lib/pantry-store";

export async function POST() {
  if (!isDemoMode()) {
    const adminCheck = await requireAdminApi();
    if (!adminCheck.ok) {
      return adminCheck.response;
    }
  }

  try {
    const snapshot = await resetPantryData();
    return NextResponse.json(snapshot, { status: 200 });
  } catch (error) {
    console.error("Failed to reset house data:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}
