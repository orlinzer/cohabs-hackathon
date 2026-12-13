"use client";

import { useActionState } from "react";
import { signupAction } from "@/app/actions/auth";

export function SignupForm({ nextPath = "/feed" }: { nextPath?: string }) {
  const [state, action, pending] = useActionState(signupAction, undefined);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={nextPath} />

      {state?.error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          {state.error}
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="name" className="text-sm font-medium text-[#1C1917]">
          Full name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          autoComplete="name"
          required
          minLength={2}
          placeholder="Camille Laurent"
          className="h-10 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 text-sm text-[#1C1917] outline-none transition focus:border-[#C85A32] focus:bg-white"
        />
        {state?.fieldErrors?.name?.[0] ? (
          <p className="text-xs text-red-600">{state.fieldErrors.name[0]}</p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-sm font-medium text-[#1C1917]">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          className="h-10 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 text-sm text-[#1C1917] outline-none transition focus:border-[#C85A32] focus:bg-white"
        />
        {state?.fieldErrors?.email?.[0] ? (
          <p className="text-xs text-red-600">{state.fieldErrors.email[0]}</p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="password"
          className="text-sm font-medium text-[#1C1917]"
        >
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          placeholder="At least 8 characters"
          className="h-10 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 text-sm text-[#1C1917] outline-none transition focus:border-[#C85A32] focus:bg-white"
        />
        {state?.fieldErrors?.password?.[0] ? (
          <p className="text-xs text-red-600">
            {state.fieldErrors.password[0]}
          </p>
        ) : null}
      </div>

      <p className="text-xs text-[#57534E]">
        New accounts start with the{" "}
        <span className="font-semibold text-[#1C1917]">member</span> role. Only
        the configured owner account receives{" "}
        <span className="font-semibold text-[#1C1917]">admin</span>{" "}
        automatically; admins can update user roles inside the Admin Console.
      </p>

      <button
        type="submit"
        disabled={pending}
        className="cohabs-cta-pill mt-1 h-11 px-4 text-base"
      >
        {pending ? "Creating account..." : "Create account"}
      </button>
    </form>
  );
}
