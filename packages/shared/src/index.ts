import { z } from "zod";

export const difficultySchema = z.enum(["easy", "medium", "hard"]);

export const questionTypeSchema = z.enum([
  "Multiple Choice Questions",
  "Short Questions",
  "Diagram/Graph-Based Questions",
  "Numerical Problems",
  "Long Answer Questions",
  "Case Study Questions"
]);

export const questionConfigSchema = z.object({
  type: questionTypeSchema,
  count: z.number().int().min(1).max(50),
  marks: z.number().int().min(1).max(100)
});

export const assignmentInputSchema = z.object({
  title: z.string().trim().min(3).max(120),
  subject: z.string().trim().min(2).max(80),
  className: z.string().trim().min(1).max(40),
  dueDate: z.string().datetime(),
  timeAllowedMinutes: z.number().int().min(5).max(240).default(45),
  board: z.string().trim().min(2).max(80).default("CBSE"),
  schoolName: z.string().trim().min(2).max(120).default("Delhi Public School, Sector-4, Bokaro"),
  questionConfigs: z.array(questionConfigSchema).min(1).max(8),
  additionalInstructions: z.string().trim().max(1200).optional().default(""),
  sourceText: z.string().trim().max(12000).optional().default(""),
  sourceFileName: z.string().trim().max(180).optional()
});

export const generatedQuestionSchema = z.object({
  id: z.string(),
  text: z.string().trim().min(5),
  type: questionTypeSchema,
  difficulty: difficultySchema,
  marks: z.number().int().min(1),
  answer: z.string().trim().min(1),
  rubric: z.array(z.string()).default([])
});

export const generatedSectionSchema = z.object({
  id: z.string(),
  title: z.string().trim().min(3),
  instruction: z.string().trim().min(3),
  questions: z.array(generatedQuestionSchema).min(1)
});

export const generatedPaperSchema = z.object({
  assignmentId: z.string(),
  title: z.string(),
  schoolName: z.string(),
  subject: z.string(),
  className: z.string(),
  timeAllowedMinutes: z.number().int().min(1),
  maximumMarks: z.number().int().min(1),
  sections: z.array(generatedSectionSchema).min(1),
  blueprint: z.array(z.object({
    type: questionTypeSchema,
    count: z.number().int().min(1),
    marksEach: z.number().int().min(1),
    totalMarks: z.number().int().min(1)
  })),
  generatedAt: z.string().datetime()
});

export const jobStatusSchema = z.enum(["queued", "generating", "parsing", "pdf", "completed", "failed"]);

export type AssignmentInput = z.infer<typeof assignmentInputSchema>;
export type QuestionConfig = z.infer<typeof questionConfigSchema>;
export type GeneratedQuestion = z.infer<typeof generatedQuestionSchema>;
export type GeneratedSection = z.infer<typeof generatedSectionSchema>;
export type GeneratedPaper = z.infer<typeof generatedPaperSchema>;
export type JobStatus = z.infer<typeof jobStatusSchema>;

export function totalQuestions(configs: QuestionConfig[]) {
  return configs.reduce((sum, config) => sum + config.count, 0);
}

export function totalMarks(configs: QuestionConfig[]) {
  return configs.reduce((sum, config) => sum + config.count * config.marks, 0);
}
