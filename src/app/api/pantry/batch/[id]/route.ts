import { NextResponse } from "next/server";
import { requirePantryWriteAccess } from "@/lib/admin-api";
import { deleteBatchItem, updateBatchItem } from "@/lib/pantry-store";
import { updateBatchItemSchema } from "@/lib/pantry-validation";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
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

  const parsed = updateBatchItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid batch item update payload." },
      { status: 400 },
    );
  }

  try {
    const { id } = await params;
    const updated = await updateBatchItem(id, parsed.data);
    if (!updated) {
      return NextResponse.json(
        { error: "Batch item not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ item: updated }, { status: 200 });
  } catch (error) {
    console.error("Failed to update batch item:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = await requirePantryWriteAccess();
  if (denied) {
    return denied;
  }

  try {
    const { id } = await params;
    const deleted = await deleteBatchItem(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Batch item not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    console.error("Failed to delete batch item:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}
