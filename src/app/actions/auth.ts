"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { UserRole } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import {
  authenticateUser,
  registerUser,
  setUserRole,
  type AuthFieldErrors,
} from "@/lib/auth-service";
import { sanitizeNextPath } from "@/lib/remembered-accounts";
import { deleteSession } from "@/lib/session";

export type AuthActionState =
  | {
      error?: string;
      fieldErrors?: AuthFieldErrors;
    }
  | undefined;

export async function signupAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const result = await registerUser({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!result.ok) {
    return {
      error: result.error,
      fieldErrors: result.fieldErrors,
    };
  }

  const rawNext =
    typeof formData.get("next") === "string"
      ? String(formData.get("next"))
      : null;
  const nextPath =
    rawNext && (rawNext.startsWith("/join/") || rawNext === "/onboarding")
      ? sanitizeNextPath(rawNext, "/onboarding")
      : "/onboarding";
  redirect(nextPath);
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const result = await authenticateUser({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!result.ok) {
    return {
      error: result.error,
      fieldErrors: result.fieldErrors,
    };
  }

  const rawNext =
    typeof formData.get("next") === "string"
      ? String(formData.get("next"))
      : null;
  const nextPath =
    rawNext && rawNext.startsWith("/join/")
      ? sanitizeNextPath(rawNext, "/feed")
      : "/feed";
  redirect(nextPath);
}

export async function logoutAction(): Promise<void> {
  await deleteSession();
  redirect("/login");
}

export async function updateUserRoleAction(formData: FormData): Promise<void> {
  const actor = await requireRole("admin");
  const userId = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "") as UserRole;

  const result = await setUserRole(actor.id, userId, role);
  if (!result.ok) {
    redirect(`/admin?error=${encodeURIComponent(result.error)}`);
  }

  revalidatePath("/admin");
  redirect("/admin");
}
