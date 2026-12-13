import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/auth";

export async function AccountAuthCard() {
  let user = null;
  try {
    user = await getCurrentUser();
  } catch {
    user = null;
  }

  return (
    <section className="rounded-sm border border-[#E5DDD0] bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-base font-medium text-[#141413]">
            Cohabs Account &amp; Auth
          </h2>
          <p className="mt-0.5 text-xs text-[#6B655D]">
            {user
              ? `Signed in as ${user.name} (${user.email})`
              : "Sign in with your Cohabs account or create one."}
          </p>
        </div>

        {user ? (
          <span className="rounded-full bg-[#C2E5CE] px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[#141413]">
            {user.role}
          </span>
        ) : null}
      </div>

      {user ? (
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard"
            className="cohabs-outline-pill inline-flex h-9 items-center justify-center px-3.5 text-xs"
          >
            Dashboard
          </Link>
          <Link
            href="/login?switch=1"
            className="cohabs-outline-pill inline-flex h-9 items-center justify-center px-3.5 text-xs"
          >
            Switch user
          </Link>
          {user.role === "admin" ? (
            <Link
              href="/admin"
              className="cohabs-cta-pill inline-flex h-9 items-center justify-center px-4 text-xs"
            >
              Admin Console
            </Link>
          ) : null}
          <form action={logoutAction} className="ml-auto">
            <button
              type="submit"
              className="inline-flex h-9 items-center justify-center rounded-full border border-[#E5DDD0] px-3.5 font-serif text-xs font-medium text-[#6B655D] transition hover:text-[#141413]"
            >
              Sign out
            </button>
          </form>
        </div>
      ) : (
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <Link
            href="/login"
            className="inline-flex h-9 items-center justify-center rounded-xl bg-[#1C1917] px-4 text-xs font-semibold text-white transition hover:bg-[#1C1917]/85"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="inline-flex h-9 items-center justify-center rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-4 text-xs font-semibold text-[#1C1917] transition hover:border-[#C85A32]/50"
          >
            Create account
          </Link>
        </div>
      )}
    </section>
  );
}
