import { connection, NextResponse } from "next/server";
import { buildVersionPayload } from "@/lib/version";

export async function GET() {
  await connection();
  return NextResponse.json(buildVersionPayload(), {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}
