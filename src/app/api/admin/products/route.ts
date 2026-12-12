import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/admin-api";
import {
  deleteProduct,
  getAdminOverviewData,
  updateProduct,
} from "@/lib/pantry-store";
import { updateProductSchema } from "@/lib/pantry-validation";

const patchAdminProductSchema = updateProductSchema.and(
  z.object({ id: z.string().min(1) }),
);

export async function GET() {
  const auth = await requireAdminApi();
  if (!auth.ok) {
    return auth.response;
  }

  const overview = await getAdminOverviewData();
  return NextResponse.json(
    {
      products: overview.products,
      scrapeRuns: overview.scrapeRuns,
    },
    { status: 200 },
  );
}

export async function PATCH(request: Request) {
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

  const parsed = patchAdminProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid product update payload." },
      { status: 400 },
    );
  }

  const { id, ...updates } = parsed.data;
  const updated = await updateProduct(id, updates);
  if (!updated) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  return NextResponse.json({ product: updated }, { status: 200 });
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) {
    return auth.response;
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json(
      { error: "Missing product id query parameter." },
      { status: 400 },
    );
  }

  const deleted = await deleteProduct(id);
  if (!deleted) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
