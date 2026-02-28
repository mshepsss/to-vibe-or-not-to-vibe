# To Vibe or Not to Vibe — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a single-page Next.js app that takes a natural language app idea and returns a "vibe or buy" verdict via deterministic scoring + LLM explanation.

**Architecture:** Single-page Next.js app with one API route. Two LLM calls (Claude Haiku): one to extract criteria from user input, one to generate the explanation. Deterministic weighted formula sits between them. No database, no auth.

**Tech Stack:** Next.js 15 (App Router), TypeScript, Tailwind CSS, Anthropic SDK (`@anthropic-ai/sdk`), Claude Haiku (`claude-haiku-4-5-20251001`)

---

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`, `tsconfig.json`, `tailwind.config.ts`, `next.config.ts`, `src/app/layout.tsx`, `src/app/page.tsx`, `.env.local`, `.gitignore`

**Step 1: Scaffold Next.js project**

Run:
```bash
cd C:/Users/Matt/to-vibe-or-not-to-vibe
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --no-import-alias --turbopack
```

Select defaults when prompted. This creates the full Next.js scaffold.

**Step 2: Install Anthropic SDK**

Run:
```bash
cd C:/Users/Matt/to-vibe-or-not-to-vibe
npm install @anthropic-ai/sdk
```

**Step 3: Create .env.local**

Create `C:/Users/Matt/to-vibe-or-not-to-vibe/.env.local`:
```
ANTHROPIC_API_KEY=your-api-key-here
```

**Step 4: Verify project runs**

Run:
```bash
cd C:/Users/Matt/to-vibe-or-not-to-vibe
npm run dev
```

Expected: Dev server starts on localhost:3000 without errors.

**Step 5: Commit**

```bash
git add -A
git commit -m "scaffold next.js project with anthropic sdk"
```

---

### Task 2: Types & Constants

**Files:**
- Create: `src/lib/types.ts`
- Create: `src/lib/constants.ts`

**Step 1: Create shared types**

Create `src/lib/types.ts`:
```typescript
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
```

**Step 2: Create constants**

Create `src/lib/constants.ts`:
```typescript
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
```

**Step 3: Commit**

```bash
git add src/lib/types.ts src/lib/constants.ts
git commit -m "add shared types and constants for scoring model"
```

---

### Task 3: Scoring Engine (TDD)

**Files:**
- Create: `src/lib/scoring.ts`
- Create: `src/lib/__tests__/scoring.test.ts`

**Step 1: Install test dependencies**

Run:
```bash
cd C:/Users/Matt/to-vibe-or-not-to-vibe
npm install -D vitest @vitejs/plugin-react
```

Add to `package.json` scripts:
```json
"test": "vitest run",
"test:watch": "vitest"
```

Create `vitest.config.ts` at project root:
```typescript
import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    globals: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
```

**Step 2: Write failing tests**

Create `src/lib/__tests__/scoring.test.ts`:
```typescript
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
```

**Step 3: Run tests to verify they fail**

Run: `cd C:/Users/Matt/to-vibe-or-not-to-vibe && npm test`

Expected: FAIL — module `../scoring` not found.

**Step 4: Implement scoring engine**

Create `src/lib/scoring.ts`:
```typescript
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

  return Math.round(weightedSum * 10) / 1;
};

export const getVerdict = (score: number): Verdict => {
  for (const { max, verdict } of VERDICT_THRESHOLDS) {
    if (score <= max) return verdict;
  }
  return "Definitely Vibe";
};
```

**Step 5: Run tests to verify they pass**

Run: `cd C:/Users/Matt/to-vibe-or-not-to-vibe && npm test`

Expected: All 10 tests PASS.

**Step 6: Commit**

```bash
git add src/lib/scoring.ts src/lib/__tests__/scoring.test.ts vitest.config.ts package.json package-lock.json
git commit -m "add scoring engine with tests"
```

---

### Task 4: LLM Prompts & Response Parsing

**Files:**
- Create: `src/lib/llm.ts`
- Create: `src/lib/__tests__/llm.test.ts`

**Step 1: Write failing tests for response parsing**

Create `src/lib/__tests__/llm.test.ts`:
```typescript
import { describe, it, expect } from "vitest";
import { parseExtractionResponse, buildExtractionPrompt, buildExplanationPrompt } from "../llm";

