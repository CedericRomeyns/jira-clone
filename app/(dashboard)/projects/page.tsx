"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { getProjects, createProject } from "@/services/project-api";

type Project = { id: string; name: string; description?: string; githubRepo?: string };

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [githubRepo, setGithubRepo] = useState("");
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");

  async function load() {
    try {
      const data = await getProjects();
      setProjects((data as Project[]) ?? []);
    } catch {
      // ignore for now
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!name) return;
    setLoading(true);
    try {
      await createProject({ name, description, githubRepo: githubRepo || undefined });
      setName("");
      setDescription("");
      setGithubRepo("");
      await load();
    } finally {
      setLoading(false);
    }
  }

  const filteredProjects = useMemo(() => {
    if (!query.trim()) return projects;
    const q = query.trim().toLowerCase();

    return projects.filter(
      (project) =>
        (project.name ?? "").toLowerCase().includes(q) ||
        (project.description ?? "").toLowerCase().includes(q),
    );
  }, [projects, query]);

  const linkedRepos = projects.filter((project) => Boolean(project.githubRepo)).length;

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-3xl font-bold text-slate-800">Projects</h1>
        <p className="mt-2 text-slate-600">Create projects, link repos, and open a project board.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Total Projects</p>
          <p className="text-2xl font-bold text-slate-800">{projects.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Linked Repos</p>
          <p className="text-2xl font-bold text-slate-800">{linkedRepos}</p>
        </div>
      </div>

      <form onSubmit={handleCreate} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-slate-800">Create Project</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="Project name"
            required
          />
          <input
            value={githubRepo}
            onChange={(e) => setGithubRepo(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="GitHub repo URL"
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm md:col-span-2"
            rows={3}
            placeholder="Short description"
          />
        </div>
        <div className="mt-4 flex justify-end">
          <button type="submit" disabled={loading} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">
            {loading ? "Creating..." : "Create project"}
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          placeholder="Search projects"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filteredProjects.map((project) => (
          <article key={project.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Link href={`/projects/${project.id}`} className="text-lg font-semibold text-slate-800 hover:text-indigo-700">
                  {project.name || "Untitled project"}
                </Link>
                <p className="mt-2 text-sm text-slate-600">{project.description || "No description yet."}</p>
              </div>
              <Link
                href={`/projects/${project.id}`}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
              >
                Open board
              </Link>
            </div>
            {project.githubRepo && (
              <a href={project.githubRepo} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm text-sky-700 hover:underline">
                View repository
              </a>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
