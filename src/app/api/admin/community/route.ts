import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import {
  cancelOrDeleteMeetup,
  getAdminCommunityOverview,
  runProactiveMatchmaker,
} from "@/lib/community-store";
import { runMatchmakerSchema } from "@/lib/community-validation";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const overview = await getAdminCommunityOverview();
    return NextResponse.json(overview, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch admin community overview:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) {
    return auth.response;
  }

  let body: unknown = {};
  try {
    const text = await request.text();
    body = text ? JSON.parse(text) : {};
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = runMatchmakerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid matchmaker trigger payload." },
      { status: 400 },
    );
  }

  try {
    const created = await runProactiveMatchmaker({
      focusMemberId: parsed.data.targetMemberId,
      maxToGenerate: parsed.data.targetMemberId ? 1 : 4,
    });
    const overview = await getAdminCommunityOverview();
    return NextResponse.json({ created, overview }, { status: 201 });
  } catch (error) {
    console.error("Admin matchmaker trigger failed:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) {
    return auth.response;
  }

  const { searchParams } = new URL(request.url);
  const meetupId = searchParams.get("meetupId");
  if (!meetupId) {
    return NextResponse.json(
      { error: "meetupId query parameter is required." },
      { status: 400 },
    );
  }

  try {
    const removed = await cancelOrDeleteMeetup(meetupId);
    if (!removed) {
      return NextResponse.json({ error: "Meetup not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    console.error("Failed to delete meetup:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}
