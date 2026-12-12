import { NextResponse } from "next/server";
import { requirePantryWriteAccess } from "@/lib/admin-api";
import { createBatchOrder } from "@/lib/pantry-store";
import { createOrderSchema } from "@/lib/pantry-validation";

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

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid order payload." },
      { status: 400 },
    );
  }

  try {
    const order = await createBatchOrder(
      parsed.data.confirmedByMemberId,
      parsed.data.houseId,
    );
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    console.error("Failed to create batch order:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}
