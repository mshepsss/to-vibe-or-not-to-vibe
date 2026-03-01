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
