"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { getProjects } from "@/services/project-api";
import type { Project } from "@/types";
import ProjectTaskBoard from "../_components/ProjectTaskBoard";

export default function ProjectDetailsPage() {
  const params = useParams<{ projectId: string }>();
  const [projects, setProjects] = useState<Project[]>([]);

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

  const project = useMemo(() => {
    return projects.find((item) => item.id === params.projectId);
  }, [projects, params.projectId]);

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Project</p>
            <h1 className="mt-1 text-3xl font-bold text-slate-800">{project?.name || "Project Board"}</h1>
            <p className="mt-2 text-slate-600">{project?.description || "Manage this project's tasks and workflow."}</p>
          </div>
          <Link
            href="/projects"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
          >
            Back to projects
          </Link>
        </div>

        {project?.githubRepo && (
          <a
            href={project.githubRepo}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-block text-sm font-medium text-sky-700 hover:underline"
          >
            Open repository
          </a>
        )}
      </div>

      <ProjectTaskBoard projectId={params.projectId} />

      <p className="text-xs text-slate-500">Project ID: {params.projectId}</p>
    </section>
  );
}
