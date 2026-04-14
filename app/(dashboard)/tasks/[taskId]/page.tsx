"use client";

import { useParams } from "next/navigation";

export default function TaskDetailsPage() {
  const params = useParams<{ taskId: string }>();

  return (
    <section className="space-y-2">
      <h1 className="text-3xl font-bold text-slate-800">Task Details</h1>
      <p className="text-slate-600">Task ID: {params.taskId}</p>
    </section>
  );
}
