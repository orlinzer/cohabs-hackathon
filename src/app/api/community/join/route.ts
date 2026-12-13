import { NextResponse } from "next/server";
import { requireCommunityAccess } from "@/lib/admin-api";
import { joinCommunityHouse } from "@/lib/community-store";
import { joinCommunityHouseSchema } from "@/lib/community-validation";

export async function POST(request: Request) {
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

  const parsed = joinCommunityHouseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid invite code or profile details." },
      { status: 400 },
    );
  }

  try {
    const result = await joinCommunityHouse({
      ...parsed.data,
      user: auth.user,
    });
    if (!result) {
      return NextResponse.json(
        { error: "Invite code not found." },
        { status: 404 },
      );
    }
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("Failed to join community house:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}