describe("parseExtractionResponse", () => {
  it("parses valid JSON extraction response", () => {
    const response = JSON.stringify({
      complexity: 4,
      maintenance: 3,
      alternatives: 7,
      costComparison: 5,
      dataSensitivity: 2,
      alternativesList: ["Todoist", "TickTick"],
    });
    const result = parseExtractionResponse(response);
    expect(result.scores.complexity).toBe(4);
    expect(result.scores.maintenance).toBe(3);
    expect(result.scores.alternatives).toBe(7);
    expect(result.scores.costComparison).toBe(5);
    expect(result.scores.dataSensitivity).toBe(2);
    expect(result.alternativesList).toEqual(["Todoist", "TickTick"]);
  });

  it("clamps scores to 1-10 range", () => {
    const response = JSON.stringify({
      complexity: 0,
      maintenance: 15,
      alternatives: 5,
      costComparison: -2,
      dataSensitivity: 11,
      alternativesList: [],
    });
    const result = parseExtractionResponse(response);
    expect(result.scores.complexity).toBe(1);
    expect(result.scores.maintenance).toBe(10);
    expect(result.scores.costComparison).toBe(1);
    expect(result.scores.dataSensitivity).toBe(10);
  });

  it("extracts JSON from markdown code block", () => {
    const response = "Here is the analysis:\n```json\n" + JSON.stringify({
      complexity: 5,
      maintenance: 5,
      alternatives: 5,
      costComparison: 5,
      dataSensitivity: 5,
      alternativesList: [],
    }) + "\n```";
    const result = parseExtractionResponse(response);
    expect(result.scores.complexity).toBe(5);
  });
});

describe("buildExtractionPrompt", () => {
  it("includes the user description in the prompt", () => {
    const prompt = buildExtractionPrompt("I want to build a todo app");
    expect(prompt).toContain("I want to build a todo app");
  });

  it("asks for JSON output", () => {
    const prompt = buildExtractionPrompt("test");
    expect(prompt).toContain("JSON");
  });
});

describe("buildExplanationPrompt", () => {
  it("includes verdict and score", () => {
    const prompt = buildExplanationPrompt(
      "todo app",
      { complexity: 2, maintenance: 2, alternatives: 9, skillLevel: 3, costComparison: 2, dataSensitivity: 1, timeSensitivity: 3 },
      61,
      "Probably Vibe",
      ["Todoist", "Apple Reminders"]
    );
    expect(prompt).toContain("Probably Vibe");
    expect(prompt).toContain("61");
    expect(prompt).toContain("Todoist");
  });

  it("instructs LLM to mention alternatives when score is high", () => {
    const prompt = buildExplanationPrompt(
      "todo app",
      { complexity: 2, maintenance: 2, alternatives: 8, skillLevel: 3, costComparison: 2, dataSensitivity: 1, timeSensitivity: 3 },
      61,
      "Probably Vibe",
      ["Todoist", "Apple Reminders"]
    );
    expect(prompt).toMatch(/alternative/i);
  });
});
```

**Step 2: Run tests to verify they fail**

Run: `cd C:/Users/Matt/to-vibe-or-not-to-vibe && npm test`

Expected: FAIL — module `../llm` not found.

**Step 3: Implement LLM module**

Create `src/lib/llm.ts`:
```typescript
import Anthropic from "@anthropic-ai/sdk";
import { type ExtractionResult, type CriteriaScores, type Verdict } from "./types";
import { CRITERIA_LABELS } from "./constants";

const client = new Anthropic();

