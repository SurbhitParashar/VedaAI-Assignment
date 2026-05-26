import http from "node:http";
import cors from "cors";
import express from "express";
import { ZodError } from "zod";
import { connectMongo } from "./db.js";
import { env } from "./config.js";
import { routes } from "./routes.js";
import { createSocketServer, publishJobEvent } from "./events.js";
import { redis } from "./redis.js";

const app = express();
app.use(cors({ origin: env.WEB_ORIGIN }));
app.use(express.json({ limit: "2mb" }));
app.use("/api", routes);

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof ZodError) {
    res.status(400).json({ message: "Validation failed", issues: error.flatten() });
    return;
  }
  console.error(error);
  res.status(500).json({ message: "Unexpected server error" });
});

const server = http.createServer(app);
createSocketServer(server);

const subscriber = redis.duplicate();
await subscriber.subscribe("job-events");
subscriber.on("message", (_channel: string, payload: string) => {
  publishJobEvent(JSON.parse(payload));
});

await connectMongo();
server.listen(env.PORT, () => {
  console.log(`VedaAI API listening on http://localhost:${env.PORT}`);
});
