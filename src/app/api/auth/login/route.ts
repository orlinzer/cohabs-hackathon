import { NextResponse } from "next/server";
import { authenticateUser } from "@/lib/auth-service";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const result = await authenticateUser(body);
  if (!result.ok) {
    return NextResponse.json(
      {
        error: result.error,
        fieldErrors: result.fieldErrors,
      },
      { status: result.status },
    );
  }

  return NextResponse.json({ user: result.user }, { status: 200 });
}
