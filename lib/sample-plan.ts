import {
  getTodayLocalDateString,
  type EventInput,
  type FinalPlanResult,
} from "@/lib/schemas";

export function getSampleEventInput(): EventInput {
  const d = new Date();
  d.setDate(d.getDate() + 14);
  const futureDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(d.getDate()).padStart(2, "0")}`;

  return {
    eventType: "College Tech Fest",
    date: futureDate >= getTodayLocalDateString() ? futureDate : getTodayLocalDateString(),
    budgetInr: 75000,
    currency: "INR",
    guests: 150,
    venueType: "campus",
    startTime: "09:30",
    endTime: "17:30",
    notes: "Keynote + 2 parallel workshops, vegetarian snacks, stage mic and projector needed.",
    maxRevisionRounds: 2,
  };
}

export function getStaticSamplePlan(): FinalPlanResult {
  const input = getSampleEventInput();
  return {
    id: "sample-static-plan",
    createdAt: new Date().toISOString(),
    input,
    mastermind: {
      steps: [
        {
          id: "step-1",
          title: "Structure full-day campus tech fest schedule with setup buffers",
          assigned_to: "workhorse",
          feeds: "schedule",
        },
        {
          id: "step-2",
          title: "Allocate ₹75,000 across AV, catering, kits, and 8% reserve",
          assigned_to: "workhorse",
          feeds: "budget",
        },
        {
          id: "step-3",
          title: "Create T-14 to Event Day execution and safety checklist",
          assigned_to: "workhorse",
          feeds: "checklist",
        },
      ],
      constraints: [
        "Keep per-guest food and kit spend balanced for 150 attendees.",
        "Include a 30-minute AV soundcheck before registration opens.",
        "Hold an explicit 5% to 10% contingency reserve.",
      ],
    },
    plan: {
      schedule: [
        { start: "08:30", end: "09:15", title: "Venue setup, stage mic & projector check", owner: "AV & Tech Team" },
        { start: "09:15", end: "09:45", title: "Attendee registration & badge pickup", owner: "Volunteer Desk" },
        { start: "09:45", end: "10:45", title: "Opening Keynote & Problem Statement Brief", owner: "Program Lead" },
        { start: "10:45", end: "11:05", title: "Morning tea & vegetarian snacks break", owner: "Catering Lead" },
        { start: "11:05", end: "13:00", title: "Hands-on AI & Web Workshop Session", owner: "Workshop Mentors" },
        { start: "13:00", end: "14:00", title: "Lunch & networking", owner: "Catering Lead" },
        { start: "14:00", end: "16:00", title: "Team build sprint & demo showcase", owner: "Jury & Mentors" },
        { start: "16:00", end: "16:45", title: "Closing awards & teardown", owner: "Core Organizers" },
      ],
      budget: [
        {
          category: "Catering & Refreshments (Veg)",
          amount: 33000,
          percent: 44,
          rationale: "Morning tea/snacks and lunch box at ₹220/guest for 150 attendees.",
          isReserve: false,
        },
        {
          category: "AV, Stage Mic & Projector Rental",
          amount: 15000,
          percent: 20,
          rationale: "Cordless mics, PA speakers, backup cables, and auditorium projector.",
          isReserve: false,
        },
        {
          category: "Printing, Badges & Speaker Kits",
          amount: 12000,
          percent: 16,
          rationale: "Lanyards, directional standees, certificates, and mentor tokens.",
          isReserve: false,
        },
        {
          category: "Campus Logistics & Decor",
          amount: 9000,
          percent: 12,
          rationale: "Extension boards, registration table setup, and backdrop banner.",
          isReserve: false,
        },
        {
          category: "Reserve / Contingency",
          amount: 6000,
          percent: 8,
          rationale: "Explicit 8% buffer for last-minute AV cables or extra guest plates.",
          isReserve: true,
        },
      ],
      checklist: [
        { title: "Confirm campus auditorium booking & power backup", category: "Venue", due: "T-14 days", priority: "high" },
        { title: "Lock vegetarian catering menu & headcount buffer", category: "Catering", due: "T-7 days", priority: "high" },
        { title: "Book AV vendor for mics, PA, and projector", category: "AV & Tech", due: "T-7 days", priority: "high" },
        { title: "Print attendee badges, standees, and Wi-Fi cards", category: "Logistics", due: "T-3 days", priority: "medium" },
        { title: "Run full mic and slide deck test in auditorium", category: "AV & Tech", due: "T-1 day", priority: "high" },
        { title: "Brief 8 student volunteers & place first-aid kit at desk", category: "Safety", due: "Event Day", priority: "medium" },
      ],
    },
    validation: {
      allPassed: true,
      checks: [
        { name: "Budget Total & Reserve", passed: true, details: "Exact match at ₹75,000 with 8.0% explicit reserve.", warnings: [] },
        { name: "Schedule Integrity", passed: true, details: "8 non-overlapping blocks from 08:30 to 16:45.", warnings: [] },
        { name: "Checklist Coverage", passed: true, details: "6 tasks covering core essentials for College Tech Fest.", warnings: [] },
        { name: "Per-Guest Cost Sanity", passed: true, details: "₹500 per guest across 150 guests.", warnings: [] },
      ],
      errors: [],
      warnings: [],
    },
    reviewLog: [
      {
        round: 1,
        validation: {
          allPassed: false,
          checks: [],
          errors: ["Schedule Integrity: Registration overlapped with AV soundcheck."],
          warnings: [],
        },
        review: {
          verdict: "reject",
          summary: "Registration started at 09:00 while AV setup ran until 09:30.",
          issues: [
            {
              severity: "high",
              area: "schedule",
              description: "AV setup and attendee registration overlap between 09:00 and 09:30.",
              suggestedFix: "Finish AV soundcheck by 09:15 before opening registration.",
            },
          ],
          residualRisks: [
            "Campus Wi-Fi congestion during afternoon build sprint.",
            "Late arrival of keynote speaker.",
          ],
        },
      },
      {
        round: 2,
        validation: {
          allPassed: true,
          checks: [],
          errors: [],
          warnings: [],
        },
        review: {
          verdict: "approve",
          summary: "Schedule overlap resolved; 8% reserve and vegetarian catering fit cleanly.",
          issues: [],
          residualRisks: [
            "Campus Wi-Fi congestion during afternoon build sprint.",
            "Backup HDMI/USB-C adapters needed for guest speakers.",
          ],
        },
      },
    ],
    finalVerdict: "approved",
    openRisks: [
      "Campus Wi-Fi congestion during afternoon build sprint.",
      "Backup HDMI/USB-C adapters needed for guest speakers.",
    ],
    roundsCompleted: 2,
  };
}
