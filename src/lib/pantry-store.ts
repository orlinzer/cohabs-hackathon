import "server-only";

import { randomUUID } from "node:crypto";
import { and, asc, count, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  batchItems,
  batchOrders,
  houseMembers,
  houses,
  products,
  scrapeRuns,
  type PublicUser,
} from "@/db/schema";
import type {
  BatchItem,
  BatchOrderRecord,
  CatalogProduct,
  Category,
  DietaryTag,
  HouseInfo,
  HouseMember,
  PantrySnapshot,
  ScrapeRunRecord,
  SplitMode,
  StockStatus,
} from "./pantry-types";
import { deriveInitials } from "./remembered-accounts";
import { SEED_DATA } from "./seed-data";
import { calculateBatchSplit, formatBatchSummary } from "./split";

const DEFAULT_HOUSE_ID = SEED_DATA.house.id;
const DEFAULT_INVITE_CODE = "LOUISE-2026";

export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "true";
}

function mapHouseRow(row: typeof houses.$inferSelect): HouseInfo {
  return {
    id: row.id,
    name: row.name,
    neighborhood: row.neighborhood,
    nextBatchCutoff: row.nextBatchCutoff,
    deliveryFeeEur: Number(row.deliveryFeeEur),
    inviteCode: row.inviteCode,
  };
}

function mapProductRow(row: typeof products.$inferSelect): CatalogProduct {
  return {
    id: row.id,
    name: row.name,
    brand: row.brand,
    store: row.store,
    category: row.category,
    unit: row.unit,
    priceEur: Number(row.priceEur),
    imageUrl: row.imageUrl ?? "/images/products/fallback.svg",
    dietaryTags: Array.isArray(row.dietaryTags) ? row.dietaryTags : [],
    isStaple: row.isStaple,
    source: row.source,
    externalCode: row.externalCode,
    lastScrapedAt: row.lastScrapedAt ? row.lastScrapedAt.toISOString() : null,
  };
}

function mapMemberRow(row: typeof houseMembers.$inferSelect): HouseMember {
  return {
    id: row.id,
    houseId: row.houseId,
    userId: row.userId,
    name: row.name,
    room: row.room,
    avatarInitials: row.avatarInitials,
    dietary: row.dietary,
    isAwayThisWeek: row.isAwayThisWeek,
  };
}

function mapBatchRow(row: typeof batchItems.$inferSelect): BatchItem {
  return {
    id: row.id,
    houseId: row.houseId,
    productId: row.productId,
    quantity: row.quantity,
    status: row.status,
    splitMode: row.splitMode,
    optedInMemberIds: Array.isArray(row.optedInMemberIds)
      ? row.optedInMemberIds
      : [],
    addedByMemberId: row.addedByMemberId,
    isRecurring: row.isRecurring,
  };
}

