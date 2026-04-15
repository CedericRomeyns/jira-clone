import Link from "next/link";
import { PRIORITY_STYLE, formatDueDate, type Task } from "./task-board-model";

type TaskCardProps = {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
};

export default function TaskCard({ task, onEdit, onDelete }: TaskCardProps) {
  return (
    <div className="block rounded-lg border border-slate-200 bg-slate-50 p-3 transition hover:border-indigo-300 hover:bg-indigo-50/40">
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
            onClick={() => onEdit(task)}
            className="rounded-md bg-white px-2 py-1 text-xs text-slate-600 transition hover:bg-slate-100"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => onDelete(task.id)}
            className="rounded-md bg-white px-2 py-1 text-xs text-rose-600 transition hover:bg-rose-50"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
