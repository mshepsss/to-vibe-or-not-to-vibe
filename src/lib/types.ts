export interface CriteriaScores {
  complexity: number;
  maintenance: number;
  alternatives: number;
  skillLevel: number;
  costComparison: number;
  dataSensitivity: number;
  timeSensitivity: number;
}

export interface ExtractionResult {
  scores: Omit<CriteriaScores, "skillLevel" | "timeSensitivity">;
  alternativesList: string[];
}

export type Verdict =
  | "Definitely Buy"
  | "Probably Buy"
  | "Could Go Either Way"
  | "Probably Vibe"
  | "Definitely Vibe";

export interface EvaluationResult {
  score: number;
  verdict: Verdict;
  criteria: CriteriaScores;
  explanation: string;
  alternatives: string[];
}

export interface EvaluateRequest {
  description: string;
  skillLevel: number;
  urgency: number;
}
