import { apiClient } from "./api-client";
import type { TaskRecord, CreateTaskPayload } from "@/types";

export async function getTasks(projectId?: string): Promise<TaskRecord[]> {
  const url = projectId ? `/tasks?projectId=${encodeURIComponent(projectId)}` : "/tasks";
  return apiClient<TaskRecord[]>(url);
}

export async function getTask(taskId: string): Promise<TaskRecord> {
  return apiClient<TaskRecord>(`/tasks/${encodeURIComponent(taskId)}`);
}

export type UpdateTaskPayload = Partial<{
  title: string;
  description: string | null;
  assignee: string | null;
  assigneeId: string | null;
  dueDate: string | null;
  status: string;
  priority: string;
  tags: string[];
  projectId: string | null;
}>;

export async function updateTask(taskId: string, payload: UpdateTaskPayload): Promise<TaskRecord> {
  return apiClient<TaskRecord>(`/tasks/${encodeURIComponent(taskId)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function createTask(payload: CreateTaskPayload) {
  return apiClient<{ id: string }>("/tasks", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
