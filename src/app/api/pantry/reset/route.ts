import { NextResponse } from "next/server";
import { resetPantryData } from "@/lib/pantry-store";

export async function POST() {
  try {
    const snapshot = await resetPantryData();
    return NextResponse.json(snapshot, { status: 200 });
  } catch (error) {
    console.error("Failed to reset demo data:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}
