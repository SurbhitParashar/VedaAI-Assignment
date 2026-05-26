import { Queue } from "bullmq";
import { redis } from "./redis.js";

export const generationQueue = new Queue("assessment-generation", {
  connection: redis
});

export async function enqueueGeneration(assignmentId: string, regenerate = false) {
  return generationQueue.add("generate-paper", { assignmentId, regenerate }, {
    attempts: 2,
    backoff: { type: "exponential", delay: 1500 },
    removeOnComplete: 100,
    removeOnFail: 100
  });
}
