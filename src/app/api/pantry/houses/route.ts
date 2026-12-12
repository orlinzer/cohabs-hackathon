import { NextResponse } from "next/server";
import { requirePantryWriteAccess } from "@/lib/admin-api";
import { createHouse } from "@/lib/pantry-store";
import { createHouseSchema } from "@/lib/pantry-validation";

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

  const parsed = createHouseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid house payload." },
      { status: 400 },
    );
  }

  try {
    const house = await createHouse(parsed.data);
    return NextResponse.json({ house }, { status: 201 });
  } catch (error) {
    console.error("Failed to create house:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}
