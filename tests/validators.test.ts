import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateBudgetTotal } from "../lib/validators/budget.ts";
import { validateScheduleTimes } from "../lib/validators/schedule.ts";
import { validateChecklistCoverage } from "../lib/validators/checklist.ts";
import { validatePerGuestCost } from "../lib/validators/per-guest.ts";
import { EventInputSchema, getTodayLocalDateString } from "../lib/schemas.ts";

describe("validateBudgetTotal", () => {
  it("passes when budget equals target and includes 5-10% reserve", () => {
    const res = validateBudgetTotal(
      [
        { category: "Venue", amount: 20000, percent: 40, rationale: "Hall" },
        { category: "Catering", amount: 25000, percent: 50, rationale: "Food" },
        {
          category: "Reserve / Contingency",
          amount: 5000,
          percent: 10,
          rationale: "Buffer",
          isReserve: true,
        },
      ],
      50000
    );
    assert.equal(res.passed, true);
  });

  it("fails when sum does not equal target budget", () => {
    const res = validateBudgetTotal(
      [
        { category: "Venue", amount: 20000, percent: 40, rationale: "Hall" },
        {
          category: "Reserve",
          amount: 5000,
          percent: 10,
          rationale: "Buffer",
          isReserve: true,
        },
      ],
      50000
    );
    assert.equal(res.passed, false);
    assert.match(res.details, /does not equal/);
  });

  it("fails when reserve is missing", () => {
    const res = validateBudgetTotal(
      [
        { category: "Venue", amount: 25000, percent: 50, rationale: "Hall" },
        { category: "Catering", amount: 25000, percent: 50, rationale: "Food" },
      ],
      50000
    );
    assert.equal(res.passed, false);
    assert.match(res.details, /Missing an explicit 5% to 10% Reserve/);
  });

  it("fails when reserve exceeds 10%", () => {
    const res = validateBudgetTotal(
      [
        { category: "Venue", amount: 40000, percent: 80, rationale: "Hall" },
        {
          category: "Contingency Reserve",
          amount: 10000,
          percent: 20,
          rationale: "Buffer",
          isReserve: true,
        },
      ],
      50000
    );
    assert.equal(res.passed, false);
    assert.match(res.details, /must be between 5% and 10%/);
  });
});

describe("validateScheduleTimes", () => {
  it("passes for valid non-overlapping schedule", () => {
    const res = validateScheduleTimes([
      { start: "09:00", end: "10:00", title: "Setup", owner: "Crew" },
      { start: "10:00", end: "12:00", title: "Keynote", owner: "Host" },
      { start: "12:30", end: "13:30", title: "Lunch", owner: "Catering" },
    ]);
    assert.equal(res.passed, true);
  });

  it("fails on overlapping schedule items", () => {
    const res = validateScheduleTimes([
      { start: "10:00", end: "11:30", title: "Workshop", owner: "Speaker" },
      { start: "11:00", end: "12:00", title: "Lunch", owner: "Catering" },
    ]);
    assert.equal(res.passed, false);
    assert.match(res.details, /Time overlap/);
  });

  it("fails when start >= end", () => {
    const res = validateScheduleTimes([
      { start: "14:00", end: "13:00", title: "Panel", owner: "Host" },
    ]);
    assert.equal(res.passed, false);
    assert.match(res.details, /start \(14:00\) must be before end/);
  });

  it("fails when outside sensible day window", () => {
    const res = validateScheduleTimes([
      { start: "03:00", end: "05:00", title: "Early setup", owner: "Crew" },
    ]);
    assert.equal(res.passed, false);
    assert.match(res.details, /outside sensible event hours/);
  });
});

describe("validateChecklistCoverage & validatePerGuestCost", () => {
  it("passes when essentials are covered", () => {
    const res = validateChecklistCoverage(
      [
        { title: "Book venue hall", category: "Venue", due: "T-14 days", priority: "high" },
        { title: "Finalize catering menu", category: "Catering", due: "T-7 days", priority: "high" },
        { title: "Test mic and projector AV", category: "AV", due: "T-1 day", priority: "medium" },
        { title: "Assign safety volunteers", category: "Safety", due: "Event Day", priority: "medium" },
      ],
      "Tech Workshop"
    );
    assert.equal(res.passed, true);
  });

  it("warns on tight per-guest budget", () => {
    const res = validatePerGuestCost(5000, 200, "College Fest");
    assert.equal(res.passed, true);
    assert.equal(res.warnings.length, 1);
  });
});

describe("EventInputSchema", () => {
  it("rejects past dates and accepts today or future dates", () => {
    const past = EventInputSchema.safeParse({
      eventType: "Workshop",
      date: "2020-01-01",
      budgetInr: 10000,
      guests: 50,
    });
    assert.equal(past.success, false);

    const valid = EventInputSchema.safeParse({
      eventType: "Workshop",
      date: getTodayLocalDateString(),
      budgetInr: 10000,
      guests: 50,
    });
    assert.equal(valid.success, true);
  });
});
