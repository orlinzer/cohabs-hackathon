import { NextResponse } from "next/server";
import { requireCommunityAccess } from "@/lib/admin-api";
import { getCommunitySnapshot } from "@/lib/community-store";
import { runMatchmakerSchema } from "@/lib/community-validation";
import { runGeminiMatchPipeline } from "@/lib/gemini-matcher";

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
      { error: "Invalid matchmaker payload." },
      { status: 400 },
    );
  }

  try {
    const snapshotBefore = await getCommunitySnapshot(
      parsed.data.houseId,
      auth.user,
    );
    const result = await runGeminiMatchPipeline({
      focusMemberId:
        parsed.data.targetMemberId ?? snapshotBefore.currentMemberId ?? undefined,
      houseId: parsed.data.houseId ?? snapshotBefore.house.id,
      adHocVibe: parsed.data.adHocVibe,
      scope: parsed.data.scope,
      scopes: parsed.data.scopes,
      preferredTimeWindow: parsed.data.preferredTimeWindow,
      groupSizePref: parsed.data.groupSizePref,
      groupSizePrefs: parsed.data.groupSizePrefs,
      budgetPref: parsed.data.budgetPref,
      dietary: parsed.data.dietary,
      wantToTry: parsed.data.wantToTry,
      maxToGenerate: 3,
    });
    const snapshot = await getCommunitySnapshot(parsed.data.houseId, auth.user);
    return NextResponse.json(
      {
        created: result.created,
        proposals: result.proposals,
        engineMode: result.engineMode,
        usedLiveEmbedding: result.usedLiveEmbedding,
        usedModel: result.usedModel,
        budgetStatus: result.budgetStatus,
        suppressedReason: result.suppressedReason ?? null,
        snapshot,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Matchmaker failed:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}
