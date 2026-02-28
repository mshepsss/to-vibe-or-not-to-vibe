import { describe, it, expect } from "vitest";
import { calculateVibeScore, getVerdict } from "../scoring";
import { type CriteriaScores } from "../types";

describe("calculateVibeScore", () => {
  it("returns 100 for maximally vibeable project", () => {
    const scores: CriteriaScores = {
      complexity: 1,
      maintenance: 1,
      alternatives: 1,
      skillLevel: 10,
      costComparison: 10,
      dataSensitivity: 1,
      timeSensitivity: 10,
    };
    expect(calculateVibeScore(scores)).toBe(100);
  });

  it("returns 10 for minimally vibeable project", () => {
    const scores: CriteriaScores = {
      complexity: 10,
      maintenance: 10,
      alternatives: 10,
      skillLevel: 1,
      costComparison: 1,
      dataSensitivity: 10,
      timeSensitivity: 1,
    };
    expect(calculateVibeScore(scores)).toBe(10);
  });

  it("returns correct score for slack bot scenario", () => {
    const scores: CriteriaScores = {
      complexity: 3,
      maintenance: 2,
      alternatives: 5,
      skillLevel: 9,
      costComparison: 3,
      dataSensitivity: 3,
      timeSensitivity: 3,
    };
    const result = calculateVibeScore(scores);
    // (8*0.25 + 9*0.20 + 6*0.20 + 9*0.10 + 3*0.10 + 8*0.10 + 3*0.05) * 10
    // = (2.0 + 1.8 + 1.2 + 0.9 + 0.3 + 0.8 + 0.15) * 10 = 71.5
    expect(result).toBeCloseTo(71.5, 1);
  });

  it("returns correct score for e-commerce scenario", () => {
    const scores: CriteriaScores = {
      complexity: 7,
      maintenance: 7,
      alternatives: 9,
      skillLevel: 1,
      costComparison: 4,
      dataSensitivity: 6,
      timeSensitivity: 6,
    };
    const result = calculateVibeScore(scores);
    // (4*0.25 + 4*0.20 + 2*0.20 + 1*0.10 + 4*0.10 + 5*0.10 + 6*0.05) * 10
    // = (1.0 + 0.8 + 0.4 + 0.1 + 0.4 + 0.5 + 0.3) * 10 = 35
    expect(result).toBeCloseTo(35, 1);
  });
});

describe("getVerdict", () => {
  it("returns 'Definitely Buy' for score 20", () => {
    expect(getVerdict(20)).toBe("Definitely Buy");
  });

  it("returns 'Probably Buy' for score 35", () => {
    expect(getVerdict(35)).toBe("Probably Buy");
  });

  it("returns 'Could Go Either Way' for score 50", () => {
    expect(getVerdict(50)).toBe("Could Go Either Way");
  });

  it("returns 'Probably Vibe' for score 65", () => {
    expect(getVerdict(65)).toBe("Probably Vibe");
  });

  it("returns 'Definitely Vibe' for score 80", () => {
    expect(getVerdict(80)).toBe("Definitely Vibe");
  });

  it("returns 'Definitely Buy' for score 30 (boundary)", () => {
    expect(getVerdict(30)).toBe("Definitely Buy");
  });
});
