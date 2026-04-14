import { apiClient } from "./api-client";
import type { Project } from "@/types";

export async function getProjects(): Promise<Project[]> {
  return apiClient<Project[]>("/projects");
}

export async function createProject(payload: { name: string; description?: string; githubRepo?: string }) {
  return apiClient<{ id: string }>("/projects", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
