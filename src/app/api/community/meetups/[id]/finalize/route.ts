import { NextResponse } from "next/server";
import { requireCommunityAccess } from "@/lib/admin-api";
import { finalizeMeetupPlan, getCommunitySnapshot } from "@/lib/community-store";
import { finalizePlanSchema } from "@/lib/community-validation";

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

  const parsed = finalizePlanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Finalized plan must be 3 to 240 characters." },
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

    const meetup = await finalizeMeetupPlan(
      id,
      member.id,
      member.name,
      parsed.data.finalizedPlan,
    );
    if (!meetup) {
      return NextResponse.json({ error: "Meetup not found." }, { status: 404 });
    }
    return NextResponse.json({ meetup }, { status: 200 });
  } catch (error) {
    console.error("Failed to finalize meetup plan:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}
