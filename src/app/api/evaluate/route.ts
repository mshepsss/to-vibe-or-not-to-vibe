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

    if (
      typeof body.skillLevel !== "number" ||
      body.skillLevel < 1 ||
      body.skillLevel > 10 ||
      typeof body.urgency !== "number" ||
      body.urgency < 1 ||
      body.urgency > 10
    ) {
      return NextResponse.json(
        { error: "Valid skillLevel and urgency (1-10) are required" },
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
