import type { UserProfile } from "@/types";
import {
  BOARD_COLUMNS,
  getDisplayName,
  getUserId,
  type TaskFormState,
  type TaskPriority,
  type TaskStatus,
} from "./task-board-model";

type TaskFormProps = {
  editingTaskId: string | null;
  form: TaskFormState;
  users: UserProfile[];
  onChange: (next: TaskFormState) => void;
  onCancel: () => void;
  onSave: () => void;
};

export default function TaskForm({ editingTaskId, form, users, onChange, onCancel, onSave }: TaskFormProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-lg font-semibold text-slate-800">{editingTaskId ? "Edit Task" : "Create Task"}</h3>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md px-2 py-1 text-sm text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
        >
          Cancel
        </button>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <input
          value={form.title}
          onChange={(event) => onChange({ ...form, title: event.target.value })}
          placeholder="Task title"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300/40"
        />
        <select
          value={form.assigneeId}
          onChange={(event) => onChange({ ...form, assigneeId: event.target.value })}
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
          onChange={(event) => onChange({ ...form, description: event.target.value })}
          placeholder="Description"
          rows={3}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300/40 md:col-span-2"
        />

        <input
          type="date"
          value={form.dueDate}
          onChange={(event) => onChange({ ...form, dueDate: event.target.value })}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300/40"
        />

        <input
          value={form.tags}
          onChange={(event) => onChange({ ...form, tags: event.target.value })}
          placeholder="Tags (comma separated)"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300/40"
        />

        <select
          value={form.status}
          onChange={(event) => onChange({ ...form, status: event.target.value as TaskStatus })}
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
          onChange={(event) => onChange({ ...form, priority: event.target.value as TaskPriority })}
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
          onClick={onSave}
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
  );
}