const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));

export const parseExtractionResponse = (text: string): ExtractionResult => {
  // Extract JSON from markdown code block if present
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const jsonStr = jsonMatch ? jsonMatch[1].trim() : text.trim();
  const parsed = JSON.parse(jsonStr);

  return {
    scores: {
      complexity: clamp(parsed.complexity, 1, 10),
      maintenance: clamp(parsed.maintenance, 1, 10),
      alternatives: clamp(parsed.alternatives, 1, 10),
      costComparison: clamp(parsed.costComparison, 1, 10),
      dataSensitivity: clamp(parsed.dataSensitivity, 1, 10),
    },
    alternativesList: parsed.alternativesList ?? [],
  };
};

export const buildExtractionPrompt = (description: string): string => {
  return `You are evaluating an app idea to determine whether it should be built from scratch ("vibecoded") or whether the user should buy/use an existing solution.

Analyze the following app idea and score it on these 5 criteria, each from 1-10:

1. **complexity** (1 = trivial single feature, 10 = complex multi-system platform with auth, payments, integrations)
2. **maintenance** (1 = set and forget, 10 = constant updates, security patches, data management, user support)
3. **alternatives** (1 = nothing like this exists, 10 = many excellent existing solutions)
4. **costComparison** (1 = existing tools are free/cheap, 10 = existing SaaS solutions are very expensive)
5. **dataSensitivity** (1 = no sensitive data, 10 = handles financial, medical, or highly personal data)

Also provide **alternativesList**: an array of notable existing products/services that solve this problem (empty array if none exist).

App idea: "${description}"

Respond with ONLY valid JSON in this exact format, no other text:
{
  "complexity": <number>,
  "maintenance": <number>,
  "alternatives": <number>,
  "costComparison": <number>,
  "dataSensitivity": <number>,
  "alternativesList": ["Product1", "Product2"]
}`;
};

export const buildExplanationPrompt = (
  description: string,
  criteria: CriteriaScores,
  score: number,
  verdict: Verdict,
  alternatives: string[]
): string => {
  const criteriaBreakdown = Object.entries(criteria)
    .map(([key, value]) => `- ${CRITERIA_LABELS[key] ?? key}: ${value}/10`)
    .join("\n");

  const alternativesNote =
    criteria.alternatives >= 7
      ? `\n\nIMPORTANT: The alternatives score is high (${criteria.alternatives}/10). You MUST mention these specific alternatives by name and explain why the user should seriously consider them before building: ${alternatives.join(", ")}. Be direct about this.`
      : "";

  return `You are explaining the results of a "build vs buy" analysis for an app idea in the vibecoding era.

The user described this idea: "${description}"

Analysis results:
- Overall score: ${score}/100
- Verdict: ${verdict}

Criteria breakdown:
${criteriaBreakdown}

Existing alternatives found: ${alternatives.length > 0 ? alternatives.join(", ") : "None notable"}
${alternativesNote}

Write a 2-3 paragraph explanation of this verdict. Be conversational, direct, and specific to their idea. Explain which factors most influenced the score. If the verdict leans toward "buy," be honest about why building it yourself is risky. If it leans toward "vibe," be encouraging but mention any caveats. Do not use headers or bullet points — just flowing paragraphs.`;
};

export const extractCriteria = async (
  description: string
): Promise<ExtractionResult> => {
  const response = await client.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 512,
    messages: [{ role: "user", content: buildExtractionPrompt(description) }],
  });

  const text =
    response.content[0].type === "text" ? response.content[0].text : "";
  return parseExtractionResponse(text);
};

