import type { UserProfile } from "@/types";

export type TaskStatus = "todo" | "in-progress" | "review" | "done";
export type TaskPriority = "low" | "medium" | "high";

export type Task = {
  id: string;
  title: string;
  description: string;
  assignee: string;
  assigneeId?: string | null;
  dueDate: string;
  status: TaskStatus;
  priority: TaskPriority;
  tags: string[];
  projectId?: string | null;
};

export type TaskFormState = {
  title: string;
  description: string;
  assigneeId: string;
  dueDate: string;
  status: TaskStatus;
  priority: TaskPriority;
  tags: string;
};

export const BOARD_COLUMNS: Array<{ key: TaskStatus; label: string }> = [
  { key: "todo", label: "To Do" },
  { key: "in-progress", label: "In Progress" },
  { key: "review", label: "In Review" },
  { key: "done", label: "Done" },
];

export const PRIORITY_STYLE: Record<TaskPriority, string> = {
  low: "bg-emerald-50 text-emerald-700 border-emerald-200",
  medium: "bg-amber-50 text-amber-700 border-amber-200",
  high: "bg-rose-50 text-rose-700 border-rose-200",
};

export const EMPTY_FORM: TaskFormState = {
  title: "",
  description: "",
  assigneeId: "",
  dueDate: "",
  status: "todo",
  priority: "medium",
  tags: "",
};

export function getDisplayName(user: UserProfile) {
  const fullName = user.fullName?.trim();
  if (fullName) return fullName;
  return user.email;
}

export function getUserId(user: UserProfile) {
  return user.id || user.uid || "";
}

export function formatDueDate(dateValue: string) {
  if (!dateValue) return "No due date";

  const parts = dateValue.split("-").map((p) => Number(p));
  if (parts.length < 3 || parts.some((n) => Number.isNaN(n))) return "No due date";
  const [, month, day] = parts;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  return `${months[Math.max(0, Math.min(11, month - 1))]} ${day}`;
}

export function createTaskId(title: string) {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-");

  return `${base || "task"}-${Date.now()}`;
}
