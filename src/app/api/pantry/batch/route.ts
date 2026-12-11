import { NextResponse } from "next/server";
import { addOrIncrementBatchItem } from "@/lib/pantry-store";
import { addBatchItemSchema } from "@/lib/pantry-validation";
import { SEED_DATA } from "@/lib/seed-data";

export async function POST(request: Request) {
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

  const productExists = SEED_DATA.catalog.some(
    (product) => product.id === parsed.data.productId,
  );
  if (!productExists) {
    return NextResponse.json(
      { error: "Unknown catalog product." },
      { status: 404 },
    );
  }

  try {
    const item = await addOrIncrementBatchItem(parsed.data);
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    console.error("Failed to add batch item:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}