export const generateExplanation = async (
  description: string,
  criteria: CriteriaScores,
  score: number,
  verdict: Verdict,
  alternatives: string[]
): Promise<string> => {
  const response = await client.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: buildExplanationPrompt(
          description,
          criteria,
          score,
          verdict,
          alternatives
        ),
      },
    ],
  });

  return response.content[0].type === "text" ? response.content[0].text : "";
};
```

**Step 4: Run tests to verify they pass**

Run: `cd C:/Users/Matt/to-vibe-or-not-to-vibe && npm test`

Expected: All tests PASS (existing scoring tests + new parsing/prompt tests).

**Step 5: Commit**

```bash
git add src/lib/llm.ts src/lib/__tests__/llm.test.ts
git commit -m "add llm prompts and response parsing with tests"
```

---

### Task 5: API Route

**Files:**
- Create: `src/app/api/evaluate/route.ts`

**Step 1: Implement the API route**

Create `src/app/api/evaluate/route.ts`:
```typescript
import { NextResponse } from "next/server";
import { type EvaluateRequest, type CriteriaScores } from "@/lib/types";
import { calculateVibeScore, getVerdict } from "@/lib/scoring";
import { extractCriteria, generateExplanation } from "@/lib/llm";

export async function POST(request: Request) {
  try {
    const body: EvaluateRequest = await request.json();

    if (!body.description || body.description.trim().length === 0) {
      return NextResponse.json(
        { error: "Description is required" },
        { status: 400 }
      );
    }

    // Step 1: Extract criteria via LLM
    const extraction = await extractCriteria(body.description);

    // Step 2: Combine with dropdown values and score
    const criteria: CriteriaScores = {
      ...extraction.scores,
      skillLevel: body.skillLevel,
      timeSensitivity: body.urgency,
    };

    const score = calculateVibeScore(criteria);
    const verdict = getVerdict(score);

    // Step 3: Generate explanation via LLM
    const explanation = await generateExplanation(
      body.description,
      criteria,
      score,
      verdict,
      extraction.alternativesList
    );

    // Step 4: Return result
    return NextResponse.json({
      score,
      verdict,
      criteria,
      explanation,
      alternatives: extraction.alternativesList,
    });
  } catch (error) {
    console.error("Evaluation error:", error);
    return NextResponse.json(
      { error: "Failed to evaluate idea. Please try again." },
      { status: 500 }
    );
  }
}
```

**Step 2: Verify dev server starts without errors**

Run: `cd C:/Users/Matt/to-vibe-or-not-to-vibe && npm run dev`

Expected: Server starts on localhost:3000.

**Step 3: Commit**

```bash
git add src/app/api/evaluate/route.ts
git commit -m "add POST /api/evaluate route"
```

---

### Task 6: InputForm Component

**Files:**
- Create: `src/components/InputForm.tsx`

**Step 1: Create the input form component**

Create `src/components/InputForm.tsx`:
```tsx
"use client";

import { useState } from "react";
import { type EvaluateRequest, type EvaluationResult } from "@/lib/types";
import { SKILL_LEVEL_MAP, URGENCY_MAP } from "@/lib/constants";

interface InputFormProps {
  onResult: (result: EvaluationResult) => void;
  onLoading: (loading: boolean) => void;
  onError: (error: string | null) => void;
}

