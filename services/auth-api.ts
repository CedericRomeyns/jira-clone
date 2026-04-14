import { apiClient } from "./api-client";

export interface RegisterPayload {
  email: string;
  password: string;
  companyName?: string;
}

export async function registerUser(payload: RegisterPayload) {
  return apiClient("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
