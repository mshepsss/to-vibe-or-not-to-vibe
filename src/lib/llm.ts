import Anthropic from "@anthropic-ai/sdk";
import { type ExtractionResult, type CriteriaScores, type Verdict } from "./types";
import { CRITERIA_LABELS } from "./constants";

let client: Anthropic | null = null;

const getClient = (): Anthropic => {
  if (!client) {
    client = new Anthropic();
  }
  return client;
};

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
  const response = await getClient().messages.create({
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
  const response = await getClient().messages.create({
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
