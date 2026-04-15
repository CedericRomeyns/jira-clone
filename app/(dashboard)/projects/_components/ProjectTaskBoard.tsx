"use client";

import { useEffect, useMemo, useState } from "react";
import { createTask, getTasks } from "@/services/task-api";
import { getUsers } from "@/services/user-api";
import type { UserProfile } from "@/types";
import TaskCard from "./TaskCard";
import TaskForm from "./TaskForm";
import {
  BOARD_COLUMNS,
  EMPTY_FORM,
  createTaskId,
  getDisplayName,
  getUserId,
  type Task,
  type TaskFormState,
  type TaskPriority,
  type TaskStatus,
} from "./task-board-model";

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
        <TaskForm
          editingTaskId={editingTaskId}
          form={form}
          users={users}
          onChange={setForm}
          onCancel={resetForm}
          onSave={handleSaveTask}
        />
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
                    >
                      <TaskCard task={task} onEdit={startEdit} onDelete={handleDeleteTask} />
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
