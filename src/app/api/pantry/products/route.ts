import { NextResponse } from "next/server";
import { requirePantryWriteAccess } from "@/lib/admin-api";
import { createCustomProduct } from "@/lib/pantry-store";
import { createCustomProductSchema } from "@/lib/pantry-validation";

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

  const parsed = createCustomProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid custom product payload." },
      { status: 400 },
    );
  }

  try {
    const product = await createCustomProduct(parsed.data);
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    console.error("Failed to create custom product:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}
