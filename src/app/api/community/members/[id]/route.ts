import { NextResponse } from "next/server";
import { requireCommunityAccess } from "@/lib/admin-api";
import { updateMemberProfile } from "@/lib/community-store";
import { updateProfileSchema } from "@/lib/community-validation";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  let auth: Awaited<ReturnType<typeof requireCommunityAccess>>;
  try {
    auth = await requireCommunityAccess();
  } catch {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }
  if (!auth.ok) {
    return auth.response;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid profile update payload." },
      { status: 400 },
    );
  }

  try {
    const { id } = await params;
    const updated = await updateMemberProfile(id, parsed.data);
    if (!updated) {
      return NextResponse.json(
        { error: "Resident not found." },
        { status: 404 },
      );
    }
    return NextResponse.json({ member: updated }, { status: 200 });
  } catch (error) {
    console.error("Failed to update community member:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}
