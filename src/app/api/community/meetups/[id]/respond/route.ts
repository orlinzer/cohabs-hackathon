import { NextResponse } from "next/server";
import { requireCommunityAccess } from "@/lib/admin-api";
import { getCommunitySnapshot, respondToMeetup } from "@/lib/community-store";
import { respondMeetupSchema } from "@/lib/community-validation";

export async function POST(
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

  const parsed = respondMeetupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid response payload." },
      { status: 400 },
    );
  }

  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const houseId = searchParams.get("houseId") ?? undefined;
    const snapshot = await getCommunitySnapshot(houseId, auth.user);
    const memberId = snapshot.currentMemberId;
    if (!memberId) {
      return NextResponse.json(
        { error: "Resident profile not found." },
        { status: 404 },
      );
    }

    const result = await respondToMeetup(id, memberId, parsed.data.action);
    if (!result) {
      return NextResponse.json({ error: "Meetup not found." }, { status: 404 });
    }
    const updatedSnapshot = await getCommunitySnapshot(houseId, auth.user);
    return NextResponse.json(
      { ...result, snapshot: updatedSnapshot },
      { status: 200 },
    );
  } catch (error) {
    console.error("Failed to respond to meetup:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}
