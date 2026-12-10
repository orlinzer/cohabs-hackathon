import Link from "next/link";
import { Suspense } from "react";
import { logoutAction } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/auth";

async function AuthNav() {
  let user = null;
  try {
    user = await getCurrentUser();
  } catch {
    user = null;
  }

  if (!user) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/login"
          className="inline-flex h-10 items-center justify-center rounded-lg bg-zinc-900 px-5 text-sm font-medium text-white transition hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          Sign in
        </Link>
        <Link
          href="/signup"
          className="inline-flex h-10 items-center justify-center rounded-lg border border-zinc-300 px-5 text-sm font-medium text-zinc-900 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-900"
        >
          Create account
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link
        href="/dashboard"
        className="inline-flex h-10 items-center justify-center rounded-lg bg-zinc-900 px-5 text-sm font-medium text-white transition hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
      >
        Go to Dashboard
      </Link>
      {user.role === "admin" ? (
        <Link
          href="/admin"
          className="inline-flex h-10 items-center justify-center rounded-lg border border-zinc-300 px-5 text-sm font-medium text-zinc-900 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-900"
        >
          Admin Panel
        </Link>
      ) : null}
      <form action={logoutAction}>
        <button
          type="submit"
          className="inline-flex h-10 items-center justify-center rounded-lg border border-zinc-300 px-4 text-sm font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
        >
          Sign out ({user.name})
        </button>
      </form>
    </div>
  );
}

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-50 px-6 py-16 font-sans dark:bg-zinc-950">
      <main className="w-full max-w-2xl rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:p-10">
        <div className="mb-6 inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
          Cohabs Hackathon
        </div>

        <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          Next.js + Postgres Authentication &amp; RBAC
        </h1>
        <p className="mt-3 text-base leading-7 text-zinc-600 dark:text-zinc-400">
          Full-stack starter with PostgreSQL sessions via Drizzle ORM, scrypt
          password hashing, Next.js 16 Proxy route protection, and role-based
          access control (<code className="font-mono text-sm">member</code> and{" "}
          <code className="font-mono text-sm">admin</code>).
        </p>

        <div className="mt-8">
          <Suspense
            fallback={
              <div className="h-10 w-48 animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-800" />
            }
          >
            <AuthNav />
          </Suspense>
        </div>

        <div className="mt-10 grid gap-4 border-t border-zinc-200 pt-6 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400 sm:grid-cols-3">
          <div>
            <p className="font-medium text-zinc-900 dark:text-zinc-100">
              Protected Routes
            </p>
            <p className="mt-1">
              <code className="font-mono text-xs">/dashboard</code> &amp;{" "}
              <code className="font-mono text-xs">/admin</code>
            </p>
          </div>
          <div>
            <p className="font-medium text-zinc-900 dark:text-zinc-100">
              Auth API
            </p>
            <p className="mt-1">
              <code className="font-mono text-xs">/api/auth/*</code> &amp;{" "}
              <code className="font-mono text-xs">/api/me</code>
            </p>
          </div>
          <div>
            <p className="font-medium text-zinc-900 dark:text-zinc-100">
              Healthcheck
            </p>
            <p className="mt-1">
              <Link
                href="/api/health"
                className="font-mono text-xs underline underline-offset-4 hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                /api/health
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
