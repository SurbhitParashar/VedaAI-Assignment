"use client";

import { create } from "zustand";
import type { AssignmentDto } from "@/lib/api";
import { api, createAssignment, regenerateAssignment, WS_URL } from "@/lib/api";
import type { AssignmentInput } from "@vedaai/shared";

type JobEvent = {
  assignmentId: string;
  status: string;
  progress: number;
  message: string;
};

type AssignmentState = {
  assignments: AssignmentDto[];
  activeEvent?: JobEvent;
  loading: boolean;
  fetchAssignments: () => Promise<void>;
  submitAssignment: (input: AssignmentInput) => Promise<AssignmentDto>;
  regenerate: (id: string) => Promise<AssignmentDto>;
  connectSocket: () => void;
};

let socket: WebSocket | undefined;

export const useAssignmentStore = create<AssignmentState>((set, get) => ({
  assignments: [],
  loading: false,
  async fetchAssignments() {
    set({ loading: true });
    try {
      const assignments = await api<AssignmentDto[]>("/assignments");
      set({ assignments });
    } finally {
      set({ loading: false });
    }
  },
  async submitAssignment(input) {
    const assignment = await createAssignment(input);
    set({ assignments: [assignment, ...get().assignments], activeEvent: {
      assignmentId: assignment._id,
      status: assignment.status,
      progress: assignment.progress,
      message: "Assignment queued"
    } });
    return assignment;
  },
  async regenerate(id) {
    const assignment = await regenerateAssignment(id);
    set({
      assignments: get().assignments.map((item) => item._id === id ? assignment : item),
      activeEvent: { assignmentId: id, status: assignment.status, progress: assignment.progress, message: "Regeneration queued" }
    });
    return assignment;
  },
  connectSocket() {
    if (socket && socket.readyState <= 1) return;
    socket = new WebSocket(WS_URL);
    socket.onmessage = async (event) => {
      const payload = JSON.parse(event.data);
      if (payload.type !== "job") return;
      const jobEvent = payload as JobEvent & { type: string };
      set({ activeEvent: jobEvent });
      if (jobEvent.status === "completed" || jobEvent.status === "failed") {
        await get().fetchAssignments();
      } else {
        set({
          assignments: get().assignments.map((item) => item._id === jobEvent.assignmentId
            ? { ...item, status: jobEvent.status, progress: jobEvent.progress }
            : item)
        });
      }
    };
  }
}));
