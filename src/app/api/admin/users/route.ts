import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { listAllUsers } from "@/lib/auth-service";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const users = await listAllUsers();
  return NextResponse.json({ users }, { status: 200 });
}
