import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  SignUpSchema,
  SignInSchema,
  getLocalDateString,
  normalizeUsage,
  createEmptyStore,
} from "../lib/account-store.ts";
import { PLANS, FREE_DAILY_LIMIT } from "../lib/plans.ts";

describe("Plan definitions", () => {
  it("defines Free (1 round, 3/day) and Pro (2 rounds, unlimited)", () => {
    assert.equal(PLANS.free.limits.dailyPlans, FREE_DAILY_LIMIT);
    assert.equal(PLANS.free.limits.maxRevisionRounds, 1);
    assert.equal(PLANS.pro.limits.dailyPlans, null);
    assert.equal(PLANS.pro.limits.maxRevisionRounds, 2);
    assert.equal(PLANS.pro.yearlyPriceInr, 4990);
  });
});

describe("Account validation schemas", () => {
  it("lowercases and validates email and name", () => {
    const ok = SignUpSchema.safeParse({
      name: "  Priyansh Patel ",
      email: "  USER@College.EDU ",
    });
    assert.equal(ok.success, true);
    if (ok.success) {
      assert.equal(ok.data.name, "Priyansh Patel");
      assert.equal(ok.data.email, "user@college.edu");
    }

    const bad = SignInSchema.safeParse({ email: "not-an-email" });
    assert.equal(bad.success, false);
  });
});

describe("Daily usage reset & store helpers", () => {
  it("resets usage count when date changes", () => {
    const today = getLocalDateString();
    const stale = normalizeUsage({ date: "2020-01-01", count: 3 }, today);
    assert.equal(stale.date, today);
    assert.equal(stale.count, 0);

    const sameDay = normalizeUsage({ date: today, count: 2 }, today);
    assert.equal(sameDay.count, 2);
  });

  it("creates an empty store with today's date", () => {
    const today = getLocalDateString();
    const store = createEmptyStore(today);
    assert.deepEqual(store.accounts, {});
    assert.equal(store.guestUsage.date, today);
    assert.equal(store.guestUsage.count, 0);
  });
});
