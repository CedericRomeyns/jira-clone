import { apiClient } from "./api-client";
import type { UserProfile } from "@/types";

export async function getUsers(): Promise<UserProfile[]> {
  return apiClient<UserProfile[]>("/users");
}

export async function setUserFullName(userId: string, fullName: string): Promise<UserProfile> {
  return apiClient<UserProfile>(`/users/${encodeURIComponent(userId)}`, {
    method: "PATCH",
    body: JSON.stringify({ fullName }),
  });
}

export async function setUserCompanyId(userId: string, companyId: string): Promise<UserProfile> {
  return apiClient<UserProfile>(`/users/${encodeURIComponent(userId)}`, {
    method: "PATCH",
    body: JSON.stringify({ companyId }),
  });
}
