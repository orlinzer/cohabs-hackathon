import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-api";
import { getAdminOverviewData } from "@/lib/pantry-store";

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) {
    return auth.response;
  }

  const overview = await getAdminOverviewData();
  return NextResponse.json({ orders: overview.orders }, { status: 200 });
}
