import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignupForm } from "@/components/signup-form";
import { getCurrentUser } from "@/lib/auth";
import { sanitizeNextPath } from "@/lib/remembered-accounts";

async function SignupContent({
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

  const rawNext = params.next && params.next !== "/feed" ? params.next : "/onboarding";
  const nextPath = sanitizeNextPath(rawNext, "/onboarding");
  const isSwitchMode = params.switch === "1";

  if (user && !isSwitchMode) {
    redirect("/feed");
  }

  const loginHref = `/login?next=${encodeURIComponent(
    nextPath === "/onboarding" ? "/feed" : nextPath,
  )}${isSwitchMode ? "&switch=1" : ""}`;

  return (
    <main className="w-full max-w-md rounded-sm border border-[#E5DDD0] bg-white p-6 shadow-xs sm:p-8">
      <div className="mb-6">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-[#C2E5CE] px-3 py-0.5 text-[11px] font-semibold text-[#141413]">
            Cohabs Member App · Meetups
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
          Create an account
        </h1>
        <p className="mt-1 text-sm text-[#6B655D]">
          Register to join your Cohabs house, clubs, and spontaneous micro-group
          meetups.
        </p>
      </div>

      <SignupForm nextPath={nextPath} />

      <p className="mt-6 text-center text-sm text-[#6B655D]">
        Already have an account?{" "}
        <Link
          href={loginHref}
          className="font-serif font-semibold text-[#141413] underline underline-offset-4 hover:opacity-80"
        >
          Sign in
        </Link>
      </p>
    </main>
  );
}

export default function SignupPage({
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
        <SignupContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
