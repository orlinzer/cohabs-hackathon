import { NextResponse } from "next/server";
import { requirePantryWriteAccess } from "@/lib/admin-api";
import { addOrIncrementBatchItem } from "@/lib/pantry-store";
import { addBatchItemSchema } from "@/lib/pantry-validation";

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

  const parsed = addBatchItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid batch item payload." },
      { status: 400 },
    );
  }

  try {
    const item = await addOrIncrementBatchItem(parsed.data);
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "UNKNOWN_PRODUCT") {
      return NextResponse.json(
        { error: "Unknown catalog product." },
        { status: 404 },
      );
    }
    console.error("Failed to add batch item:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}
