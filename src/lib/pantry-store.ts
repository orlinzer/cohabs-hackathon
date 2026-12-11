import "server-only";

import { randomUUID } from "node:crypto";
import { asc, count, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { batchItems, batchOrders, houseMembers } from "@/db/schema";
import type {
  BatchItem,
  BatchOrderRecord,
  DietaryTag,
  HouseMember,
  PantrySnapshot,
  SplitMode,
  StockStatus,
} from "./pantry-types";
import { SEED_DATA } from "./seed-data";
import { calculateBatchSplit, formatBatchSummary } from "./split";

function mapMemberRow(row: typeof houseMembers.$inferSelect): HouseMember {
  return {
    id: row.id,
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
    productId: row.productId,
    quantity: row.quantity,
    status: row.status,
    splitMode: row.splitMode,
    optedInMemberIds: Array.isArray(row.optedInMemberIds)
      ? row.optedInMemberIds
      : [],
    addedByMemberId: row.addedByMemberId,
  };
}

function mapOrderRow(
  row: typeof batchOrders.$inferSelect,
): BatchOrderRecord {
  return {
    id: row.id,
    referenceCode: row.referenceCode,
    totalEur: Number(row.totalEur),
    activeMemberCount: row.activeMemberCount,
    summaryText: row.summaryText,
    confirmedByMemberId: row.confirmedByMemberId,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function ensureSeeded(): Promise<void> {
  const db = getDb();
  const [{ memberCount }] = await db
    .select({ memberCount: count() })
    .from(houseMembers);

  if (memberCount > 0) {
    return;
  }

  await db.transaction(async (tx) => {
    const [{ existingCount }] = await tx
      .select({ existingCount: count() })
      .from(houseMembers);
    if (existingCount > 0) {
      return;
    }

    await tx
      .insert(houseMembers)
      .values(
        SEED_DATA.members.map((member, index) => ({
          id: member.id,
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
          productId: item.productId,
          quantity: item.quantity,
          status: item.status,
          splitMode: item.splitMode,
          optedInMemberIds: item.optedInMemberIds,
          addedByMemberId: item.addedByMemberId,
          sortOrder: index,
        })),
      )
      .onConflictDoNothing();
  });
}

export async function getPantrySnapshot(): Promise<PantrySnapshot> {
  await ensureSeeded();
  const db = getDb();

  const [memberRows, batchRows, orderRows] = await Promise.all([
    db.select().from(houseMembers).orderBy(asc(houseMembers.sortOrder)),
    db.select().from(batchItems).orderBy(asc(batchItems.sortOrder)),
    db
      .select()
      .from(batchOrders)
      .orderBy(desc(batchOrders.createdAt))
      .limit(1),
  ]);

  return {
    house: SEED_DATA.house,
    catalog: SEED_DATA.catalog,
    members: memberRows.map(mapMemberRow),
    batch: batchRows.map(mapBatchRow),
    latestOrder: orderRows[0] ? mapOrderRow(orderRows[0]) : null,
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
  productId: string;
  quantity: number;
  status: StockStatus;
  splitMode: SplitMode;
  optedInMemberIds: string[];
  addedByMemberId: string;
}): Promise<BatchItem> {
  await ensureSeeded();
  const db = getDb();

  const existingRows = await db
    .select()
    .from(batchItems)
    .where(eq(batchItems.productId, input.productId))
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
      productId: input.productId,
      quantity: input.quantity,
      status: input.status,
      splitMode: input.splitMode,
      optedInMemberIds,
      addedByMemberId: input.addedByMemberId,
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
): Promise<BatchOrderRecord> {
  const snapshot = await getPantrySnapshot();
  const split = calculateBatchSplit(
    snapshot.batch,
    snapshot.catalog,
    snapshot.members,
    snapshot.house.deliveryFeeEur,
  );
  const summaryText = formatBatchSummary(snapshot.house, split);
  const referenceCode = `ML-${randomUUID().slice(0, 6).toUpperCase()}`;

  const db = getDb();
  const [inserted] = await db
    .insert(batchOrders)
    .values({
      referenceCode,
      totalEur: split.grandTotal.toFixed(2),
      activeMemberCount: split.activePayerCount,
      summaryText,
      confirmedByMemberId,
    })
    .returning();

  return mapOrderRow(inserted);
}

export async function resetPantryData(): Promise<PantrySnapshot> {
  const db = getDb();

  await db.transaction(async (tx) => {
    await tx.delete(batchOrders);
    await tx.delete(batchItems);
    await tx.delete(houseMembers);

    await tx.insert(houseMembers).values(
      SEED_DATA.members.map((member, index) => ({
        id: member.id,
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
        productId: item.productId,
        quantity: item.quantity,
        status: item.status,
        splitMode: item.splitMode,
        optedInMemberIds: item.optedInMemberIds,
        addedByMemberId: item.addedByMemberId,
        sortOrder: index,
      })),
    );
  });

  return getPantrySnapshot();
}
