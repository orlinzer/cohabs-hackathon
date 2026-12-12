export const REMEMBERED_ACCOUNTS_STORAGE_KEY =
  "cohabs_remembered_accounts_v1";
const MAX_REMEMBERED_ACCOUNTS = 8;

export interface RememberedAccount {
  email: string;
  name: string;
  initials: string;
  lastSignedInAt: string;
}

export function deriveInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);

  if (parts.length === 0) {
    return "CU";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function parseRememberedAccounts(
  raw: string | null,
): RememberedAccount[] {
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }

    const valid: RememberedAccount[] = [];
    const seenEmails = new Set<string>();

    for (const entry of parsed) {
      if (typeof entry !== "object" || entry === null) {
        continue;
      }
      const record = entry as Record<string, unknown>;
      const email =
        typeof record.email === "string"
          ? record.email.trim().toLowerCase()
          : "";
      const name =
        typeof record.name === "string" ? record.name.trim() : "";

      if (!email || !email.includes("@") || !name || seenEmails.has(email)) {
        continue;
      }

      seenEmails.add(email);
      const initials =
        typeof record.initials === "string" && record.initials.trim()
          ? record.initials.trim().slice(0, 2).toUpperCase()
          : deriveInitials(name);
      const lastSignedInAt =
        typeof record.lastSignedInAt === "string" && record.lastSignedInAt
          ? record.lastSignedInAt
          : new Date(0).toISOString();

      valid.push({
        email,
        name,
        initials,
        lastSignedInAt,
      });
    }

    return valid.slice(0, MAX_REMEMBERED_ACCOUNTS);
  } catch {
    return [];
  }
}

export function upsertRememberedAccountList(
  existing: RememberedAccount[],
  account: { email: string; name: string },
  nowIso: string = new Date().toISOString(),
): RememberedAccount[] {
  const normalizedEmail = account.email.trim().toLowerCase();
  const trimmedName = account.name.trim() || normalizedEmail.split("@")[0] || "User";
  if (!normalizedEmail || !normalizedEmail.includes("@")) {
    return existing;
  }

  const nextItem: RememberedAccount = {
    email: normalizedEmail,
    name: trimmedName,
    initials: deriveInitials(trimmedName),
    lastSignedInAt: nowIso,
  };

  const remaining = existing.filter(
    (entry) => entry.email.toLowerCase() !== normalizedEmail,
  );

  return [nextItem, ...remaining].slice(0, MAX_REMEMBERED_ACCOUNTS);
}

export function removeRememberedAccountFromList(
  existing: RememberedAccount[],
  email: string,
): RememberedAccount[] {
  const normalized = email.trim().toLowerCase();
  return existing.filter((entry) => entry.email.toLowerCase() !== normalized);
}

export function sanitizeNextPath(
  candidate: string | null | undefined,
  fallback = "/matches",
): string {
  if (!candidate) {
    return fallback;
  }
  const trimmed = candidate.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return fallback;
  }
  return trimmed;
}

export function readRememberedAccounts(): RememberedAccount[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    return parseRememberedAccounts(
      window.localStorage.getItem(REMEMBERED_ACCOUNTS_STORAGE_KEY),
    );
  } catch {
    return [];
  }
}

function writeRememberedAccounts(accounts: RememberedAccount[]): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(
      REMEMBERED_ACCOUNTS_STORAGE_KEY,
      JSON.stringify(accounts),
    );
  } catch {
    // Ignore storage quota errors.
  }
}

export function rememberAccountOnDevice(account: {
  email: string;
  name: string;
}): RememberedAccount[] {
  const updated = upsertRememberedAccountList(
    readRememberedAccounts(),
    account,
  );
  writeRememberedAccounts(updated);
  return updated;
}

export function forgetAccountOnDevice(email: string): RememberedAccount[] {
  const updated = removeRememberedAccountFromList(
    readRememberedAccounts(),
    email,
  );
  writeRememberedAccounts(updated);
  return updated;
}

export function forgetAllAccountsOnDevice(): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.removeItem(REMEMBERED_ACCOUNTS_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}