export const InputForm = ({ onResult, onLoading, onError }: InputFormProps) => {
  const [description, setDescription] = useState("");
  const [skillLevel, setSkillLevel] = useState("intermediate");
  const [urgency, setUrgency] = useState("no-rush");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || isSubmitting) return;

    setIsSubmitting(true);
    onLoading(true);
    onError(null);

    try {
      const payload: EvaluateRequest = {
        description: description.trim(),
        skillLevel: SKILL_LEVEL_MAP[skillLevel],
        urgency: URGENCY_MAP[urgency],
      };

      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Something went wrong");
      }

      const result: EvaluationResult = await res.json();
      onResult(result);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsSubmitting(false);
      onLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-6">
      <div>
        <label htmlFor="description" className="block text-sm font-medium text-zinc-400 mb-2">
          Describe the app you want to build
        </label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="I want to build an app that..."
          rows={4}
          className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-4 py-3 text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
          disabled={isSubmitting}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="skill" className="block text-sm font-medium text-zinc-400 mb-2">
            Your technical skill level
          </label>
          <select
            id="skill"
            value={skillLevel}
            onChange={(e) => setSkillLevel(e.target.value)}
            className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-4 py-3 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            disabled={isSubmitting}
          >
            <option value="non-technical">Non-technical</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>

        <div>
          <label htmlFor="urgency" className="block text-sm font-medium text-zinc-400 mb-2">
            How soon do you need this?
          </label>
          <select
            id="urgency"
            value={urgency}
            onChange={(e) => setUrgency(e.target.value)}
            className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-4 py-3 text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            disabled={isSubmitting}
          >
            <option value="no-rush">No rush</option>
            <option value="within-a-month">Within a month</option>
            <option value="this-week">This week</option>
            <option value="yesterday">Yesterday</option>
          </select>
        </div>
      </div>

      <button
        type="submit"
        disabled={isSubmitting || !description.trim()}
        className="w-full rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-zinc-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {isSubmitting ? "Consulting the vibe oracle..." : "Should I Vibe It?"}
      </button>
    </form>
  );
};
```

**Step 2: Commit**

```bash
git add src/components/InputForm.tsx
git commit -m "add input form component"
```

---

### Task 7: ResultsGauge Component

**Files:**
- Create: `src/components/ResultsGauge.tsx`

**Step 1: Create the gauge component**

Create `src/components/ResultsGauge.tsx`:
```tsx
"use client";

import { useEffect, useState } from "react";
import { type Verdict } from "@/lib/types";

interface ResultsGaugeProps {
  score: number;
  verdict: Verdict;
}

export const ResultsGauge = ({ score, verdict }: ResultsGaugeProps) => {
  const [animatedScore, setAnimatedScore] = useState(50);

  useEffect(() => {
    // Small delay to trigger animation
    const timeout = setTimeout(() => setAnimatedScore(score), 100);
    return () => clearTimeout(timeout);
  }, [score]);

  // Map score (0-100) to angle (-90 to 90 degrees)
  const needleAngle = (animatedScore / 100) * 180 - 90;

  const verdictColor =
    score <= 30
      ? "text-red-400"
      : score <= 45
        ? "text-orange-400"
        : score <= 55
          ? "text-yellow-400"
          : score <= 70
            ? "text-lime-400"
            : "text-green-400";

  return (
    <div className="flex flex-col items-center gap-4">
      <svg viewBox="0 0 200 120" className="w-full max-w-sm">
        {/* Gauge arc background */}
        <defs>
          <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="25%" stopColor="#f97316" />
            <stop offset="50%" stopColor="#eab308" />
            <stop offset="75%" stopColor="#84cc16" />
            <stop offset="100%" stopColor="#22c55e" />
          </linearGradient>
        </defs>

        {/* Gauge arc */}
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="url(#gaugeGradient)"
          strokeWidth="12"
          strokeLinecap="round"
        />

        {/* Tick marks */}
        {[0, 25, 50, 75, 100].map((tick) => {
          const angle = (tick / 100) * Math.PI;
          const x1 = 100 - 70 * Math.cos(angle);
          const y1 = 100 - 70 * Math.sin(angle);
          const x2 = 100 - 62 * Math.cos(angle);
          const y2 = 100 - 62 * Math.sin(angle);
          return (
            <line
              key={tick}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#71717a"
              strokeWidth="2"
            />
          );
        })}

        {/* Needle */}
        <g
          transform={`rotate(${needleAngle}, 100, 100)`}
          className="transition-transform duration-1000 ease-out"
        >
          <line
            x1="100"
            y1="100"
            x2="100"
            y2="30"
            stroke="#e4e4e7"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="100" cy="100" r="5" fill="#e4e4e7" />
        </g>

        {/* Labels */}
        <text x="15" y="115" fill="#ef4444" fontSize="8" fontWeight="600">
          BUY
        </text>
        <text x="165" y="115" fill="#22c55e" fontSize="8" fontWeight="600">
          VIBE
        </text>
      </svg>

      <div className="text-center">
        <p className={`text-2xl font-bold ${verdictColor}`}>{verdict}</p>
        <p className="text-zinc-400 text-sm mt-1">Score: {score}/100</p>
      </div>
    </div>
  );
};
```

**Step 2: Commit**

```bash
git add src/components/ResultsGauge.tsx
git commit -m "add results gauge component with animated needle"
```

---

### Task 8: CriteriaBreakdown Component

**Files:**
- Create: `src/components/CriteriaBreakdown.tsx`

**Step 1: Create the criteria breakdown component**

Create `src/components/CriteriaBreakdown.tsx`:
```tsx
"use client";

