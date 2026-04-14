"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createTask, getTasks } from "@/services/task-api";
import { getUsers } from "@/services/user-api";
import type { UserProfile } from "@/types";

type TaskStatus = "todo" | "in-progress" | "review" | "done";
type TaskPriority = "low" | "medium" | "high";

type Task = {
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

type TaskFormState = {
  title: string;
  description: string;
  assigneeId: string;
  dueDate: string;
  status: TaskStatus;
  priority: TaskPriority;
  tags: string;
};

const BOARD_COLUMNS: Array<{ key: TaskStatus; label: string }> = [
  { key: "todo", label: "To Do" },
  { key: "in-progress", label: "In Progress" },
  { key: "review", label: "In Review" },
  { key: "done", label: "Done" },
];

const PRIORITY_STYLE: Record<TaskPriority, string> = {
  low: "bg-emerald-50 text-emerald-700 border-emerald-200",
  medium: "bg-amber-50 text-amber-700 border-amber-200",
  high: "bg-rose-50 text-rose-700 border-rose-200",
};

const EMPTY_FORM: TaskFormState = {
  title: "",
  description: "",
  assigneeId: "",
  dueDate: "",
  status: "todo",
  priority: "medium",
  tags: "",
};

function getDisplayName(user: UserProfile) {
  const fullName = user.fullName?.trim();
  if (fullName) return fullName;
  return user.email;
}

function getUserId(user: UserProfile) {
  return user.id || user.uid || "";
}

function formatDueDate(dateValue: string) {
  if (!dateValue) return "No due date";

  const parts = dateValue.split("-").map((p) => Number(p));
  if (parts.length < 3 || parts.some((n) => Number.isNaN(n))) return "No due date";
  const [, month, day] = parts;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  return `${months[Math.max(0, Math.min(11, month - 1))]} ${day}`;
}

function createTaskId(title: string) {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-");

  return `${base || "task"}-${Date.now()}`;
}

export default function ProjectTaskBoard({ projectId }: { projectId: string }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState<"all" | TaskPriority>("all");
  const [assignee, setAssignee] = useState<"all" | string>("all");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [form, setForm] = useState<TaskFormState>(EMPTY_FORM);
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);

  useEffect(() => {
    Promise.all([getTasks(projectId), getUsers()])
      .then(([taskRes, userRes]) => {
        const userList = (Array.isArray(userRes) ? userRes : []).filter((user) => Boolean(getUserId(user)));
        setUsers(userList);

        if (!Array.isArray(taskRes)) {
          setTasks([]);
          return;
        }

        const normalized = taskRes
          .filter((task) => task.projectId === projectId)
          .map((task) => ({
            id: task.id,
            title: task.title,
            description: task.description ?? "",
            assignee: task.assignee || "Unassigned",
            assigneeId: task.assigneeId ?? null,
            dueDate: task.dueDate ?? "",
            status: (task.status as TaskStatus) || "todo",
            priority: (task.priority as TaskPriority) || "medium",
            tags: Array.isArray(task.tags) ? task.tags : [],
            projectId: task.projectId ?? null,
          }));

        setTasks(normalized);
      })
      .catch(() => {
        setTasks([]);
        setUsers([]);
      });
  }, [projectId]);

  const assigneeOptions = useMemo(() => {
    return Array.from(new Set(tasks.map((task) => task.assignee))).sort();
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesQuery =
        task.title.toLowerCase().includes(query.toLowerCase()) ||
        task.description.toLowerCase().includes(query.toLowerCase()) ||
        task.tags.join(" ").toLowerCase().includes(query.toLowerCase());

      const matchesPriority = priority === "all" ? true : task.priority === priority;
      const matchesAssignee = assignee === "all" ? true : task.assignee === assignee;

      return matchesQuery && matchesPriority && matchesAssignee;
    });
  }, [tasks, query, priority, assignee]);

  const startCreate = () => {
    setEditingTaskId(null);
    const defaultAssigneeId = users.length > 0 ? getUserId(users[0]) : "";
    setForm({ ...EMPTY_FORM, assigneeId: defaultAssigneeId });
    setIsFormOpen(true);
  };

  const startEdit = (task: Task) => {
    setEditingTaskId(task.id);
    setForm({
      title: task.title,
      description: task.description,
      assigneeId: task.assigneeId ?? "",
      dueDate: task.dueDate,
      status: task.status,
      priority: task.priority,
      tags: task.tags.join(", "),
    });
    setIsFormOpen(true);
  };

  const resetForm = () => {
    setIsFormOpen(false);
    setEditingTaskId(null);
    setForm(EMPTY_FORM);
  };

  const handleSaveTask = async () => {
    const selectedAssignee = users.find((user) => getUserId(user) === form.assigneeId);

    if (!form.title.trim() || !selectedAssignee) {
      return;
    }

    const normalizedTags = form.tags
      .split(",")
      .map((tag) => tag.trim().toLowerCase())
      .filter(Boolean);

    if (editingTaskId) {
      setTasks((current) =>
        current.map((task) =>
          task.id === editingTaskId
            ? {
                ...task,
                title: form.title.trim(),
                description: form.description.trim(),
                assignee: getDisplayName(selectedAssignee),
                assigneeId: getUserId(selectedAssignee),
                dueDate: form.dueDate,
                status: form.status,
                priority: form.priority,
                tags: normalizedTags,
                projectId,
              }
            : task,
        ),
      );
    } else {
      try {
        const res = await createTask({
          title: form.title.trim(),
          description: form.description.trim(),
          assignee: getDisplayName(selectedAssignee),
          assigneeId: getUserId(selectedAssignee),
          dueDate: form.dueDate || null,
          status: form.status,
          priority: form.priority,
          tags: normalizedTags,
          projectId,
        });

        const id = (res && (res as { id?: string }).id) || createTaskId(form.title);
        setTasks((current) => [
          {
            id,
            title: form.title.trim(),
            description: form.description.trim(),
            assignee: getDisplayName(selectedAssignee),
            assigneeId: getUserId(selectedAssignee),
            dueDate: form.dueDate,
            status: form.status,
            priority: form.priority,
            tags: normalizedTags,
            projectId,
          },
          ...current,
        ]);
      } catch {
        setTasks((current) => [
          {
            id: createTaskId(form.title),
            title: form.title.trim(),
            description: form.description.trim(),
            assignee: getDisplayName(selectedAssignee),
            assigneeId: getUserId(selectedAssignee),
            dueDate: form.dueDate,
            status: form.status,
            priority: form.priority,
            tags: normalizedTags,
            projectId,
          },
          ...current,
        ]);
      }
    }

    resetForm();
  };

  const handleDeleteTask = (taskId: string) => {
    setTasks((current) => current.filter((task) => task.id !== taskId));
  };

  const moveTaskToColumn = (taskId: string, targetStatus: TaskStatus) => {
    setTasks((current) =>
      current.map((task) =>
        task.id === taskId
          ? {
              ...task,
              status: targetStatus,
            }
          : task,
      ),
    );
  };

  const total = filteredTasks.length;
  const done = filteredTasks.filter((task) => task.status === "done").length;
  const progress = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Task Board</h2>
          <p className="text-slate-600">Tasks in this project only.</p>
        </div>
        <button
          type="button"
          onClick={startCreate}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
        >
          + New Task
        </button>
      </div>

      {isFormOpen && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-lg font-semibold text-slate-800">{editingTaskId ? "Edit Task" : "Create Task"}</h3>
            <button
              type="button"
              onClick={resetForm}
              className="rounded-md px-2 py-1 text-sm text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
            >
              Cancel
            </button>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <input
              value={form.title}
              onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              placeholder="Task title"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300/40"
            />
            <select
              value={form.assigneeId}
              onChange={(event) => setForm((current) => ({ ...current, assigneeId: event.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300/40"
            >
              <option value="">Select assignee</option>
              {users.map((user) => (
                <option key={getUserId(user)} value={getUserId(user)}>
                  {getDisplayName(user)}
                </option>
              ))}
            </select>

            <textarea
              value={form.description}
              onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
              placeholder="Description"
              rows={3}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300/40 md:col-span-2"
            />

            <input
              type="date"
              value={form.dueDate}
              onChange={(event) => setForm((current) => ({ ...current, dueDate: event.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300/40"
            />

            <input
              value={form.tags}
              onChange={(event) => setForm((current) => ({ ...current, tags: event.target.value }))}
              placeholder="Tags (comma separated)"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300/40"
            />

            <select
              value={form.status}
              onChange={(event) =>
                setForm((current) => ({ ...current, status: event.target.value as TaskStatus }))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300/40"
            >
              {BOARD_COLUMNS.map((column) => (
                <option key={column.key} value={column.key}>
                  {column.label}
                </option>
              ))}
            </select>

            <select
              value={form.priority}
              onChange={(event) =>
                setForm((current) => ({ ...current, priority: event.target.value as TaskPriority }))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300/40"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={handleSaveTask}
              disabled={users.length === 0}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
            >
              {editingTaskId ? "Save Changes" : "Add Task"}
            </button>
          </div>

          {users.length === 0 && (
            <p className="mt-3 text-xs text-amber-700">No users found. Register team members first to assign tasks.</p>
          )}
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Visible Tasks</p>
          <p className="text-2xl font-bold text-slate-800">{total}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Completed</p>
          <p className="text-2xl font-bold text-slate-800">{done}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Progress</p>
          <p className="text-2xl font-bold text-slate-800">{progress}%</p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-3">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tasks by title, description, or tag"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300/40"
          />

          <select
            value={priority}
            onChange={(event) => setPriority(event.target.value as "all" | TaskPriority)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300/40"
          >
            <option value="all">All priorities</option>
            <option value="low">Low priority</option>
            <option value="medium">Medium priority</option>
            <option value="high">High priority</option>
          </select>

          <select
            value={assignee}
            onChange={(event) => setAssignee(event.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300/40"
          >
            <option value="all">All assignees</option>
            {assigneeOptions.map((person) => (
              <option key={person} value={person}>
                {person}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-4">
        {BOARD_COLUMNS.map((column) => {
          const columnTasks = filteredTasks.filter((task) => task.status === column.key);

          return (
            <article
              key={column.key}
              onDragOver={(event) => {
                event.preventDefault();
                setDragOverColumn(column.key);
              }}
              onDragLeave={() => setDragOverColumn((current) => (current === column.key ? null : current))}
              onDrop={(event) => {
                event.preventDefault();
                const taskId = draggingTaskId ?? event.dataTransfer.getData("text/task-id");
                if (taskId) {
                  moveTaskToColumn(taskId, column.key);
                }
                setDragOverColumn(null);
                setDraggingTaskId(null);
              }}
              className={`rounded-xl border bg-white p-3 shadow-sm transition ${
                dragOverColumn === column.key ? "border-indigo-300 ring-2 ring-indigo-200" : "border-slate-200"
              }`}
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-700">{column.label}</h3>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{columnTasks.length}</span>
              </div>

              <div className="space-y-3">
                {columnTasks.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-200 px-3 py-4 text-center text-xs text-slate-400">
                    Drop tasks here
                  </p>
                ) : (
                  columnTasks.map((task) => (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={(event) => {
                        event.dataTransfer.setData("text/task-id", task.id);
                        setDraggingTaskId(task.id);
                      }}
                      onDragEnd={() => {
                        setDraggingTaskId(null);
                        setDragOverColumn(null);
                      }}
                      className="block rounded-lg border border-slate-200 bg-slate-50 p-3 transition hover:border-indigo-300 hover:bg-indigo-50/40"
                    >
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <h4 className="text-sm font-semibold text-slate-800">{task.title}</h4>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${PRIORITY_STYLE[task.priority]}`}
                        >
                          {task.priority}
                        </span>
                      </div>

                      <p className="mb-3 text-xs text-slate-600">{task.description || "No description"}</p>

                      <div className="mb-2 flex flex-wrap gap-1.5">
                        {task.tags.map((tag) => (
                          <span key={tag} className="rounded-md bg-white px-2 py-0.5 text-[10px] text-slate-500">
                            #{tag}
                          </span>
                        ))}
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        {task.assigneeId ? (
                          <Link href={`/profile/${task.assigneeId}`} className="font-medium text-indigo-600 hover:text-indigo-800">
                            {task.assignee}
                          </Link>
                        ) : (
                          <span>{task.assignee}</span>
                        )}
                        <span>Due {formatDueDate(task.dueDate)}</span>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <Link href={`/tasks/${task.id}`} className="text-xs font-medium text-indigo-600 hover:text-indigo-800">
                          Open
                        </Link>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(task)}
                            className="rounded-md bg-white px-2 py-1 text-xs text-slate-600 transition hover:bg-slate-100"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTask(task.id)}
                            className="rounded-md bg-white px-2 py-1 text-xs text-rose-600 transition hover:bg-rose-50"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
