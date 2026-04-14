"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { subscribeToAuthState } from "@/features/auth";
import { getProjects } from "@/services/project-api";
import { getTasks } from "@/services/task-api";
import type { Project, TaskRecord } from "@/types";

type StatusKey = "todo" | "in-progress" | "review" | "done";

const STATUS_LABELS: Record<StatusKey, string> = {
  todo: "To Do",
  "in-progress": "In Progress",
  review: "In Review",
  done: "Done",
};

function parseDate(value?: string | null) {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function endOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

function formatDate(value?: string | null) {
  const date = parseDate(value);
  if (!date) return "No due date";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function DashboardPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribeToAuthState((user) => {
      setCurrentUserId(user?.uid ?? null);
      setCurrentUserEmail(user?.email ?? null);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    Promise.all([getProjects(), getTasks()])
      .then(([projectRes, taskRes]) => {
        setProjects(Array.isArray(projectRes) ? projectRes : []);
        setTasks(Array.isArray(taskRes) ? taskRes : []);
      })
      .catch(() => {
        setProjects([]);
        setTasks([]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const statusCounts = useMemo(() => {
    const counts: Record<StatusKey, number> = {
      todo: 0,
      "in-progress": 0,
      review: 0,
      done: 0,
    };

    for (const task of tasks) {
      const status = (task.status || "todo") as StatusKey;
      if (status in counts) {
        counts[status] += 1;
      }
    }

    return counts;
  }, [tasks]);

  const dashboardMetrics = useMemo(() => {
    const today = startOfToday();
    const weekEnd = endOfDay(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7));

    const openTasks = tasks.filter((task) => task.status !== "done");
    const completedTasks = tasks.filter((task) => task.status === "done");

    const dueThisWeek = openTasks.filter((task) => {
      const dueDate = parseDate(task.dueDate);
      return dueDate && dueDate >= today && dueDate <= weekEnd;
    });

    const overdue = openTasks.filter((task) => {
      const dueDate = parseDate(task.dueDate);
      return dueDate && dueDate < today;
    });

    return {
      totalProjects: projects.length,
      openTasks: openTasks.length,
      dueThisWeek: dueThisWeek.length,
      completedTasks: completedTasks.length,
      overdue: overdue.length,
    };
  }, [projects.length, tasks]);

  const dueSoonTasks = useMemo(() => {
    const today = startOfToday();
    const weekEnd = endOfDay(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7));

    return tasks
      .filter((task) => task.status !== "done")
      .filter((task) => {
        const dueDate = parseDate(task.dueDate);
        return dueDate && dueDate >= today && dueDate <= weekEnd;
      })
      .sort((a, b) => {
        const left = parseDate(a.dueDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
        const right = parseDate(b.dueDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
        return left - right;
      })
      .slice(0, 5);
  }, [tasks]);

  const myTasks = useMemo(() => {
    if (!currentUserId && !currentUserEmail) return [];

    return tasks
      .filter((task) => {
        const byId = !!currentUserId && task.assigneeId === currentUserId;
        const byEmail =
          !!currentUserEmail && task.assignee?.trim().toLowerCase() === currentUserEmail.trim().toLowerCase();
        return byId || byEmail;
      })
      .slice(0, 5);
  }, [currentUserEmail, currentUserId, tasks]);

  const latestProjectId = projects[0]?.id;
  const totalStatusTasks = tasks.length || 1;

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-3xl font-bold text-slate-800">Dashboard</h1>
        <p className="mt-2 text-slate-600">Track project progress, due dates, and what needs attention now.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Total Projects</p>
          <p className="text-2xl font-bold text-slate-800">{loading ? "..." : dashboardMetrics.totalProjects}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Open Tasks</p>
          <p className="text-2xl font-bold text-slate-800">{loading ? "..." : dashboardMetrics.openTasks}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Due This Week</p>
          <p className="text-2xl font-bold text-slate-800">{loading ? "..." : dashboardMetrics.dueThisWeek}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Completed</p>
          <p className="text-2xl font-bold text-slate-800">{loading ? "..." : dashboardMetrics.completedTasks}</p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 shadow-sm">
          <p className="text-sm text-rose-700">Overdue</p>
          <p className="text-2xl font-bold text-rose-700">{loading ? "..." : dashboardMetrics.overdue}</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-slate-800">Due Soon</h2>
            <Link href="/tasks" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
              View all tasks
            </Link>
          </div>

          {dueSoonTasks.length === 0 ? (
            <p className="text-sm text-slate-500">No tasks due in the next 7 days.</p>
          ) : (
            <ul className="space-y-3">
              {dueSoonTasks.map((task) => (
                <li key={task.id} className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link href={`/tasks/${task.id}`} className="font-medium text-slate-800 hover:text-indigo-700">
                      {task.title}
                    </Link>
                    <span className="text-xs text-slate-500">Due {formatDate(task.dueDate)}</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{task.assignee || "Unassigned"}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-800">Quick Actions</h2>
          <div className="mt-4 grid gap-2">
            <Link href="/projects" className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:border-indigo-300 hover:text-indigo-700">
              Create or open project
            </Link>
            <Link href="/tasks" className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:border-indigo-300 hover:text-indigo-700">
              Add or manage tasks
            </Link>
            {currentUserId && (
              <Link href={`/profile/${currentUserId}`} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:border-indigo-300 hover:text-indigo-700">
                Open my profile
              </Link>
            )}
            {latestProjectId && (
              <Link href={`/projects/${latestProjectId}`} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:border-indigo-300 hover:text-indigo-700">
                Open latest project board
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-800">Tasks by Status</h2>
          <div className="mt-4 space-y-3">
            {(Object.keys(STATUS_LABELS) as StatusKey[]).map((status) => {
              const count = statusCounts[status];
              const width = `${Math.max(6, Math.round((count / totalStatusTasks) * 100))}%`;

              return (
                <div key={status}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="text-slate-600">{STATUS_LABELS[status]}</span>
                    <span className="font-medium text-slate-800">{count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100">
                    <div className="h-2 rounded-full bg-indigo-500" style={{ width }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-800">My Tasks</h2>
          <div className="mt-4 space-y-3">
            {myTasks.length === 0 ? (
              <p className="text-sm text-slate-500">No assigned tasks yet.</p>
            ) : (
              myTasks.map((task) => (
                <div key={task.id} className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <Link href={`/tasks/${task.id}`} className="font-medium text-slate-800 hover:text-indigo-700">
                      {task.title}
                    </Link>
                    <span className="text-xs text-slate-500 capitalize">{task.status}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">Due {formatDate(task.dueDate)}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