import { useEffect, useState } from "react";
import { type CriteriaScores } from "@/lib/types";
import { CRITERIA_LABELS } from "@/lib/constants";

interface CriteriaBreakdownProps {
  criteria: CriteriaScores;
}

export const CriteriaBreakdown = ({ criteria }: CriteriaBreakdownProps) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setVisible(true), 500);
    return () => clearTimeout(timeout);
  }, []);

  const entries = Object.entries(criteria) as [keyof CriteriaScores, number][];

  return (
    <div className="w-full space-y-3">
      <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider">
        Criteria Breakdown
      </h3>
      {entries.map(([key, value], index) => (
        <div
          key={key}
          className="transition-all duration-500 ease-out"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? "translateX(0)" : "translateX(-20px)",
            transitionDelay: `${index * 100}ms`,
          }}
        >
          <div className="flex justify-between text-sm mb-1">
            <span className="text-zinc-300">{CRITERIA_LABELS[key]}</span>
            <span className="text-zinc-500">{value}/10</span>
          </div>
          <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700 ease-out"
              style={{
                width: visible ? `${(value / 10) * 100}%` : "0%",
                transitionDelay: `${index * 100 + 200}ms`,
                backgroundColor:
                  value <= 3
                    ? "#22c55e"
                    : value <= 5
                      ? "#eab308"
                      : value <= 7
                        ? "#f97316"
                        : "#ef4444",
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};
```

**Step 2: Commit**

```bash
git add src/components/CriteriaBreakdown.tsx
git commit -m "add criteria breakdown component with staggered animations"
```

---

### Task 9: Explanation Component

**Files:**
- Create: `src/components/Explanation.tsx`

**Step 1: Create the explanation component**

Create `src/components/Explanation.tsx`:
```tsx
"use client";

import { useEffect, useState } from "react";

interface ExplanationProps {
  text: string;
}

export const Explanation = ({ text }: ExplanationProps) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setVisible(true), 1200);
    return () => clearTimeout(timeout);
  }, []);

  const paragraphs = text.split("\n\n").filter(Boolean);

  return (
    <div
      className="transition-all duration-700 ease-out"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(10px)",
      }}
    >
      <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-3">
        The Verdict
      </h3>
      <div className="space-y-4 text-zinc-300 leading-relaxed">
        {paragraphs.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </div>
    </div>
  );
};
```

**Step 2: Commit**

```bash
git add src/components/Explanation.tsx
git commit -m "add explanation component with fade-in animation"
```

---

### Task 10: Page Assembly

**Files:**
- Modify: `src/app/page.tsx`
- Modify: `src/app/layout.tsx`
- Create: `src/components/HeroSection.tsx`

**Step 1: Create HeroSection component**

Create `src/components/HeroSection.tsx`:
```tsx
export const HeroSection = () => {
  return (
    <div className="text-center space-y-4">
      <h1 className="text-4xl sm:text-5xl font-bold text-zinc-100">
        To Vibe or Not to Vibe?
      </h1>
      <p className="text-lg text-zinc-400 max-w-lg mx-auto">
        Describe your app idea and we&apos;ll tell you whether to vibecode it yourself
        or buy an existing solution.
      </p>
    </div>
  );
};
```

**Step 2: Assemble the page**

Replace contents of `src/app/page.tsx`:
```tsx
"use client";

