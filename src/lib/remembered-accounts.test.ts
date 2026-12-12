import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  deriveInitials,
  parseRememberedAccounts,
  removeRememberedAccountFromList,
  sanitizeNextPath,
  upsertRememberedAccountList,
} from "./remembered-accounts.ts";

describe("deriveInitials", () => {
  it("computes initials for multi-word and single-word names", () => {
    assert.equal(deriveInitials("Or Linzer"), "OL");
    assert.equal(deriveInitials("Camille"), "CA");
    assert.equal(deriveInitials("  "), "CU");
  });
});

describe("upsertRememberedAccountList", () => {
  it("stores sanitized public profile info without credentials and moves active user first", () => {
    const step1 = upsertRememberedAccountList(
      [],
      { email: "OrLinzer@gmail.com", name: "Or Linzer" },
      "2026-12-11T10:00:00.000Z",
    );
    assert.equal(step1.length, 1);
    assert.equal(step1[0].email, "orlinzer@gmail.com");
    assert.equal(step1[0].initials, "OL");
    assert.deepEqual(Object.keys(step1[0]).sort(), [
      "email",
      "initials",
      "lastSignedInAt",
      "name",
    ]);

    const step2 = upsertRememberedAccountList(
      step1,
      { email: "camille@example.com", name: "Camille Laurent" },
      "2026-12-11T10:05:00.000Z",
    );
    assert.equal(step2.length, 2);
    assert.equal(step2[0].email, "camille@example.com");

    const step3 = upsertRememberedAccountList(
      step2,
      { email: "orlinzer@gmail.com", name: "Or Linzer" },
      "2026-12-11T10:10:00.000Z",
    );
    assert.equal(step3.length, 2);
    assert.equal(step3[0].email, "orlinzer@gmail.com");
  });

  it("caps remembered users to 8 entries", () => {
    let list = upsertRememberedAccountList([], {
      email: "user0@example.com",
      name: "User 0",
    });
    for (let i = 1; i <= 10; i++) {
      list = upsertRememberedAccountList(list, {
        email: `user${i}@example.com`,
        name: `User ${i}`,
      });
    }
    assert.equal(list.length, 8);
    assert.equal(list[0].email, "user10@example.com");
  });
});

describe("removeRememberedAccountFromList", () => {
  it("forgets the matching email case-insensitively without removing other accounts", () => {
    const seed = upsertRememberedAccountList(
      upsertRememberedAccountList([], {
        email: "orlinzer@gmail.com",
        name: "Or Linzer",
      }),
      { email: "camille@example.com", name: "Camille Laurent" },
    );

    const remaining = removeRememberedAccountFromList(seed, "ORLINZER@GMAIL.COM");
    assert.equal(remaining.length, 1);
    assert.equal(remaining[0].email, "camille@example.com");
  });
});

describe("parseRememberedAccounts", () => {
  it("handles corrupt JSON and deduplicates malformed payloads safely", () => {
    assert.deepEqual(parseRememberedAccounts(null), []);
    assert.deepEqual(parseRememberedAccounts("{not-json"), []);
    const parsed = parseRememberedAccounts(
      JSON.stringify([
        { email: "ORLINZER@gmail.com", name: "Or Linzer" },
        { email: "orlinzer@gmail.com", name: "Duplicate Or" },
        { email: "invalid-email", name: "Bad" },
        null,
      ]),
    );
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0].email, "orlinzer@gmail.com");
    assert.equal(parsed[0].initials, "OL");
  });
});

describe("sanitizeNextPath", () => {
  it("blocks external or protocol-relative open redirects and preserves safe routes", () => {
    assert.equal(sanitizeNextPath(undefined), "/matches");
    assert.equal(sanitizeNextPath("https://evil.example"), "/matches");
    assert.equal(sanitizeNextPath("//evil.example/admin"), "/matches");
    assert.equal(sanitizeNextPath("/admin"), "/admin");
    assert.equal(sanitizeNextPath("/meetups?tab=chat"), "/meetups?tab=chat");
  });
});
