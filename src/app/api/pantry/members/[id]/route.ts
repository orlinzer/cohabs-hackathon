import { NextResponse } from "next/server";
import { requirePantryWriteAccess } from "@/lib/admin-api";
import { updateHouseMember } from "@/lib/pantry-store";
import { updateMemberSchema } from "@/lib/pantry-validation";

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

  const parsed = updateMemberSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid member update payload." },
      { status: 400 },
    );
  }

  try {
    const { id } = await params;
    const updated = await updateHouseMember(id, parsed.data);
    if (!updated) {
      return NextResponse.json(
        { error: "House member not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ member: updated }, { status: 200 });
  } catch (error) {
    console.error("Failed to update house member:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}
