import type {
  BatchItem,
  BatchSplitResult,
  CatalogProduct,
  HouseInfo,
  HouseMember,
  ItemSplitBreakdown,
  MemberItemLine,
  MemberSplitBreakdown,
} from "./pantry-types";

export function roundEur(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function formatEur(amount: number): string {
  return `€${roundEur(amount).toFixed(2)}`;
}

export function getEligibleMembers(
  item: BatchItem,
  members: HouseMember[],
): HouseMember[] {
  let eligible: HouseMember[];

  if (item.splitMode === "all_home") {
    eligible = members.filter((member) => !member.isAwayThisWeek);
  } else {
    const optedInSet = new Set(item.optedInMemberIds);
    eligible = members.filter(
      (member) => optedInSet.has(member.id) && !member.isAwayThisWeek,
    );
  }

  if (eligible.length > 0) {
    return eligible;
  }

  const fallbackMember = members.find(
    (member) => member.id === item.addedByMemberId,
  );
  return fallbackMember ? [fallbackMember] : [];
}

export function calculateBatchSplit(
  items: BatchItem[],
  catalog: CatalogProduct[],
  members: HouseMember[],
  deliveryFeeEur = 5.95,
): BatchSplitResult {
  const catalogMap = new Map<string, CatalogProduct>(
    catalog.map((product) => [product.id, product]),
  );

  const memberLines = new Map<string, MemberItemLine[]>();
  const memberSubtotals = new Map<string, number>();

  for (const member of members) {
    memberLines.set(member.id, []);
    memberSubtotals.set(member.id, 0);
  }

  const itemBreakdowns: ItemSplitBreakdown[] = [];
  let itemsSubtotal = 0;

  for (const item of items) {
    if (item.quantity <= 0) {
      continue;
    }

    const product = catalogMap.get(item.productId);
    if (!product) {
      continue;
    }

    const eligible = getEligibleMembers(item, members);
    const lineTotal = roundEur(product.priceEur * item.quantity);
    itemsSubtotal = roundEur(itemsSubtotal + lineTotal);

    const perMemberShare =
      eligible.length > 0 ? roundEur(lineTotal / eligible.length) : 0;

    for (const member of eligible) {
      const currentSubtotal = memberSubtotals.get(member.id) ?? 0;
      memberSubtotals.set(member.id, roundEur(currentSubtotal + perMemberShare));

      const lines = memberLines.get(member.id) ?? [];
      lines.push({
        itemId: item.id,
        productName: product.name,
        brand: product.brand,
        unit: product.unit,
        quantity: item.quantity,
        splitMode: item.splitMode,
        shareEur: perMemberShare,
      });
      memberLines.set(member.id, lines);
    }

    itemBreakdowns.push({
      item,
      product,
      lineTotal,
      eligibleMemberIds: eligible.map((member) => member.id),
      perMemberShare,
    });
  }

  const activePayerIds = new Set(
    members
      .filter((member) => (memberSubtotals.get(member.id) ?? 0) > 0)
      .map((member) => member.id),
  );
  const activePayerCount = activePayerIds.size;
  const effectiveDeliveryFee = activePayerCount > 0 ? roundEur(deliveryFeeEur) : 0;
  const deliveryPerPerson =
    activePayerCount > 0 ? roundEur(effectiveDeliveryFee / activePayerCount) : 0;

  const memberBreakdowns: MemberSplitBreakdown[] = members.map((member) => {
    const subtotal = memberSubtotals.get(member.id) ?? 0;
    const deliveryShare = activePayerIds.has(member.id) ? deliveryPerPerson : 0;
    const total = roundEur(subtotal + deliveryShare);

    return {
      member,
      itemsSubtotal: subtotal,
      deliveryShare,
      total,
      lines: memberLines.get(member.id) ?? [],
    };
  });

  const grandTotal = roundEur(itemsSubtotal + effectiveDeliveryFee);
  const deliverySaved =
    activePayerCount > 1
      ? roundEur((activePayerCount - 1) * deliveryFeeEur)
      : 0;
  const estimatedBulkSavings = roundEur(itemsSubtotal * 0.08);

  return {
    items: itemBreakdowns,
    memberBreakdowns,
    itemsSubtotal,
    deliveryFeeEur: effectiveDeliveryFee,
    deliveryPerPerson,
    grandTotal,
    activePayerCount,
    deliverySaved,
    estimatedBulkSavings,
  };
}

export function formatBatchSummary(
  house: HouseInfo,
  split: BatchSplitResult,
): string {
  const houseLabel = house.name.replace(/^Cohabs\s+/i, "");
  const header = `🛒 ${houseLabel} — Weekly Batch Order (${house.nextBatchCutoff})`;
  const totalLine = `Total: ${formatEur(split.grandTotal)} (${split.activePayerCount} housemates)`;

  const itemLines =
    split.items.length > 0
      ? split.items.map(
          ({ item, product, lineTotal }) =>
            `- ${item.quantity}x ${product.brand} ${product.name} ${product.unit} (${formatEur(lineTotal)})`,
        )
      : ["- (No items in batch)"];

  const activeSplits = split.memberBreakdowns.filter((entry) => entry.total > 0);
  const splitLines =
    activeSplits.length > 0
      ? activeSplits.map(
          (entry) => `- ${entry.member.name}: ${formatEur(entry.total)}`,
        )
      : ["- (No active shares)"];

  return [
    header,
    totalLine,
    "",
    "Items:",
    ...itemLines,
    "",
    "Split per person:",
    ...splitLines,
  ].join("\n");
}
