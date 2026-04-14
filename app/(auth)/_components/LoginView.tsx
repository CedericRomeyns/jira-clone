"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { loginWithEmail, subscribeToAuthState } from "@/features/auth";

export default function LoginView() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToAuthState((user) => {
      if (user) {
        router.replace("/dashboard");
      }
    });

    return unsubscribe;
  }, [router]);

  const handleEmailSignIn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await loginWithEmail(email.trim(), password);
      router.replace("/dashboard");
    } catch (authError) {
      const message = authError instanceof Error ? authError.message : "Login failed";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="min-h-screen bg-linear-to-br from-slate-100 via-indigo-50 to-sky-50 px-6 py-16 text-slate-800">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-2">
        <div className="space-y-6">
          <p className="inline-flex rounded-full border border-indigo-200 bg-white/70 px-4 py-1 text-sm text-indigo-700">
            Welcome back 👋
          </p>
          <h1 className="text-4xl font-extrabold leading-tight text-slate-800 md:text-5xl">
            Sign in to your workspace
          </h1>
          <p className="max-w-lg text-slate-600">
            Access your projects, track tasks, and collaborate with your team in one place.
          </p>
          <ul className="space-y-3 text-sm text-slate-600">
            <li>✔ Quick access to your dashboard</li>
            <li>✔ Manage tasks and priorities</li>
            <li>✔ Clean, fast, and secure UI</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white/85 p-8 shadow-xl backdrop-blur-md">
          <h2 className="mb-2 text-2xl font-bold text-slate-800">Login</h2>
          <p className="mb-6 text-sm text-slate-500">Sign in with your email and password.</p>

          <form className="space-y-5" onSubmit={handleEmailSignIn}>
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium text-slate-700">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200"
                placeholder="you@example.com"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200"
                placeholder="Enter your password"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-indigo-500 px-4 py-3 font-semibold text-white transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>

            {error && <p className="text-sm text-rose-600">{error}</p>}
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="font-semibold text-indigo-600 hover:text-indigo-700">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
