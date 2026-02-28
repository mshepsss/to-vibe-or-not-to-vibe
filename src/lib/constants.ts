import { type Verdict } from "./types";

export const CRITERIA_WEIGHTS = {
  complexity: 0.25,
  maintenance: 0.20,
  alternatives: 0.20,
  skillLevel: 0.10,
  costComparison: 0.10,
  dataSensitivity: 0.10,
  timeSensitivity: 0.05,
} as const;

// Criteria where lower raw score = more vibeable (need inversion)
export const INVERTED_CRITERIA = [
  "complexity",
  "maintenance",
  "alternatives",
  "dataSensitivity",
] as const;

// Criteria where higher raw score = more vibeable (direct mapping)
export const DIRECT_CRITERIA = [
  "skillLevel",
  "costComparison",
  "timeSensitivity",
] as const;

export const VERDICT_THRESHOLDS: { max: number; verdict: Verdict }[] = [
  { max: 30, verdict: "Definitely Buy" },
  { max: 45, verdict: "Probably Buy" },
  { max: 55, verdict: "Could Go Either Way" },
  { max: 70, verdict: "Probably Vibe" },
  { max: 100, verdict: "Definitely Vibe" },
];

export const SKILL_LEVEL_MAP: Record<string, number> = {
  "non-technical": 1,
  beginner: 3,
  intermediate: 5,
  advanced: 9,
};

export const URGENCY_MAP: Record<string, number> = {
  "no-rush": 3,
  "within-a-month": 5,
  "this-week": 7,
  yesterday: 9,
};

export const CRITERIA_LABELS: Record<string, string> = {
  complexity: "Complexity & Scope",
  maintenance: "Maintenance Burden",
  alternatives: "Existing Alternatives",
  skillLevel: "Your Skill Level",
  costComparison: "Cost Comparison",
  dataSensitivity: "Data Sensitivity",
  timeSensitivity: "Time Sensitivity",
};
