"use client";

import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      {/* Hero Section */}
      <section className="relative flex flex-col items-center justify-center bg-linear-to-r from-sky-100 via-indigo-100 to-purple-100 px-6 py-32 text-center text-slate-800">
        <h1 className="text-5xl md:text-6xl font-extrabold mb-6">
          Manage Your Projects Smarter
        </h1>
        <p className="mb-8 max-w-xl text-lg text-slate-700 md:text-xl">
          Track tasks, collaborate with your team, and generate reports effortlessly with our cloud-based platform.
        </p>
        <div className="flex gap-4">
          <Link
            href="/register"
            className="rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-indigo-500"
          >
            Get Started
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-indigo-300 bg-white/70 px-6 py-3 text-indigo-700 transition hover:bg-white"
          >
            Login
          </Link>
        </div>
      </section>

      {/* Features Section */}
      <section className="bg-slate-50 px-6 py-20 text-slate-700">
        <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-10">
          <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm transition hover:shadow-md">
            <h2 className="text-xl font-bold mb-3">Project Tracking</h2>
            <p>Stay on top of every task and project with real-time updates and Kanban-style boards.</p>
          </div>
          <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm transition hover:shadow-md">
            <h2 className="text-xl font-bold mb-3">Team Collaboration</h2>
            <p>Assign tasks, comment, and collaborate seamlessly with your team in one platform.</p>
          </div>
          <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm transition hover:shadow-md">
            <h2 className="text-xl font-bold mb-3">Reports & Analytics</h2>
            <p>Generate professional PDF reports and track performance with just a few clicks.</p>
          </div>
        </div>
      </section>

      {/* Call-to-Action Footer */}
      <section className="bg-indigo-50 text-center text-slate-800 px-6 py-16">
        <h2 className="text-3xl md:text-4xl font-bold mb-4">
          Ready to get started?
        </h2>
        <Link
          href="/register"
          className="rounded-lg bg-indigo-600 px-8 py-4 font-semibold text-white shadow-sm transition hover:bg-indigo-500"
        >
          Create Your Account
        </Link>
      </section>
    </main>
  );
}