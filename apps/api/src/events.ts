import type { Server as HttpServer } from "node:http";
import { WebSocketServer } from "ws";
import type { JobStatus } from "@vedaai/shared";

type JobEvent = {
  assignmentId: string;
  status: JobStatus;
  progress: number;
  message: string;
};

let wss: WebSocketServer | undefined;

export function createSocketServer(server: HttpServer) {
  wss = new WebSocketServer({ server, path: "/ws" });
  wss.on("connection", (socket) => {
    socket.send(JSON.stringify({ type: "connected", message: "VedaAI realtime channel ready" }));
  });
}

export function publishJobEvent(event: JobEvent) {
  const payload = JSON.stringify({ type: "job", ...event });
  wss?.clients.forEach((client) => {
    if (client.readyState === client.OPEN) {
      client.send(payload);
    }
  });
}
