import { describe, expect, it } from "vitest";
import { assignmentInputSchema } from "@vedaai/shared";
import { mockPaper } from "./generator.js";
import { buildPrompt, promptHash } from "./prompt.js";

const input = assignmentInputSchema.parse({
  title: "Quiz on Electricity",
  subject: "Science",
  className: "8th",
  dueDate: new Date("2026-06-20T18:29:00.000Z").toISOString(),
  timeAllowedMinutes: 45,
  board: "CBSE",
  schoolName: "Delhi Public School, Sector-4, Bokaro",
  questionConfigs: [
    { type: "Multiple Choice Questions", count: 2, marks: 1 },
    { type: "Short Questions", count: 1, marks: 2 }
  ],
  additionalInstructions: "Use NCERT-style language.",
  sourceText: ""
});

const longAnswerInput = assignmentInputSchema.parse({
  ...input,
  questionConfigs: [
    { type: "Long Answer Questions", count: 1, marks: 5 }
  ]
});

describe("generation helpers", () => {
  it("builds a structured JSON-only prompt", () => {
    const prompt = buildPrompt(input);
    expect(prompt).toContain("Return only valid JSON");
    expect(prompt).toContain("For 5+ mark questions");
    expect(prompt).toContain("Quiz on Electricity");
    expect(prompt).toContain("Multiple Choice Questions");
  });

  it("hashes equivalent prompts deterministically", () => {
    expect(promptHash(input)).toBe(promptHash(input));
  });

  it("creates schema-valid mock papers", () => {
    const paper = mockPaper(input, "assignment-1");
    expect(paper.sections).toHaveLength(2);
    expect(paper.maximumMarks).toBe(4);
    expect(paper.sections[0]?.questions[0]?.answer).toBeTruthy();
    expect(paper.sections[0]?.questions[0]?.text).toContain("electric circuit");
    expect(paper.sections[0]?.questions[0]?.text).not.toContain("Science question");
  });

  it("creates detailed answer keys for high-mark questions", () => {
    const paper = mockPaper(longAnswerInput, "assignment-2");
    const answer = paper.sections[0]?.questions[0]?.answer ?? "";
    expect(answer.length).toBeGreaterThan(450);
    expect(answer).toContain("complete answer");
    expect(paper.sections[0]?.questions[0]?.rubric.length).toBeGreaterThanOrEqual(5);
  });
});
