import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  evaluateUserRemovalPolicy,
  isSyntheticUserMemberId,
} from "./admin-user-policy.ts";
import { deleteUserSchema } from "./validation.ts";

describe("admin user removal policy", () => {
  it("blocks removing the owner account regardless of email casing", () => {
    const decision = evaluateUserRemovalPolicy({
      actorUserId: "11111111-1111-4111-8111-111111111111",
      target: {
        id: "22222222-2222-4222-8222-222222222222",
        email: "OrLinzer@GMAIL.com",
        role: "admin",
      },
      ownerEmail: "orlinzer@gmail.com",
      adminCount: 2,
    });

    assert.equal(decision.ok, false);
    if (!decision.ok) {
      assert.equal(decision.status, 400);
      assert.match(decision.error, /owner account/i);
    }
  });

  it("blocks removing your own currently signed-in account", () => {
    const decision = evaluateUserRemovalPolicy({
      actorUserId: "22222222-2222-4222-8222-222222222222",
      target: {
        id: "22222222-2222-4222-8222-222222222222",
        email: "co-admin@example.com",
        role: "admin",
      },
      ownerEmail: "orlinzer@gmail.com",
      adminCount: 2,
    });

    assert.equal(decision.ok, false);
    if (!decision.ok) {
      assert.equal(decision.status, 400);
      assert.match(decision.error, /your own/i);
    }
  });

  it("blocks removing the last remaining admin", () => {
    const decision = evaluateUserRemovalPolicy({
      actorUserId: "11111111-1111-4111-8111-111111111111",
      target: {
        id: "33333333-3333-4333-8333-333333333333",
        email: "sole-admin@example.com",
        role: "admin",
      },
      ownerEmail: "orlinzer@gmail.com",
      adminCount: 1,
    });

    assert.equal(decision.ok, false);
    if (!decision.ok) {
      assert.equal(decision.status, 400);
      assert.match(decision.error, /last remaining admin/i);
    }
  });

  it("allows removing a member or secondary admin when another admin exists", () => {
    const memberDecision = evaluateUserRemovalPolicy({
      actorUserId: "11111111-1111-4111-8111-111111111111",
      target: {
        id: "44444444-4444-4444-8444-444444444444",
        email: "resident@example.com",
        role: "member",
      },
      ownerEmail: "orlinzer@gmail.com",
      adminCount: 1,
    });
    assert.deepEqual(memberDecision, { ok: true });

    const secondAdminDecision = evaluateUserRemovalPolicy({
      actorUserId: "11111111-1111-4111-8111-111111111111",
      target: {
        id: "55555555-5555-4555-8555-555555555555",
        email: "second-admin@example.com",
        role: "admin",
      },
      ownerEmail: "orlinzer@gmail.com",
      adminCount: 2,
    });
    assert.deepEqual(secondAdminDecision, { ok: true });
  });
});

describe("synthetic member ID matching and deleteUserSchema", () => {
  it("identifies synthetic user member IDs while sparing seeded IDs", () => {
    const userId = "abcd1234-1111-4111-8111-111111111111";
    assert.equal(isSyntheticUserMemberId("cm-abcd1234-flagey", userId), true);
    assert.equal(isSyntheticUserMemberId("m-abcd1234", userId), true);
    assert.equal(isSyntheticUserMemberId("mem_101", userId), false);
    assert.equal(isSyntheticUserMemberId("m1", userId), false);
    assert.equal(isSyntheticUserMemberId("cm-deadbeef-flagey", userId), false);
  });

  it("validates UUID payloads with deleteUserSchema", () => {
    assert.equal(
      deleteUserSchema.safeParse({
        userId: "abcd1234-1111-4111-8111-111111111111",
      }).success,
      true,
    );
    assert.equal(deleteUserSchema.safeParse({ userId: "not-a-uuid" }).success, false);
    assert.equal(deleteUserSchema.safeParse({ userId: "" }).success, false);
  });
});
