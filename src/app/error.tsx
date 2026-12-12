"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function GlobalAppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Cohabs app boundary error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F1E7] px-4 py-12 text-[#141413]">
      <div className="w-full max-w-md rounded-sm border border-[#E5DDD0] bg-white p-6 text-center shadow-xs">
        <span className="inline-flex items-center rounded-full bg-[#F7C8BA] px-3 py-0.5 text-[11px] font-semibold text-[#141413]">
          Temporary hiccup
        </span>
        <h1 className="mt-3 font-serif text-2xl font-normal text-[#141413]">
          This page needed a quick breath
        </h1>
        <p className="mt-1.5 text-sm text-[#5E5A54]">
          A connection or server timeout interrupted loading. Tap Retry below to
          reconnect cleanly.
        </p>
        {error.digest ? (
          <p className="mt-2 font-mono text-[11px] text-[#8E877E]">
            Ref: {error.digest}
          </p>
        ) : null}

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => reset()}
            className="cohabs-cta-pill h-11 w-full px-4 text-sm"
          >
            Reload page
          </button>
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/feed"
              className="cohabs-outline-pill inline-flex h-10 items-center justify-center bg-white px-3 text-xs"
            >
              Go to Feed
            </Link>
            <Link
              href="/login"
              className="cohabs-outline-pill inline-flex h-10 items-center justify-center bg-white px-3 text-xs"
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
