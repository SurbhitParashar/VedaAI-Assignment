import { describe, expect, it } from "vitest";
import { assignmentInputSchema, totalMarks, totalQuestions, type AssignmentInput } from "./index.js";

const validInput: AssignmentInput = assignmentInputSchema.parse({
  title: "Quiz on Electricity",
  subject: "Science",
  className: "8th",
  dueDate: new Date("2026-06-20T18:29:00.000Z").toISOString(),
  timeAllowedMinutes: 45,
  board: "CBSE",
  schoolName: "Delhi Public School, Sector-4, Bokaro",
  questionConfigs: [
    { type: "Multiple Choice Questions", count: 4, marks: 1 },
    { type: "Short Questions", count: 3, marks: 2 }
  ],
  additionalInstructions: "",
  sourceText: ""
});

describe("shared schemas", () => {
  it("accepts a valid assignment input", () => {
    expect(assignmentInputSchema.parse(validInput).title).toBe("Quiz on Electricity");
  });

  it("rejects negative question counts", () => {
    const result = assignmentInputSchema.safeParse({
      ...validInput,
      questionConfigs: [{ type: "Short Questions", count: -1, marks: 2 }]
    });
    expect(result.success).toBe(false);
  });

  it("calculates totals", () => {
    expect(totalQuestions(validInput.questionConfigs)).toBe(7);
    expect(totalMarks(validInput.questionConfigs)).toBe(10);
  });
});
