export const RENEWAL_RISK_CUTOFF_MS = Date.parse("2027-02-10T00:00:00Z");

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: "member" | "admin";
  createdAt: string;
}

export type AdminTab = "health" | "meetups" | "users" | "houses";
