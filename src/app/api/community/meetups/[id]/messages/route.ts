import { NextResponse } from "next/server";
import { requireCommunityAccess } from "@/lib/admin-api";
import { addMeetupMessage, getCommunitySnapshot } from "@/lib/community-store";
import { createMessageSchema } from "@/lib/community-validation";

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

  const parsed = createMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Message cannot be empty." },
      { status: 400 },
    );
  }

  try {
    const { id } = await params;
    const snapshot = await getCommunitySnapshot(undefined, auth.user);
    const member =
      snapshot.members.find((m) => m.id === snapshot.currentMemberId) ??
      snapshot.members[0];
    if (!member) {
      return NextResponse.json(
        { error: "Resident profile not found." },
        { status: 404 },
      );
    }

    const message = await addMeetupMessage({
      meetupId: id,
      memberId: member.id,
      memberName: member.name,
      body: parsed.data.body,
    });
    if (!message) {
      return NextResponse.json({ error: "Meetup not found." }, { status: 404 });
    }
    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    console.error("Failed to post meetup message:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}
