import type { AssignmentInput } from "@vedaai/shared";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
export const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:4000/ws";

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers
    }
  });
  if (!response.ok) {
    throw new Error(await response.text());
  }
  return response.json() as Promise<T>;
}

export function createAssignment(input: AssignmentInput) {
  return api<AssignmentDto>("/assignments", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export function regenerateAssignment(id: string) {
  return api<AssignmentDto>(`/assignments/${id}/regenerate`, { method: "POST" });
}

export type AssignmentDto = AssignmentInput & {
  _id: string;
  status: string;
  progress: number;
  cacheHit?: boolean;
  generationProvider?: string;
  errorMessage?: string;
  paper?: import("@vedaai/shared").GeneratedPaper;
  createdAt: string;
  updatedAt: string;
};
