"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { getProjects } from "@/services/project-api";
import { getTask, updateTask } from "@/services/task-api";
import { getUsers } from "@/services/user-api";
import type { Project, TaskRecord, UserProfile } from "@/types";

const STATUS_LABELS: Record<string, string> = {
  todo: "To Do",
  "in-progress": "In Progress",
  review: "In Review",
  done: "Done",
};

const STATUS_STYLE: Record<string, string> = {
  todo: "border-slate-300 bg-slate-100 text-slate-700",
  "in-progress": "border-sky-200 bg-sky-50 text-sky-700",
  review: "border-amber-200 bg-amber-50 text-amber-700",
  done: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

const PRIORITY_STYLE: Record<string, string> = {
  low: "border-emerald-200 bg-emerald-50 text-emerald-700",
  medium: "border-amber-200 bg-amber-50 text-amber-700",
  high: "border-rose-200 bg-rose-50 text-rose-700",
};

function formatDate(dateValue?: string | null) {
  if (!dateValue) {
    return "Not set";
  }

  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) {
    return dateValue;
  }

  return parsed.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function TaskDetailsPage() {
  const params = useParams<{ taskId: string }>();
  const [task, setTask] = useState<TaskRecord | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const taskId = params.taskId;

  const getUserId = (user: UserProfile) => user.id || user.uid || "";
  const getDisplayName = (user: UserProfile) => {
    const fullName = user.fullName?.trim();
    return fullName || user.email;
  };

  useEffect(() => {
    let isMounted = true;

    async function loadTaskDetails() {
      try {
        setLoading(true);
        setError(null);

        const [foundTask, allProjects, allUsers] = await Promise.all([getTask(taskId), getProjects(), getUsers()]);
        if (!isMounted) {
          return;
        }

        setTask(foundTask);
        setProjects(Array.isArray(allProjects) ? allProjects : []);
        setUsers(
          Array.isArray(allUsers)
            ? allUsers.filter((user) => Boolean(getUserId(user)))
            : [],
        );
      } catch {
        if (isMounted) {
          setError("Unable to load task details right now.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    if (taskId) {
      loadTaskDetails();
    } else {
      setLoading(false);
      setTask(null);
      setError("Invalid task id.");
    }

    return () => {
      isMounted = false;
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, [taskId]);

  const scheduleSave = (payload: Parameters<typeof updateTask>[1]) => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = setTimeout(async () => {
      try {
        setSaveState("saving");
        const updated = await updateTask(taskId, payload);
        setTask(updated);
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    }, 400);
  };

  const updateLocalTask = (patch: Partial<TaskRecord>) => {
    setTask((current) => (current ? { ...current, ...patch } : current));
  };

  const relatedProject = useMemo(() => {
    if (!task?.projectId) {
      return null;
    }

    return projects.find((project) => project.id === task.projectId) ?? null;
  }, [projects, task?.projectId]);

  if (loading) {
    return (
      <section className="space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">Loading task details...</p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="space-y-4">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 shadow-sm">
          <h1 className="text-xl font-semibold text-rose-700">Task Details</h1>
          <p className="mt-2 text-sm text-rose-700">{error}</p>
          <Link href="/tasks" className="mt-4 inline-flex text-sm font-medium text-indigo-700 hover:text-indigo-900">
            Back to tasks
          </Link>
        </div>
      </section>
    );
  }

  if (!task) {
    return (
      <section className="space-y-4">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
          <h1 className="text-xl font-semibold text-amber-800">Task Not Found</h1>
          <p className="mt-2 text-sm text-amber-700">
            No task exists with id <span className="font-medium">{taskId}</span>.
          </p>
          <Link href="/tasks" className="mt-4 inline-flex text-sm font-medium text-indigo-700 hover:text-indigo-900">
            Back to tasks
          </Link>
        </div>
      </section>
    );
  }

  const statusClass = STATUS_STYLE[task.status] ?? "border-slate-300 bg-slate-100 text-slate-700";
  const priorityClass = PRIORITY_STYLE[task.priority] ?? "border-slate-300 bg-slate-100 text-slate-700";
  const statusLabel = STATUS_LABELS[task.status] ?? task.status;
  const tagsInput = Array.isArray(task.tags) ? task.tags.join(", ") : "";

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Task Details</p>
            <input
              value={task.title}
              onChange={(event) => {
                const nextTitle = event.target.value;
                updateLocalTask({ title: nextTitle });
                scheduleSave({ title: nextTitle });
              }}
              className="mt-1 w-full max-w-2xl rounded-lg border border-slate-300 bg-white px-3 py-2 text-2xl font-bold text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              placeholder="Task title"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={task.status}
              onChange={(event) => {
                const nextStatus = event.target.value;
                updateLocalTask({ status: nextStatus });
                scheduleSave({ status: nextStatus });
              }}
              className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase ${statusClass}`}
            >
              <option value="todo">To Do</option>
              <option value="in-progress">In Progress</option>
              <option value="review">In Review</option>
              <option value="done">Done</option>
            </select>
            <select
              value={task.priority}
              onChange={(event) => {
                const nextPriority = event.target.value;
                updateLocalTask({ priority: nextPriority });
                scheduleSave({ priority: nextPriority });
              }}
              className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase ${priorityClass}`}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>

        <textarea
          value={task.description ?? ""}
          onChange={(event) => {
            const nextDescription = event.target.value;
            updateLocalTask({ description: nextDescription });
            scheduleSave({ description: nextDescription || null });
          }}
          className="mt-4 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-600 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          rows={4}
          placeholder="Add task description"
        />

        <dl className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Assignee</dt>
            <dd className="mt-1 space-y-2">
              <select
                value={task.assigneeId ?? ""}
                onChange={(event) => {
                  const nextAssigneeId = event.target.value;
                  const selectedUser = users.find((user) => getUserId(user) === nextAssigneeId);
                  if (!selectedUser) {
                    return;
                  }

                  updateLocalTask({ assigneeId: nextAssigneeId, assignee: getDisplayName(selectedUser) });
                  scheduleSave({ assigneeId: nextAssigneeId });
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              >
                {!task.assigneeId && (
                  <option value="" disabled>
                    Select assignee
                  </option>
                )}
                {task.assigneeId && !users.some((user) => getUserId(user) === task.assigneeId) && (
                  <option value={task.assigneeId}>{task.assignee || "Unknown user"}</option>
                )}
                {users.map((user) => (
                  <option key={getUserId(user)} value={getUserId(user)}>
                    {getDisplayName(user)}
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-500">Only existing users can be assigned.</p>
            </dd>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Due Date</dt>
            <dd className="mt-1 space-y-1">
              <input
                type="date"
                value={task.dueDate ?? ""}
                onChange={(event) => {
                  const nextDueDate = event.target.value;
                  updateLocalTask({ dueDate: nextDueDate });
                  scheduleSave({ dueDate: nextDueDate || null });
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
              <p className="text-xs text-slate-500">{formatDate(task.dueDate)}</p>
            </dd>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Task ID</dt>
            <dd className="mt-1 break-all text-sm font-medium text-slate-800">{task.id}</dd>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Project</dt>
            <dd className="mt-1 text-sm font-medium text-slate-800">
              {relatedProject?.name || (task.projectId ? "Linked project" : "No project linked")}
            </dd>
            {task.projectId && (
              <Link
                href={`/projects/${task.projectId}`}
                className="mt-2 inline-flex text-xs font-medium text-indigo-700 hover:text-indigo-900"
              >
                Open project board
              </Link>
            )}
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap gap-2">
          <input
            value={tagsInput}
            onChange={(event) => {
              const nextTags = event.target.value
                .split(",")
                .map((tag) => tag.trim().toLowerCase())
                .filter(Boolean);
              updateLocalTask({ tags: nextTags });
              scheduleSave({ tags: nextTags });
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            placeholder="Tags (comma separated)"
          />
        </div>

        <div className="mt-3 text-xs">
          {saveState === "saving" && <p className="text-slate-500">Saving changes...</p>}
          {saveState === "saved" && <p className="text-emerald-700">Changes saved.</p>}
          {saveState === "error" && <p className="text-rose-600">Could not save changes. Try editing again.</p>}
          {saveState === "idle" && <p className="text-slate-400">Edit any field to update the task.</p>}
        </div>

        <div className="mt-6">
          <Link href="/tasks" className="inline-flex rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700">
            Back to tasks
          </Link>
        </div>
      </div>
    </section>
  );
}
