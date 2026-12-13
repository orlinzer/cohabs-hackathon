import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { resetCommunitySeedData } from "@/lib/community-store";

export async function POST() {
  const auth = await requireAdminApi();
  if (!auth.ok) {
    return auth.response;
  }

  try {
    await resetCommunitySeedData();
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    console.error("Failed to reset community seed data:", error);
    return NextResponse.json(
      { error: "Database unavailable." },
      { status: 503 },
    );
  }
}
