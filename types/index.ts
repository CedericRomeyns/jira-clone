export interface UserProfile {
  id: string;
  email: string;
  fullName?: string | null;
  nameLocked?: boolean;
  uid?: string;
  companyId?: string;
}

export interface Project {
  id: string;
  name?: string;
  description?: string | null;
  githubRepo?: string | null;
}

export interface TaskRecord {
  id: string;
  title: string;
  description?: string | null;
  assignee: string;
  assigneeId?: string | null;
  dueDate?: string | null; // YYYY-MM-DD
  status: string;
  priority: string;
  tags?: string[];
  projectId?: string | null;
}

export type CreateTaskPayload = Omit<TaskRecord, "id">;
