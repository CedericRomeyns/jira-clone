"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { getUsers, setUserCompanyId, setUserFullName } from "@/services/user-api";
import type { UserProfile } from "@/types";

function getDisplayName(user: UserProfile) {
  const name = user.fullName?.trim();
  return name || user.email;
}

export default function UserProfilePage() {
  const params = useParams<{ userId: string }>();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [fullName, setFullName] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [darkMode, setDarkMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [companySaving, setCompanySaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [companyMessage, setCompanyMessage] = useState<string | null>(null);

  useEffect(() => {
    getUsers()
      .then((res) => {
        if (Array.isArray(res)) {
          setUsers(res);
        }
      })
      .catch(() => {
        setUsers([]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const user = useMemo(() => users.find((item) => item.id === params.userId), [users, params.userId]);

  const nameLocked = Boolean(user?.fullName?.trim() || (user as UserProfile & { nameLocked?: boolean } | undefined)?.nameLocked);

  useEffect(() => {
    setFullName(user?.fullName?.trim() || "");
    setCompanyId(user?.companyId?.trim() || params.userId);
  }, [params.userId, user?.companyId, user?.fullName]);

  useEffect(() => {
    const key = `portfolio:user-settings:${params.userId}`;
    const raw = window.localStorage.getItem(key);

    if (!raw) {
      setDarkMode(false);
      document.documentElement.classList.remove("dark");
      return;
    }

    try {
      const parsed = JSON.parse(raw) as { darkMode?: boolean };
      const enabled = Boolean(parsed.darkMode);
      setDarkMode(enabled);
      document.documentElement.classList.toggle("dark", enabled);
    } catch {
      setDarkMode(false);
      document.documentElement.classList.remove("dark");
    }
  }, [params.userId]);

  const handleToggleDarkMode = (enabled: boolean) => {
    const key = `portfolio:user-settings:${params.userId}`;
    const nextSettings = { darkMode: enabled };

    setDarkMode(enabled);
    window.localStorage.setItem(key, JSON.stringify(nextSettings));
    document.documentElement.classList.toggle("dark", enabled);
  };

  const handleSaveName = async () => {
    const nextName = fullName.trim();

    if (!nextName || nameLocked) {
      return;
    }

    setSaving(true);
    setMessage(null);

    try {
      const updatedUser = await setUserFullName(params.userId, nextName);
      setUsers((current) => current.map((item) => (item.id === params.userId ? { ...item, ...updatedUser } : item)));
      setMessage("Name saved. It can’t be changed again.");
    } catch (error) {
      const text = error instanceof Error ? error.message : "Failed to save name";
      setMessage(text);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCompanyId = async () => {
    const nextCompanyId = companyId.trim();
    if (!nextCompanyId) {
      setCompanyMessage("Workspace ID cannot be empty");
      return;
    }

    setCompanySaving(true);
    setCompanyMessage(null);

    try {
      const updatedUser = await setUserCompanyId(params.userId, nextCompanyId);
      setUsers((current) => current.map((item) => (item.id === params.userId ? { ...item, ...updatedUser } : item)));
      setCompanyMessage("Workspace ID saved. Only users in this workspace can see your projects/tasks.");
    } catch (error) {
      const text = error instanceof Error ? error.message : "Failed to save workspace";
      setCompanyMessage(text);
    } finally {
      setCompanySaving(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">User Profile</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-800">{getDisplayName(user ?? { id: params.userId, email: "" })}</h1>
        <p className="mt-2 text-slate-600">{user?.email || "No email available"}</p>
        <p className="mt-3 text-xs text-slate-500">User ID: {params.userId}</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-800">Your name</h2>
        <p className="mt-2 text-sm text-slate-600">
          Set your name once. After it&apos;s saved, it stays locked.
        </p>

        <div className="mt-5 space-y-3">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">Full name</span>
            <input
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              disabled={nameLocked}
              placeholder="Enter your full name"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-300/40 disabled:cursor-not-allowed disabled:bg-slate-100"
            />
          </label>

          <button
            type="button"
            onClick={handleSaveName}
            disabled={loading || saving || nameLocked || !fullName.trim()}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {nameLocked ? "Name locked" : saving ? "Saving..." : "Save name"}
          </button>

          {message && <p className="text-sm text-slate-600">{message}</p>}
          {nameLocked && <p className="text-xs text-amber-700">You already set your name once. It can no longer be edited.</p>}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-800">Appearance</h2>
        <p className="mt-2 text-sm text-slate-600">Choose your preferred theme for this account.</p>

        <label className="mt-5 flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3">
          <span className="text-sm font-medium text-slate-700">Dark mode</span>
          <input
            type="checkbox"
            checked={darkMode}
            onChange={(event) => handleToggleDarkMode(event.target.checked)}
            className="h-4 w-4 accent-indigo-600"
          />
        </label>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-800">Workspace Access</h2>
        <p className="mt-2 text-sm text-slate-600">
          Users can only access projects and tasks inside the same workspace ID.
        </p>

        <div className="mt-5 space-y-3">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">Workspace ID</span>
            <input
              value={companyId}
              onChange={(event) => setCompanyId(event.target.value)}
              placeholder="Enter workspace/group id"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-300/40"
            />
          </label>

          <button
            type="button"
            onClick={handleSaveCompanyId}
            disabled={companySaving || !companyId.trim()}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {companySaving ? "Saving..." : "Save workspace"}
          </button>

          {companyMessage && <p className="text-sm text-slate-600">{companyMessage}</p>}
        </div>
      </div>

      <Link
        href="/projects"
        className="inline-flex rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
      >
        Back to projects
      </Link>
    </section>
  );
}