import { apiClient } from "./api-client";
import type { TaskRecord, CreateTaskPayload } from "@/types";

export async function getTasks(projectId?: string): Promise<TaskRecord[]> {
  const url = projectId ? `/tasks?projectId=${encodeURIComponent(projectId)}` : "/tasks";
  return apiClient<TaskRecord[]>(url);
}

export async function createTask(payload: CreateTaskPayload) {
  return apiClient<{ id: string }>("/tasks", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
