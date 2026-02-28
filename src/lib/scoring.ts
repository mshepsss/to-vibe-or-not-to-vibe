import { type CriteriaScores, type Verdict } from "./types";
import {
  CRITERIA_WEIGHTS,
  INVERTED_CRITERIA,
  VERDICT_THRESHOLDS,
} from "./constants";

export const calculateVibeScore = (scores: CriteriaScores): number => {
  let weightedSum = 0;

  for (const [criterion, weight] of Object.entries(CRITERIA_WEIGHTS)) {
    const rawScore = scores[criterion as keyof CriteriaScores];
    const vibeFav = (INVERTED_CRITERIA as readonly string[]).includes(criterion)
      ? 11 - rawScore
      : rawScore;
    weightedSum += vibeFav * weight;
  }

  return Math.round(weightedSum * 100) / 10;
};

export const getVerdict = (score: number): Verdict => {
  for (const { max, verdict } of VERDICT_THRESHOLDS) {
    if (score <= max) return verdict;
  }
  return "Definitely Vibe";
};
