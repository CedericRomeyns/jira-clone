"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { logoutUser, subscribeToAuthState } from "@/features/auth";

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const pathname = usePathname();
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const getNavClassName = (href: string, isExact = true) => {
    const isActive = isExact ? pathname === href : pathname.startsWith(href);
    const baseClassName =
      "cursor-pointer font-medium transition-colors hover:text-slate-900 dark:hover:text-white";

    return isActive
      ? `${baseClassName} text-indigo-700 underline decoration-2 underline-offset-4 dark:text-indigo-300`
      : `${baseClassName} text-slate-700 dark:text-slate-200`;
  };

  useEffect(() => {
    const unsubscribe = subscribeToAuthState((user) => {
      if (!user) {
        setCurrentUserId(null);
        document.documentElement.classList.remove("dark");
        router.replace("/login");
      } else {
        setCurrentUserId(user.uid);
      }
    });

    return unsubscribe;
  }, [router]);

  useEffect(() => {
    if (!currentUserId) return;

    const key = `portfolio:user-settings:${currentUserId}`;
    const raw = window.localStorage.getItem(key);
    let enabled = false;

    if (raw) {
      try {
        const parsed = JSON.parse(raw) as { darkMode?: boolean };
        enabled = Boolean(parsed.darkMode);
      } catch {
        enabled = false;
      }
    }

    document.documentElement.classList.toggle("dark", enabled);
  }, [currentUserId]);

  const handleSignOut = async () => {
    await logoutUser();
    router.replace("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 dark:bg-[#0b1220] dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-[#0f172ad9]">
        <nav className="mx-auto flex max-w-6xl items-center gap-4 px-6 py-4 text-sm">
          <Link href="/dashboard" className={getNavClassName("/dashboard")}>
            Dashboard
          </Link>
          <Link href="/projects" className={getNavClassName("/projects")}>
            Projects
          </Link>
          <Link href="/tasks" className={getNavClassName("/tasks")}>
            Tasks
          </Link>
          <div className="ml-auto flex items-center gap-4">
            <button
              type="button"
              onClick={handleSignOut}
              className="cursor-pointer font-medium text-slate-500 transition-colors hover:text-slate-700 dark:text-slate-300 dark:hover:text-white"
            >
              Sign out
            </button>
            {currentUserId && (
              <Link href={`/profile/${currentUserId}`} className={getNavClassName("/profile/", false)}>
                Profile
              </Link>
            )}
          </div>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
