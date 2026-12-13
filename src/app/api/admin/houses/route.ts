import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import {
  createCommunityHouse,
  getAdminCommunityOverview,
} from "@/lib/community-store";
import { createCommunityHouseSchema } from "@/lib/community-validation";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) {
    return auth.response;
  }

  const overview = await getAdminCommunityOverview();
  return NextResponse.json({ houses: overview.houses }, { status: 200 });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) {
    return auth.response;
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

  const parsed = createCommunityHouseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid house payload." },
      { status: 400 },
    );
  }

  const house = await createCommunityHouse(parsed.data);
  return NextResponse.json({ house }, { status: 201 });
}
