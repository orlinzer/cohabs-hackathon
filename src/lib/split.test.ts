import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import type {
  BatchItem,
  CatalogProduct,
  HouseMember,
  SeedData,
} from "./pantry-types.ts";
import {
  calculateBatchSplit,
  formatBatchSummary,
  getEligibleMembers,
  roundEur,
} from "./split.ts";

const seedData = JSON.parse(
  readFileSync(new URL("../../docs/SEED_CATALOG.json", import.meta.url), "utf8"),
) as SeedData;

function cloneSeed(): {
  members: HouseMember[];
  catalog: CatalogProduct[];
  batch: BatchItem[];
} {
  return {
    members: seedData.members.map((member) => ({ ...member })),
    catalog: seedData.catalog.map((product) => ({ ...product })),
    batch: seedData.initialBatch.map((item) => ({
      ...item,
      optedInMemberIds: [...item.optedInMemberIds],
    })),
  };
}

describe("getEligibleMembers", () => {
  it("excludes away members for all_home items", () => {
    const { members } = cloneSeed();
    const item: BatchItem = {
      id: "test-1",
      productId: "p1",
      quantity: 1,
      status: "running_low",
      splitMode: "all_home",
      optedInMemberIds: [],
      addedByMemberId: "m1",
    };

    const eligible = getEligibleMembers(item, members);
    assert.deepEqual(
      eligible.map((m) => m.id),
      ["m1", "m2", "m3", "m4", "m6"],
    );
  });

  it("includes only opted-in members who are not away for opt_in items", () => {
    const { members } = cloneSeed();
    const item: BatchItem = {
      id: "test-2",
      productId: "p2",
      quantity: 1,
      status: "out",
      splitMode: "opt_in",
      optedInMemberIds: ["m1", "m3", "m5"], // m5 (Matteo) is away
      addedByMemberId: "m3",
    };

    const eligible = getEligibleMembers(item, members);
    assert.deepEqual(
      eligible.map((m) => m.id),
      ["m1", "m3"],
    );
  });

  it("falls back to addedByMemberId when all opted-in members are away", () => {
    const { members } = cloneSeed();
    members[0].isAwayThisWeek = true; // m1 away
    const item: BatchItem = {
      id: "test-3",
      productId: "p2",
      quantity: 1,
      status: "out",
      splitMode: "opt_in",
      optedInMemberIds: ["m1", "m5"], // both away
      addedByMemberId: "m3",
    };

    const eligible = getEligibleMembers(item, members);
    assert.deepEqual(
      eligible.map((m) => m.id),
      ["m3"],
    );
  });

  it("falls back to addedByMemberId when all house members are away on all_home", () => {
    const { members } = cloneSeed();
    for (const member of members) {
      member.isAwayThisWeek = true;
    }

    const item: BatchItem = {
      id: "test-4",
      productId: "p1",
      quantity: 1,
      status: "running_low",
      splitMode: "all_home",
      optedInMemberIds: [],
      addedByMemberId: "m2",
    };

    const eligible = getEligibleMembers(item, members);
    assert.deepEqual(
      eligible.map((m) => m.id),
      ["m2"],
    );
  });
});

