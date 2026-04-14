"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { getProjects } from "@/services/project-api";
import type { Project } from "@/types";

export default function TasksPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    getProjects()
      .then((res: Project[]) => {
        if (Array.isArray(res)) {
          setProjects(res);
        }
      })
      .catch(() => {
        setProjects([]);
      });
  }, []);

  const filteredProjects = useMemo(() => {
    if (!query.trim()) {
      return projects;
    }

    const q = query.trim().toLowerCase();
    return projects.filter(
      (project) =>
        (project.name ?? "").toLowerCase().includes(q) ||
        (project.description ?? "").toLowerCase().includes(q),
    );
  }, [projects, query]);

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-3xl font-bold text-slate-800">Tasks</h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          Task boards are project-scoped. Open a project to view and manage its board.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Find a project"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300/40"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filteredProjects.map((project) => (
          <Link
            key={project.id}
            href={`/projects/${project.id}`}
            className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
          >
            <h2 className="text-lg font-semibold text-slate-800 group-hover:text-indigo-700">
              {project.name ?? "Untitled project"}
            </h2>
            <p className="mt-2 text-sm text-slate-600 line-clamp-2">
              {project.description || "No description yet."}
            </p>
            <p className="mt-3 text-sm font-medium text-indigo-600">Open project board</p>
          </Link>
        ))}
      </div>

      {filteredProjects.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
          No matching projects found.
        </div>
      )}
    </section>
  );
}