function mapOrderRow(
  row: typeof batchOrders.$inferSelect,
): BatchOrderRecord {
  return {
    id: row.id,
    houseId: row.houseId,
    referenceCode: row.referenceCode,
    totalEur: Number(row.totalEur),
    activeMemberCount: row.activeMemberCount,
    summaryText: row.summaryText,
    confirmedByMemberId: row.confirmedByMemberId,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapScrapeRunRow(
  row: typeof scrapeRuns.$inferSelect,
): ScrapeRunRecord {
  return {
    id: row.id,
    store: row.store,
    source: row.source,
    status: row.status,
    itemsFetched: row.itemsFetched,
    itemsUpserted: row.itemsUpserted,
    notes: row.notes,
    startedAt: row.startedAt.toISOString(),
    finishedAt: row.finishedAt ? row.finishedAt.toISOString() : null,
  };
}

let isPantrySeedVerified = false;
let pantrySeedInFlight: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (isPantrySeedVerified) {
    return;
  }
  if (pantrySeedInFlight) {
    return pantrySeedInFlight;
  }

  pantrySeedInFlight = runEnsurePantrySeeded()
    .then(() => {
      isPantrySeedVerified = true;
    })
    .finally(() => {
      pantrySeedInFlight = null;
    });

  return pantrySeedInFlight;
}

async function runEnsurePantrySeeded(): Promise<void> {
  const db = getDb();
  const [[{ houseCount }], [{ productCount }], [{ memberCount }]] =
    await Promise.all([
    db.select({ houseCount: count() }).from(houses),
    db.select({ productCount: count() }).from(products),
    db.select({ memberCount: count() }).from(houseMembers),
  ]);

  if (houseCount > 0 && productCount > 0 && memberCount > 0) {
    return;
  }

  await db.transaction(async (tx) => {
    await tx
      .insert(houses)
      .values({
        id: SEED_DATA.house.id,
        name: SEED_DATA.house.name,
        neighborhood: SEED_DATA.house.neighborhood,
        nextBatchCutoff: SEED_DATA.house.nextBatchCutoff,
        deliveryFeeEur: SEED_DATA.house.deliveryFeeEur.toFixed(2),
        inviteCode: DEFAULT_INVITE_CODE,
      })
      .onConflictDoNothing();

    await tx
      .insert(products)
      .values(
        SEED_DATA.catalog.map((product) => ({
          id: product.id,
          name: product.name,
          brand: product.brand,
          store: product.store,
          category: product.category,
          unit: product.unit,
          priceEur: product.priceEur.toFixed(2),
          imageUrl: product.imageUrl ?? `/images/products/${product.id}.jpg`,
          dietaryTags: product.dietaryTags,
          isStaple: product.isStaple,
          source: "seed" as const,
          externalCode: `seed:${product.id}`,
        })),
      )
      .onConflictDoNothing();

    const [{ existingMembers }] = await tx
      .select({ existingMembers: count() })
      .from(houseMembers);

    if (existingMembers === 0) {
      await tx
        .insert(houseMembers)
        .values(
          SEED_DATA.members.map((member, index) => ({
            id: member.id,
            houseId: DEFAULT_HOUSE_ID,
            name: member.name,
            room: member.room,
            avatarInitials: member.avatarInitials,
            dietary: member.dietary,
            isAwayThisWeek: member.isAwayThisWeek,
            sortOrder: index,
          })),
        )
        .onConflictDoNothing();

      await tx
        .insert(batchItems)
        .values(
          SEED_DATA.initialBatch.map((item, index) => ({
            id: item.id,
            houseId: DEFAULT_HOUSE_ID,
            productId: item.productId,
            quantity: item.quantity,
            status: item.status,
            splitMode: item.splitMode,
            optedInMemberIds: item.optedInMemberIds,
            addedByMemberId: item.addedByMemberId,
            isRecurring: false,
            sortOrder: index,
          })),
        )
        .onConflictDoNothing();
    }
  });
}

async function ensureUserLinkedMember(
  user: PublicUser,
  houseId: string,
): Promise<string> {
  const db = getDb();
  const houseMemberRows = await db
    .select()
    .from(houseMembers)
    .where(eq(houseMembers.houseId, houseId))
    .orderBy(asc(houseMembers.sortOrder));

  const alreadyLinked = houseMemberRows.find((m) => m.userId === user.id);
  if (alreadyLinked) {
    return alreadyLinked.id;
  }

  const firstName = user.name.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
  const unlinkedMatch = houseMemberRows.find(
    (m) =>
      !m.userId &&
      (m.name.trim().toLowerCase() === user.name.trim().toLowerCase() ||
        (firstName.length >= 2 && m.name.trim().toLowerCase() === firstName)),
  );

  if (unlinkedMatch) {
    await db
      .update(houseMembers)
      .set({ userId: user.id, updatedAt: new Date() })
      .where(eq(houseMembers.id, unlinkedMatch.id));
    return unlinkedMatch.id;
  }

  const memberId = `m-${user.id.slice(0, 8)}`;
  const displayName = user.name.trim().split(/\s+/)[0] || user.name.trim();
  await db
    .insert(houseMembers)
    .values({
      id: memberId,
      houseId,
      userId: user.id,
      name: displayName,
      room: "Resident",
      avatarInitials: deriveInitials(user.name),
      dietary: "none",
      isAwayThisWeek: false,
      sortOrder: houseMemberRows.length + 1,
    })
    .onConflictDoNothing();

  return memberId;
}

export async function getPantrySnapshot(
  requestedHouseId?: string,
  currentUser?: PublicUser | null,
): Promise<PantrySnapshot> {
  await ensureSeeded();
  const db = getDb();

  const allHouseRows = await db
    .select()
    .from(houses)
    .orderBy(asc(houses.createdAt));

  const resolvedHouseRow =
    allHouseRows.find((h) => h.id === requestedHouseId) ??
    allHouseRows.find((h) => h.id === DEFAULT_HOUSE_ID) ??
    allHouseRows[0];

  const activeHouseId = resolvedHouseRow?.id ?? DEFAULT_HOUSE_ID;
  const currentMemberId = currentUser
    ? await ensureUserLinkedMember(currentUser, activeHouseId)
    : null;

  const [productRows, memberRows, batchRows, orderRows] = await Promise.all([
    db
      .select()
      .from(products)
      .orderBy(desc(products.isStaple), asc(products.name)),
    db
      .select()
      .from(houseMembers)
      .where(eq(houseMembers.houseId, activeHouseId))
      .orderBy(asc(houseMembers.sortOrder)),
    db
      .select()
      .from(batchItems)
      .where(eq(batchItems.houseId, activeHouseId))
      .orderBy(asc(batchItems.sortOrder)),
    db
      .select()
      .from(batchOrders)
      .where(eq(batchOrders.houseId, activeHouseId))
      .orderBy(desc(batchOrders.createdAt))
      .limit(10),
  ]);

  const recentOrders = orderRows.map(mapOrderRow);

  return {
    house: resolvedHouseRow
      ? mapHouseRow(resolvedHouseRow)
      : { ...SEED_DATA.house, inviteCode: DEFAULT_INVITE_CODE },
    houses: allHouseRows.map(mapHouseRow),
    catalog: productRows.map(mapProductRow),
    members: memberRows.map(mapMemberRow),
    batch: batchRows.map(mapBatchRow),
    latestOrder: recentOrders[0] ?? null,
    recentOrders,
    demoMode: isDemoMode(),
    currentUser: currentUser
      ? {
          id: currentUser.id,
          name: currentUser.name,
          email: currentUser.email,
          role: currentUser.role,
        }
      : null,
    currentMemberId,
  };
}

export async function updateHouseMember(
  memberId: string,
  updates: { isAwayThisWeek?: boolean; dietary?: DietaryTag },
): Promise<HouseMember | null> {
  await ensureSeeded();
  const db = getDb();

  const [updated] = await db
    .update(houseMembers)
    .set({
      ...(updates.isAwayThisWeek !== undefined
        ? { isAwayThisWeek: updates.isAwayThisWeek }
        : {}),
      ...(updates.dietary !== undefined ? { dietary: updates.dietary } : {}),
      updatedAt: new Date(),
    })
    .where(eq(houseMembers.id, memberId))
    .returning();

  return updated ? mapMemberRow(updated) : null;
}

export async function addOrIncrementBatchItem(input: {
  houseId?: string;
  productId: string;
  quantity: number;
  status: StockStatus;
  splitMode: SplitMode;
  optedInMemberIds: string[];
  addedByMemberId: string;
  isRecurring?: boolean;
}): Promise<BatchItem> {
  await ensureSeeded();
  const db = getDb();
  const houseId = input.houseId ?? DEFAULT_HOUSE_ID;

  const [productRow] = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.id, input.productId))
    .limit(1);

  if (!productRow) {
    throw new Error("UNKNOWN_PRODUCT");
  }

  const existingRows = await db
    .select()
    .from(batchItems)
    .where(
      and(
        eq(batchItems.houseId, houseId),
        eq(batchItems.productId, input.productId),
      ),
    )
    .limit(1);

  const existing = existingRows[0];
  if (existing) {
    const nextQty = Math.min(99, existing.quantity + input.quantity);
    const mergedOptIns =
      input.splitMode === "opt_in"
        ? Array.from(
            new Set([...existing.optedInMemberIds, ...input.optedInMemberIds]),
          )
        : existing.optedInMemberIds;

    const [updated] = await db
      .update(batchItems)
      .set({
        quantity: nextQty,
        status: input.status,
        updatedAt: new Date(),
        ...(input.splitMode === "opt_in"
          ? { optedInMemberIds: mergedOptIns }
          : {}),
      })
      .where(eq(batchItems.id, existing.id))
      .returning();

    return mapBatchRow(updated);
  }

  const existingAll = await db
    .select({ sortOrder: batchItems.sortOrder })
    .from(batchItems)
    .orderBy(desc(batchItems.sortOrder))
    .limit(1);

  const nextSortOrder = (existingAll[0]?.sortOrder ?? -1) + 1;
  const optedInMemberIds =
    input.splitMode === "opt_in"
      ? Array.from(
          new Set(
            input.optedInMemberIds.length > 0
              ? input.optedInMemberIds
              : [input.addedByMemberId],
          ),
        )
      : [];

  const [created] = await db
    .insert(batchItems)
    .values({
      id: `b-${randomUUID().slice(0, 8)}`,
      houseId,
      productId: input.productId,
      quantity: input.quantity,
      status: input.status,
      splitMode: input.splitMode,
      optedInMemberIds,
      addedByMemberId: input.addedByMemberId,
      isRecurring: input.isRecurring ?? false,
      sortOrder: nextSortOrder,
    })
    .returning();

  return mapBatchRow(created);
}

