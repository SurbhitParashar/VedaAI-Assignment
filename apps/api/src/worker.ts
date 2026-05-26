import { Worker } from "bullmq";
import { assignmentInputSchema, type JobStatus } from "@vedaai/shared";
import { connectMongo } from "./db.js";
import { AssignmentModel } from "./models.js";
import { redis, cacheKeyForPrompt } from "./redis.js";
import { generatePaper } from "./generator.js";
import { promptHash } from "./prompt.js";
import { env } from "./config.js";

async function setStatus(assignmentId: string, status: JobStatus, progress: number, message: string) {
  await AssignmentModel.findByIdAndUpdate(assignmentId, { status, progress, errorMessage: undefined });
  await redis.publish("job-events", JSON.stringify({ assignmentId, status, progress, message }));
}

await connectMongo();

new Worker("assessment-generation", async (job) => {
  const { assignmentId, regenerate } = job.data as { assignmentId: string; regenerate?: boolean };
  const assignment = await AssignmentModel.findById(assignmentId).lean();
  if (!assignment) {
    throw new Error(`Assignment ${assignmentId} not found`);
  }

  const input = assignmentInputSchema.parse({
    title: assignment.title,
    subject: assignment.subject,
    className: assignment.className,
    dueDate: new Date(assignment.dueDate as Date).toISOString(),
    timeAllowedMinutes: assignment.timeAllowedMinutes,
    board: assignment.board,
    schoolName: assignment.schoolName,
    questionConfigs: assignment.questionConfigs,
    additionalInstructions: assignment.additionalInstructions ?? "",
    sourceText: assignment.sourceText ?? "",
    sourceFileName: assignment.sourceFileName
  });

  await setStatus(assignmentId, "generating", 30, "Preparing structured prompt");
  const hash = promptHash(input);
  const key = cacheKeyForPrompt(hash);

  if (!regenerate) {
    const cached = await redis.get(key);
    if (cached) {
      await setStatus(assignmentId, "parsing", 75, "Reusing cached assessment");
      await AssignmentModel.findByIdAndUpdate(assignmentId, {
        paper: JSON.parse(cached),
        status: "completed",
        progress: 100,
        cacheHit: true,
        generationProvider: "redis-cache"
      });
      await redis.publish("job-events", JSON.stringify({
        assignmentId,
        status: "completed",
        progress: 100,
        message: "Assessment ready from cache"
      }));
      return;
    }
  }

  await setStatus(assignmentId, "generating", 55, "Generating questions with AI");
  const { paper, provider, error } = await generatePaper(input, assignmentId);
  await setStatus(assignmentId, "parsing", 85, "Validating structured output");
  if (provider.startsWith("gemini")) {
    await redis.set(key, JSON.stringify(paper), "EX", 60 * 60 * 24);
  }
  await AssignmentModel.findByIdAndUpdate(assignmentId, {
    paper,
    status: "completed",
    progress: 100,
    cacheHit: false,
    generationProvider: provider,
    errorMessage: error instanceof Error ? error.message.slice(0, 1000) : undefined
  });
  await redis.publish("job-events", JSON.stringify({
    assignmentId,
    status: "completed",
    progress: 100,
    message: `Assessment ready via ${provider}`
  }));
}, { connection: redis });

console.log(`VedaAI worker running with Redis ${env.REDIS_URL}`);