describe("calculateBatchSplit", () => {
  it("splits all_home and opt_in items accurately and excludes away members from delivery fee", () => {
    const { members, catalog, batch } = cloneSeed();
    const result = calculateBatchSplit(
      batch,
      catalog,
      members,
      seedData.house.deliveryFeeEur,
    );

    // Seed batch: p1 (€9.99), p2 (€12.49), p3 (€13.50), p4 (€14.95), 2x p7 (€7.00)
    assert.equal(result.itemsSubtotal, 57.93);
    assert.equal(result.activePayerCount, 5); // m1, m2, m3, m4, m6 (Matteo m5 is away)
    assert.equal(result.deliveryPerPerson, 1.19); // 5.95 / 5 = 1.19
    assert.equal(result.grandTotal, roundEur(57.93 + 5.95));

    const byId = new Map(
      result.memberBreakdowns.map((entry) => [entry.member.id, entry]),
    );

    // Matteo (away) owes €0.00
    assert.equal(byId.get("m5")?.itemsSubtotal, 0);
    assert.equal(byId.get("m5")?.deliveryShare, 0);
    assert.equal(byId.get("m5")?.total, 0);

    // Or (m1) is in all_home (3 items) + coffee + oat milk
    const orShare = byId.get("m1");
    assert.ok(orShare);
    assert.equal(orShare.lines.length, 5);
    assert.equal(orShare.deliveryShare, 1.19);
    assert.ok(orShare.total > 10);

    // Lucas (m3) opted into coffee (p2) only, not oat milk (p3)
    const lucasShare = byId.get("m3");
    assert.ok(lucasShare);
    assert.equal(lucasShare.lines.length, 4);
    assert.equal(
      lucasShare.lines.some((line) => line.productName.includes("Oat")),
      false,
    );
  });

  it("recalculates immediately when an opted-in member toggles isAwayThisWeek", () => {
    const { members, catalog } = cloneSeed();
    const coffeeOnly: BatchItem[] = [
      {
        id: "b-coffee",
        productId: "p2", // €12.49
        quantity: 1,
        status: "out",
        splitMode: "opt_in",
        optedInMemberIds: ["m1", "m2", "m3"],
        addedByMemberId: "m1",
      },
    ];

    const beforeAway = calculateBatchSplit(coffeeOnly, catalog, members, 5.95);
    assert.equal(beforeAway.activePayerCount, 3);

    members[2].isAwayThisWeek = true; // Lucas goes away
    const afterAway = calculateBatchSplit(coffeeOnly, catalog, members, 5.95);
    assert.equal(afterAway.activePayerCount, 2);

    const lucasAfter = afterAway.memberBreakdowns.find(
      (entry) => entry.member.id === "m3",
    );
    assert.equal(lucasAfter?.total, 0);
    assert.equal(afterAway.deliveryPerPerson, 2.98); // roundEur(5.95 / 2)
  });

  it("splits delivery fee only across members with non-zero item subtotals", () => {
    const { members, catalog } = cloneSeed();
    const singleOptIn: BatchItem[] = [
      {
        id: "b-water",
        productId: "p11", // €5.40
        quantity: 1,
        status: "running_low",
        splitMode: "opt_in",
        optedInMemberIds: ["m1", "m6"],
        addedByMemberId: "m1",
      },
    ];

    const result = calculateBatchSplit(singleOptIn, catalog, members, 5.95);
    assert.equal(result.activePayerCount, 2);
    assert.equal(result.deliveryPerPerson, 2.98);

    const nonPayers = result.memberBreakdowns.filter(
      (entry) => entry.member.id !== "m1" && entry.member.id !== "m6",
    );
    for (const nonPayer of nonPayers) {
      assert.equal(nonPayer.deliveryShare, 0);
      assert.equal(nonPayer.total, 0);
    }
  });

  it("returns zero totals and zero delivery fee when the batch is empty", () => {
    const { members, catalog } = cloneSeed();
    const result = calculateBatchSplit([], catalog, members, 5.95);

    assert.equal(result.itemsSubtotal, 0);
    assert.equal(result.deliveryFeeEur, 0);
    assert.equal(result.deliveryPerPerson, 0);
    assert.equal(result.grandTotal, 0);
    assert.equal(result.activePayerCount, 0);
    assert.equal(result.deliverySaved, 0);
  });
});

describe("formatBatchSummary", () => {
  it("formats WhatsApp/Tricount export text matching DATA_MODEL.md", () => {
    const { members, catalog, batch } = cloneSeed();
    const split = calculateBatchSplit(
      batch,
      catalog,
      members,
      seedData.house.deliveryFeeEur,
    );
    const summary = formatBatchSummary(seedData.house, split);

    assert.match(
      summary,
      /^🛒 Maison Louise — Weekly Batch Order \(Sunday 18:00\)/,
    );
    assert.match(summary, /Total: €63\.88 \(5 housemates\)/);
    assert.match(summary, /- 1x Delhaize Extra Virgin Olive Oil 1L \(€9\.99\)/);
    assert.match(summary, /- 2x Bruxelles-Propreté Brussels White Trash Bags \(60L\) 15 bags \(€7\.00\)/);
    assert.match(summary, /Split per person:/);
    assert.match(summary, /- Or: €\d+\.\d{2}/);
    assert.equal(summary.includes("- Matteo:"), false);
  });
});
