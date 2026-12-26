import type { AccessRow } from "./routes";

/** Accounts for mock mode. They exist only in this file. */
export const MOCK_COOKIE = "mock-account";
export const MOCK_PASSWORD = "mock1234";

const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();

export const mockAccounts: Record<string, () => AccessRow> = {
  student: () => ({ role: "student", status: "approved", access_expires_at: inDays(120) }),
  admin: () => ({ role: "admin", status: "approved", access_expires_at: null }),
  unpaid: () => ({ role: "student", status: "pending", access_expires_at: null }),
  pending: () => ({ role: "student", status: "pending", access_expires_at: null }),
  rejected: () => ({ role: "student", status: "rejected", access_expires_at: null }),
  expired: () => ({ role: "student", status: "approved", access_expires_at: inDays(-3) }),
  suspended: () => ({ role: "student", status: "suspended", access_expires_at: inDays(30) }),
};

export const mockAccess = (name?: string) => (name && Object.hasOwn(mockAccounts, name) ? mockAccounts[name]() : null);
