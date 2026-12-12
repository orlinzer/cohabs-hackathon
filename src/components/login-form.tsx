"use client";

import { LogOut, Trash2, UserCheck, X } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { loginAction, logoutAction } from "@/app/actions/auth";
import type { AuthUserSummary } from "@/lib/community-types";
import {
  forgetAccountOnDevice,
  forgetAllAccountsOnDevice,
  readRememberedAccounts,
  rememberAccountOnDevice,
  type RememberedAccount,
} from "@/lib/remembered-accounts";

export function LoginForm({
  nextPath = "/feed",
  isSwitchMode = false,
  currentUser = null,
}: {
  nextPath?: string;
  isSwitchMode?: boolean;
  currentUser?: AuthUserSummary | null;
}) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  const [remembered, setRemembered] = useState<RememberedAccount[]>([]);
  const [email, setEmail] = useState("");
  const [selectedAccount, setSelectedAccount] =
    useState<RememberedAccount | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) {
        return;
      }
      if (currentUser) {
        const updated = rememberAccountOnDevice({
          email: currentUser.email,
          name: currentUser.name,
        });
        setRemembered(updated);
      } else {
        setRemembered(readRememberedAccounts());
      }
    });
    return () => {
      active = false;
    };
  }, [currentUser]);

  function handleSelectAccount(account: RememberedAccount) {
    setSelectedAccount(account);
    setEmail(account.email);
    window.requestAnimationFrame(() => {
      passwordInputRef.current?.focus();
    });
  }

  function handleForgetAccount(targetEmail: string) {
    const updated = forgetAccountOnDevice(targetEmail);
    setRemembered(updated);
    if (selectedAccount?.email.toLowerCase() === targetEmail.toLowerCase()) {
      setSelectedAccount(null);
      setEmail("");
    }
  }

  function handleForgetAll() {
    forgetAllAccountsOnDevice();
    setRemembered([]);
    setSelectedAccount(null);
    setEmail("");
  }

  function handleClearSelection() {
    setSelectedAccount(null);
    setEmail("");
  }

  return (
    <div className="flex flex-col gap-5">
      {currentUser ? (
        <div className="rounded-sm border border-[#E5DDD0] bg-[#DCEEE1] p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-serif font-medium text-[#141413]">
                Signed in as {currentUser.name}
              </p>
              <p className="truncate text-[#6B655D]">{currentUser.email}</p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/feed"
                className="cohabs-outline-pill bg-white px-3 py-1 font-semibold"
              >
                Continue
              </Link>
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-full border border-[#DDD5C9] bg-white px-3 py-1 font-serif font-semibold text-[#141413] hover:bg-black/5"
                >
                  <LogOut className="h-3 w-3" aria-hidden="true" />
                  Sign out
                </button>
              </form>
            </div>
          </div>
        </div>
      ) : null}

      {remembered.length > 0 ? (
        <section
          aria-label="Remembered accounts on this device"
          className="rounded-sm border border-[#E5DDD0] bg-[#F8F1E7] p-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-[#6B655D]">
                Remembered on this device
              </h2>
              <p className="text-[11px] text-[#6B655D]">
                Tap a profile to sign back in with its password, or forget it.
              </p>
            </div>
            {remembered.length > 1 ? (
              <button
                type="button"
                onClick={handleForgetAll}
                className="shrink-0 text-[11px] font-semibold text-[#6B655D] underline underline-offset-2 hover:text-[#141413]"
              >
                Forget all
              </button>
            ) : null}
          </div>

          <div className="mt-2.5 flex flex-col gap-2">
            {remembered.map((account) => {
              const isSelected =
                selectedAccount?.email.toLowerCase() ===
                account.email.toLowerCase();
              const isCurrentlyActive =
                currentUser?.email.toLowerCase() ===
                account.email.toLowerCase();

              return (
                <div
                  key={account.email}
                  className={`flex items-center justify-between gap-2 rounded-sm border p-2 transition ${
                    isSelected
                      ? "border-[#141413] bg-white shadow-xs"
                      : "border-[#E5DDD0] bg-white hover:border-[#141413]/40"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectAccount(account)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-serif text-xs font-semibold ${
                        isSelected || isCurrentlyActive
                          ? "bg-[#2E4A3E] text-white"
                          : "bg-[#D9DFEA] text-[#141413]"
                      }`}
                    >
                      {account.initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-serif text-sm font-medium text-[#141413]">
                          {account.name}
                        </span>
                        {isCurrentlyActive ? (
                          <span className="shrink-0 rounded-full bg-[#C2E5CE] px-1.5 py-0.5 text-[10px] font-semibold text-[#141413]">
                            Active
                          </span>
                        ) : null}
                      </div>
                      <p className="truncate text-[11px] text-[#6B655D]">
                        {account.email}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleForgetAccount(account.email)}
                    aria-label={`Forget ${account.email}`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#E5DDD0] bg-[#F8F1E7] px-2.5 py-1 text-[11px] font-medium text-[#6B655D] transition hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    Forget
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      <form action={action} className="flex flex-col gap-4">
        <input type="hidden" name="next" value={nextPath} />

        {selectedAccount ? (
          <div className="flex items-center justify-between gap-2 rounded-sm border border-[#141413]/20 bg-[#D9DFEA]/60 px-3 py-2 text-xs text-[#141413]">
            <span className="flex min-w-0 items-center gap-1.5">
              <UserCheck
                className="h-3.5 w-3.5 shrink-0 text-[#141413]"
                aria-hidden="true"
              />
              <span className="truncate">
                Signing in as <strong>{selectedAccount.name}</strong>
              </span>
            </span>
            <button
              type="button"
              onClick={handleClearSelection}
              aria-label="Use another email"
              className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-[#141413] underline"
            >
              <X className="h-3 w-3" aria-hidden="true" />
              Other
            </button>
          </div>
        ) : null}

        {state?.error ? (
          <div
            role="alert"
            className="rounded-sm border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {state.error}
          </div>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="email"
            className="text-sm font-medium text-[#141413]"
          >
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => {
              const value = event.target.value;
              setEmail(value);
              if (
                selectedAccount &&
                value.trim().toLowerCase() !==
                  selectedAccount.email.toLowerCase()
              ) {
                setSelectedAccount(null);
              }
            }}
            placeholder="you@example.com"
            className="h-10 rounded-full border border-[#DDD5C9] bg-[#F8F1E7] px-4 text-sm text-[#141413] outline-none transition focus:border-[#141413] focus:bg-white"
          />
          {state?.fieldErrors?.email?.[0] ? (
            <p className="text-xs text-red-600">{state.fieldErrors.email[0]}</p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="password"
            className="text-sm font-medium text-[#141413]"
          >
            Password
          </label>
          <input
            ref={passwordInputRef}
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            placeholder="Enter your password"
            className="h-10 rounded-full border border-[#DDD5C9] bg-[#F8F1E7] px-4 text-sm text-[#141413] outline-none transition focus:border-[#141413] focus:bg-white"
          />
          {state?.fieldErrors?.password?.[0] ? (
            <p className="text-xs text-red-600">
              {state.fieldErrors.password[0]}
            </p>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={pending}
          className="cohabs-cta-pill mt-1 h-11 px-4 text-base"
        >
          {pending
            ? "Signing in..."
            : isSwitchMode && currentUser
              ? "Switch account"
              : "Sign in"}
        </button>
      </form>
    </div>
  );
}
