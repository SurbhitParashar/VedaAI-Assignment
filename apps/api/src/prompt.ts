import crypto from "node:crypto";
import type { AssignmentInput } from "@vedaai/shared";
import { totalMarks, totalQuestions } from "@vedaai/shared";

export function buildPrompt(input: AssignmentInput) {
  return [
    "You are an expert Indian school assessment designer.",
    "Return only valid JSON matching this exact shape:",
    "{ sections: [{ title, instruction, questions: [{ text, type, difficulty, marks, answer, rubric }] }] }.",
    "Do not include markdown fences or commentary.",
    "Answer key quality rules:",
    "- For 1 mark questions, answer in 1 clear sentence.",
    "- For 2 mark questions, answer in 2-3 sentences with the key reason.",
    "- For 3-4 mark questions, answer in 4-6 sentences or clear scoring points.",
    "- For 5+ mark questions, answer in a detailed 120-180 word model answer with definition, explanation, example/application, and conclusion.",
    "- For numerical questions, include formula, substitution, final answer, and unit.",
    "- Rubric must contain mark-worthy points, not generic labels.",
    `School: ${input.schoolName}`,
    `Board: ${input.board}`,
    `Subject: ${input.subject}`,
    `Class: ${input.className}`,
    `Assignment title: ${input.title}`,
    `Total questions: ${totalQuestions(input.questionConfigs)}`,
    `Maximum marks: ${totalMarks(input.questionConfigs)}`,
    `Question mix: ${input.questionConfigs.map((q) => `${q.count} ${q.type} worth ${q.marks} marks each`).join("; ")}`,
    `Additional instructions: ${input.additionalInstructions || "None"}`,
    `Reference material: ${input.sourceText || "Use age-appropriate curriculum knowledge."}`,
    "Difficulty must be one of easy, medium, hard. Group questions into Section A, Section B, etc.",
    "Generate complete student-ready question text and teacher-ready answer keys."
  ].join("\n");
}

export function promptHash(input: AssignmentInput) {
  return crypto.createHash("sha256").update(JSON.stringify({
    cacheVersion: "gemini-model-v2",
    title: input.title,
    subject: input.subject,
    className: input.className,
    board: input.board,
    questionConfigs: input.questionConfigs,
    additionalInstructions: input.additionalInstructions,
    sourceText: input.sourceText
  })).digest("hex");
}