export async function updateBatchItem(
  itemId: string,
  updates: {
    quantity?: number;
    status?: StockStatus;
    splitMode?: SplitMode;
    optedInMemberIds?: string[];
    isRecurring?: boolean;
  },
): Promise<BatchItem | null> {
  await ensureSeeded();
  const db = getDb();

  const [updated] = await db
    .update(batchItems)
    .set({
      ...(updates.quantity !== undefined ? { quantity: updates.quantity } : {}),
      ...(updates.status !== undefined ? { status: updates.status } : {}),
      ...(updates.splitMode !== undefined
        ? { splitMode: updates.splitMode }
        : {}),
      ...(updates.optedInMemberIds !== undefined
        ? { optedInMemberIds: updates.optedInMemberIds }
        : {}),
      ...(updates.isRecurring !== undefined
        ? { isRecurring: updates.isRecurring }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(batchItems.id, itemId))
    .returning();

  return updated ? mapBatchRow(updated) : null;
}

export async function deleteBatchItem(itemId: string): Promise<boolean> {
  await ensureSeeded();
  const db = getDb();

  const deleted = await db
    .delete(batchItems)
    .where(eq(batchItems.id, itemId))
    .returning({ id: batchItems.id });

  return deleted.length > 0;
}

export async function createBatchOrder(
  confirmedByMemberId: string,
  houseId = DEFAULT_HOUSE_ID,
): Promise<BatchOrderRecord> {
  const snapshot = await getPantrySnapshot(houseId);
  const split = calculateBatchSplit(
    snapshot.batch,
    snapshot.catalog,
    snapshot.members,
    snapshot.house.deliveryFeeEur,
  );
  const summaryText = formatBatchSummary(snapshot.house, split);
  const prefix = snapshot.house.id.slice(0, 2).toUpperCase();
  const referenceCode = `${prefix}-${randomUUID().slice(0, 6).toUpperCase()}`;

  const db = getDb();
  const [inserted] = await db
    .insert(batchOrders)
    .values({
      houseId: snapshot.house.id,
      referenceCode,
      totalEur: split.grandTotal.toFixed(2),
      activeMemberCount: split.activePayerCount,
      summaryText,
      confirmedByMemberId,
    })
    .returning();

  return mapOrderRow(inserted);
}

export async function createCustomProduct(input: {
  name: string;
  brand: string;
  store: string;
  category: Category;
  unit: string;
  priceEur: number;
  imageUrl?: string;
  dietaryTags: DietaryTag[];
  isStaple: boolean;
}): Promise<CatalogProduct> {
  await ensureSeeded();
  const db = getDb();
  const id = `custom-${randomUUID().slice(0, 8)}`;

  const [created] = await db
    .insert(products)
    .values({
      id,
      name: input.name,
      brand: input.brand,
      store: input.store,
      category: input.category,
      unit: input.unit,
      priceEur: input.priceEur.toFixed(2),
      imageUrl: input.imageUrl ?? "/images/products/fallback.svg",
      dietaryTags: input.dietaryTags,
      isStaple: input.isStaple,
      source: "custom",
      externalCode: `custom:${id}`,
    })
    .returning();

  return mapProductRow(created);
}

export async function updateProduct(
  productId: string,
  updates: {
    priceEur?: number;
    isStaple?: boolean;
    category?: Category;
  },
): Promise<CatalogProduct | null> {
  await ensureSeeded();
  const db = getDb();

  const [updated] = await db
    .update(products)
    .set({
      ...(updates.priceEur !== undefined
        ? { priceEur: updates.priceEur.toFixed(2) }
        : {}),
      ...(updates.isStaple !== undefined
        ? { isStaple: updates.isStaple }
        : {}),
      ...(updates.category !== undefined
        ? { category: updates.category }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(products.id, productId))
    .returning();

  return updated ? mapProductRow(updated) : null;
}

export async function deleteProduct(productId: string): Promise<boolean> {
  await ensureSeeded();
  const db = getDb();

  const deleted = await db
    .delete(products)
    .where(eq(products.id, productId))
    .returning({ id: products.id });

  return deleted.length > 0;
}

export async function createHouse(input: {
  name: string;
  neighborhood: string;
  nextBatchCutoff: string;
  deliveryFeeEur: number;
}): Promise<HouseInfo> {
  await ensureSeeded();
  const db = getDb();

  const slug = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);
  const id = `${slug || "house"}-${randomUUID().slice(0, 4)}`;
  const inviteCode = `${(slug || "COHABS").slice(0, 6).toUpperCase()}-${randomUUID().slice(0, 4).toUpperCase()}`;

  const [created] = await db
    .insert(houses)
    .values({
      id,
      name: input.name,
      neighborhood: input.neighborhood,
      nextBatchCutoff: input.nextBatchCutoff,
      deliveryFeeEur: input.deliveryFeeEur.toFixed(2),
      inviteCode,
    })
    .returning();

  return mapHouseRow(created);
}

export async function joinHouseByInviteCode(input: {
  inviteCode: string;
  name: string;
  room: string;
  dietary: DietaryTag;
  userId?: string | null;
}): Promise<{ house: HouseInfo; member: HouseMember } | null> {
  await ensureSeeded();
  const db = getDb();

  const normalizedCode = input.inviteCode.trim().toUpperCase();
  const [houseRow] = await db
    .select()
    .from(houses)
    .where(eq(houses.inviteCode, normalizedCode))
    .limit(1);

  if (!houseRow) {
    return null;
  }

  const parts = input.name.trim().split(/\s+/);
  const initials =
    parts.length >= 2
      ? `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase()
      : input.name.trim().slice(0, 2).toUpperCase();

  const [{ memberCount }] = await db
    .select({ memberCount: count() })
    .from(houseMembers)
    .where(eq(houseMembers.houseId, houseRow.id));

  const [memberRow] = await db
    .insert(houseMembers)
    .values({
      id: `m-${randomUUID().slice(0, 8)}`,
      houseId: houseRow.id,
      userId: input.userId ?? null,
      name: input.name.trim(),
      room: input.room.trim(),
      avatarInitials: initials || "CH",
      dietary: input.dietary,
      isAwayThisWeek: false,
      sortOrder: memberCount,
    })
    .returning();

  return {
    house: mapHouseRow(houseRow),
    member: mapMemberRow(memberRow),
  };
}

export async function getAdminOverviewData(): Promise<{
  houses: HouseInfo[];
  members: HouseMember[];
  products: CatalogProduct[];
  scrapeRuns: ScrapeRunRecord[];
  orders: BatchOrderRecord[];
}> {
  await ensureSeeded();
  const db = getDb();

  const [houseRows, memberRows, productRows, scrapeRows, orderRows] =
    await Promise.all([
      db.select().from(houses).orderBy(asc(houses.createdAt)),
      db.select().from(houseMembers).orderBy(asc(houseMembers.sortOrder)),
      db
        .select()
        .from(products)
        .orderBy(desc(products.createdAt), asc(products.name)),
      db
        .select()
        .from(scrapeRuns)
        .orderBy(desc(scrapeRuns.startedAt))
        .limit(20),
      db
        .select()
        .from(batchOrders)
        .orderBy(desc(batchOrders.createdAt))
        .limit(30),
    ]);

  return {
    houses: houseRows.map(mapHouseRow),
    members: memberRows.map(mapMemberRow),
    products: productRows.map(mapProductRow),
    scrapeRuns: scrapeRows.map(mapScrapeRunRow),
    orders: orderRows.map(mapOrderRow),
  };
}

export async function resetPantryData(): Promise<PantrySnapshot> {
  isPantrySeedVerified = false;
  const db = getDb();

  await db.transaction(async (tx) => {
    await tx.delete(batchOrders);
    await tx.delete(batchItems);
    await tx.delete(houseMembers);
    await tx.delete(houses);
    await tx.delete(products).where(eq(products.source, "custom"));

    await tx.insert(houses).values({
      id: SEED_DATA.house.id,
      name: SEED_DATA.house.name,
      neighborhood: SEED_DATA.house.neighborhood,
      nextBatchCutoff: SEED_DATA.house.nextBatchCutoff,
      deliveryFeeEur: SEED_DATA.house.deliveryFeeEur.toFixed(2),
      inviteCode: DEFAULT_INVITE_CODE,
    });

    for (const product of SEED_DATA.catalog) {
      await tx
        .insert(products)
        .values({
          id: product.id,
          name: product.name,
          brand: product.brand,
          store: product.store,
          category: product.category,
          unit: product.unit,
          priceEur: product.priceEur.toFixed(2),
          imageUrl: product.imageUrl ?? `/images/products/${product.id}.jpg`,
          dietaryTags: product.dietaryTags,
          isStaple: product.isStaple,
          source: "seed",
          externalCode: `seed:${product.id}`,
        })
        .onConflictDoUpdate({
          target: products.id,
          set: {
            name: product.name,
            brand: product.brand,
            store: product.store,
            category: product.category,
            unit: product.unit,
            priceEur: product.priceEur.toFixed(2),
            imageUrl: product.imageUrl ?? `/images/products/${product.id}.jpg`,
            dietaryTags: product.dietaryTags,
            isStaple: product.isStaple,
            updatedAt: new Date(),
          },
        });
    }

    await tx.insert(houseMembers).values(
      SEED_DATA.members.map((member, index) => ({
        id: member.id,
        houseId: DEFAULT_HOUSE_ID,
        name: member.name,
        room: member.room,
        avatarInitials: member.avatarInitials,
        dietary: member.dietary,
        isAwayThisWeek: member.isAwayThisWeek,
        sortOrder: index,
      })),
    );

    await tx.insert(batchItems).values(
      SEED_DATA.initialBatch.map((item, index) => ({
        id: item.id,
        houseId: DEFAULT_HOUSE_ID,
        productId: item.productId,
        quantity: item.quantity,
        status: item.status,
        splitMode: item.splitMode,
        optedInMemberIds: item.optedInMemberIds,
        addedByMemberId: item.addedByMemberId,
        isRecurring: false,
        sortOrder: index,
      })),
    );
  });

  return getPantrySnapshot(DEFAULT_HOUSE_ID);
}
