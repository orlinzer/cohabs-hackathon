import { connection, NextResponse } from "next/server";
import { getPantrySnapshot } from "@/lib/pantry-store";

export async function GET() {
  await connection();

  try {
    const snapshot = await getPantrySnapshot();
    return NextResponse.json(snapshot, { status: 200 });
  } catch (error) {
    console.error("Failed to load pantry snapshot:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}