import { useState, useRef } from "react";
import { type EvaluationResult } from "@/lib/types";
import { HeroSection } from "@/components/HeroSection";
import { InputForm } from "@/components/InputForm";
import { ResultsGauge } from "@/components/ResultsGauge";
import { CriteriaBreakdown } from "@/components/CriteriaBreakdown";
import { Explanation } from "@/components/Explanation";

export default function Home() {
  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const handleResult = (newResult: EvaluationResult) => {
    setResult(newResult);
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const handleReset = () => {
    setResult(null);
    setError(null);
  };

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="max-w-2xl mx-auto px-4 py-16 space-y-12">
        <HeroSection />
        <InputForm
          onResult={handleResult}
          onLoading={setLoading}
          onError={setError}
        />

        {error && (
          <div className="rounded-lg bg-red-950/50 border border-red-800 px-4 py-3 text-red-300 text-sm">
            {error}
          </div>
        )}

        {loading && (
          <div className="text-center py-12">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-zinc-600 border-t-indigo-500" />
            <p className="text-zinc-400 mt-4">Consulting the vibe oracle...</p>
          </div>
        )}

        {result && !loading && (
          <div ref={resultsRef} className="space-y-10 pt-4">
            <ResultsGauge score={result.score} verdict={result.verdict} />
            <CriteriaBreakdown criteria={result.criteria} />
            <Explanation text={result.explanation} />

            {result.alternatives.length > 0 && (
              <div className="text-sm text-zinc-500">
                <span className="font-medium text-zinc-400">
                  Alternatives found:{" "}
                </span>
                {result.alternatives.join(", ")}
              </div>
            )}

            <div className="text-center pt-4">
              <button
                onClick={handleReset}
                className="text-indigo-400 hover:text-indigo-300 font-medium transition-colors"
              >
                Try another idea
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
```

**Step 3: Update layout for dark theme**

Replace contents of `src/app/layout.tsx`:
```tsx
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "To Vibe or Not to Vibe?",
  description: "Should you vibecode it or buy an existing solution?",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-zinc-950 antialiased`}>
        {children}
      </body>
    </html>
  );
}
```

**Step 4: Verify app renders in the browser**

Run: `cd C:/Users/Matt/to-vibe-or-not-to-vibe && npm run dev`

Open localhost:3000. Expected: dark page with hero, form, dropdowns, and button.

**Step 5: Run all tests**

Run: `cd C:/Users/Matt/to-vibe-or-not-to-vibe && npm test`

Expected: All tests PASS.

**Step 6: Commit**

```bash
git add src/components/HeroSection.tsx src/app/page.tsx src/app/layout.tsx
git commit -m "assemble page with all components"
```

---

### Task 11: End-to-End Manual Test

**Step 1: Set real API key in .env.local**

Ensure `C:/Users/Matt/to-vibe-or-not-to-vibe/.env.local` has a valid `ANTHROPIC_API_KEY`.

**Step 2: Start dev server and test**

Run: `cd C:/Users/Matt/to-vibe-or-not-to-vibe && npm run dev`

Open localhost:3000 and test with:
1. "I want to build a Slack bot that summarizes threads with AI" (Advanced, No rush) — expect ~70+ Definitely Vibe
2. "I want to sell candles online with payments and shipping" (Non-technical, Within a month) — expect ~35 Probably Buy

Verify:
- Gauge renders and animates
- Criteria bars animate in sequence
- Explanation mentions alternatives by name when relevant
- "Try another idea" resets cleanly
- Loading spinner shows during processing

**Step 3: Fix any issues found**

Address UI or functional issues discovered during testing.

**Step 4: Final commit**

```bash
git add -A
git commit -m "complete to-vibe-or-not-to-vibe v1"
```
