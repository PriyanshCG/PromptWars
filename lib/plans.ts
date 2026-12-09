export type PlanId = "free" | "pro" | "organisations";
export type BillingCycle = "monthly" | "yearly";

export interface PlanDefinition {
  id: PlanId;
  name: string;
  priceInr: number | null;
  yearlyPriceInr?: number;
  priceLabel: string;
  billingNote: string;
  tagline: string;
  popular?: boolean;
  features: string[];
  limits: {
    dailyPlans: number | null; // null = unlimited
    maxRevisionRounds: 1 | 2;
    pdfExport: boolean;
    fullReviewLog: boolean;
    savedHistoryLimit: number;
  };
}

export const FREE_DAILY_LIMIT = 3;

export const PLANS: Record<PlanId, PlanDefinition> = {
  free: {
    id: "free",
    name: "Free",
    priceInr: 0,
    priceLabel: "₹0",
    billingNote: "No account required",
    tagline: "Try the three-agent desk with daily essentials.",
    features: [
      "3 event plans per day",
      "1 Devil's Advocate revision round",
      "Copy-as-text export",
      "Summary-only review log",
    ],
    limits: {
      dailyPlans: FREE_DAILY_LIMIT,
      maxRevisionRounds: 1,
      pdfExport: false,
      fullReviewLog: false,
      savedHistoryLimit: 0,
    },
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceInr: 499,
    yearlyPriceInr: 4990,
    priceLabel: "₹499",
    billingNote: "Demo billing: no payment is taken",
    tagline: "Full debate depth, PDF printouts, and saved plan history.",
    popular: true,
    features: [
      "Unlimited event plans",
      "Up to 2 Devil's Advocate revision rounds",
      "Print / Save as PDF stylesheet",
      "Full review log & open risks breakdown",
      "Saved history of your last 10 plans",
    ],
    limits: {
      dailyPlans: null,
      maxRevisionRounds: 2,
      pdfExport: true,
      fullReviewLog: true,
      savedHistoryLimit: 10,
    },
  },
  organisations: {
    id: "organisations",
    name: "Organisations",
    priceInr: null,
    priceLabel: "Custom",
    billingNote: "For colleges, clubs & event agencies",
    tagline: "Dedicated setup for campus fests and multi-team committees.",
    features: [
      "Everything in Pro",
      "Custom campus & vendor templates",
      "Team onboarding & workshop support",
      "Priority LLM quota guidance",
    ],
    limits: {
      dailyPlans: null,
      maxRevisionRounds: 2,
      pdfExport: true,
      fullReviewLog: true,
      savedHistoryLimit: 10,
    },
  },
};

export const COMPARISON_ROWS: Array<{
  feature: string;
  free: string;
  pro: string;
  organisations: string;
}> = [
  {
    feature: "Account required",
    free: "No",
    pro: "No (demo)",
    organisations: "Custom",
  },
  {
    feature: "Plans per day",
    free: "3 / day",
    pro: "Unlimited",
    organisations: "Unlimited",
  },
  {
    feature: "Devil's Advocate rounds",
    free: "1 revision round",
    pro: "Up to 2 revision rounds",
    organisations: "Up to 2 revision rounds",
  },
  {
    feature: "Copy as text",
    free: "Included",
    pro: "Included",
    organisations: "Included",
  },
  {
    feature: "Print / Save as PDF",
    free: "Pro only",
    pro: "Included",
    organisations: "Included",
  },
  {
    feature: "Review Log & Risks",
    free: "Summary only",
    pro: "Full round-by-round log",
    organisations: "Full round-by-round log",
  },
  {
    feature: "Saved plan history",
    free: "Locked",
    pro: "Last 10 plans (device)",
    organisations: "Last 10 plans (device)",
  },
];

export const PRICING_FAQ: Array<{ q: string; a: string }> = [
  {
    q: "Is this real billing?",
    a: "No. Demo billing: no payment is taken. We never ask for card numbers or passwords. Upgrading switches your local demo account to Pro in this browser.",
  },
  {
    q: "Do I need an account for Pro?",
    a: "No. Both Free and Pro (demo) work directly in your browser without any sign-in or sign-up.",
  },
  {
    q: "Where is my data stored?",
    a: "Everything lives locally in your browser's localStorage under the trio:v1 key. There is no database or external auth server.",
  },
  {
    q: "What happens if I clear my browser data?",
    a: "Clearing browser storage removes your demo account, daily usage count, and saved plan history on this device. You can create a fresh demo account anytime.",
  },
];
