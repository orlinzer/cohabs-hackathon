import { NextResponse } from "next/server";
import { requireCommunityAccess } from "@/lib/admin-api";
import { createMeetup, getCommunitySnapshot } from "@/lib/community-store";
import { createMeetupSchema } from "@/lib/community-validation";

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

  const parsed = createMeetupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid Meetup payload." },
      { status: 400 },
    );
  }

  try {
    const snapshot = await getCommunitySnapshot(parsed.data.houseId, auth.user);
    const creatorId =
      snapshot.currentMemberId ?? snapshot.members[0]?.id ?? "cm_chloe";
    const meetup = await createMeetup({
      ...parsed.data,
      createdByMemberId: creatorId,
    });
    return NextResponse.json({ meetup }, { status: 201 });
  } catch (error) {
    console.error("Failed to create meetup:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}
