import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";
import { getCurrentUser } from "@/lib/auth";
import { sanitizeNextPath } from "@/lib/remembered-accounts";

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; switch?: string }>;
}) {
  const [params, user] = await Promise.all([
    searchParams,
    (async () => {
      try {
        return await getCurrentUser();
      } catch {
        return null;
      }
    })(),
  ]);

  const nextPath = sanitizeNextPath(params.next, "/feed");
  const isSwitchMode = params.switch === "1";

  if (user && !isSwitchMode) {
    redirect(nextPath);
  }

  const signupHref = `/signup?next=${encodeURIComponent(nextPath)}${
    isSwitchMode ? "&switch=1" : ""
  }`;

  return (
    <main className="w-full max-w-md rounded-sm border border-[#E5DDD0] bg-white p-6 shadow-xs sm:p-8">
      <div className="mb-6">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-[#C2E5CE] px-3 py-0.5 text-[11px] font-semibold text-[#141413]">
            Cohabs Member App · Meetup
          </span>
          {user ? (
            <Link
              href="/feed"
              className="font-serif text-xs font-medium text-[#6B655D] hover:text-[#141413]"
            >
              &larr; Back to Feed
            </Link>
          ) : null}
        </div>
        <h1 className="mt-3 font-serif text-3xl font-normal tracking-tight text-[#141413]">
          {isSwitchMode && user ? "Switch user" : "Welcome home"}
        </h1>
        <p className="mt-1 text-sm text-[#6B655D]">
          {isSwitchMode && user
            ? "Choose a remembered account on this device or enter another email and password."
            : "Sign in with your Cohabs account to open your house feed, chats, clubs, and Weekend Meetups."}
        </p>
      </div>

      <LoginForm
        nextPath={nextPath}
        isSwitchMode={isSwitchMode}
        currentUser={
          user
            ? {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
              }
            : null
        }
      />

      <p className="mt-6 text-center text-sm text-[#6B655D]">
        New housemate?{" "}
        <Link
          href={signupHref}
          className="font-serif font-semibold text-[#141413] underline underline-offset-4 hover:opacity-80"
        >
          Create an account
        </Link>
      </p>
    </main>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; switch?: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-1 items-center justify-center bg-[#F8F1E7] px-4 py-10 font-sans text-[#141413]">
      <Suspense
        fallback={
          <div className="h-96 w-full max-w-md animate-pulse rounded-sm border border-[#E5DDD0] bg-white" />
        }
      >
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
