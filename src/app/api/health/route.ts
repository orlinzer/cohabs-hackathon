import { connection, NextResponse } from "next/server";
import { getPool } from "@/db";

export async function GET() {
  await connection();
  try {
    await getPool().query("SELECT 1");
    return NextResponse.json(
      { status: "ok", database: "connected" },
      { status: 200 },
    );
  } catch (error) {
    console.error("Healthcheck failed:", error);
    return NextResponse.json(
      { status: "error", database: "disconnected" },
      { status: 503 },
    );
  }
}
