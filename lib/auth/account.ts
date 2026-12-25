import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { currentStudent } from "@/lib/data/sample";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";
import { MOCK_COOKIE, mockAccess } from "./mock";
import { isMock } from "./mock-flag";
import { homeFor } from "./routes";

async function getMockAccount() {
  const name = (await cookies()).get(MOCK_COOKIE)?.value;
  const access = mockAccess(name);
  if (!access) return null;
  const admin = access.role === "admin";
  const profile: Profile = {
    ...currentStudent,
    id: `mock-${name}`,
    fullName: admin ? "Shahkar Admin" : currentStudent.fullName,
    email: `${name}@example.com`,
    role: admin ? "admin" : "student",
    status: access.status as Profile["status"],
    accessExpiresAt: access.access_expires_at,
  };
  return { profile, sessionId: "mock", home: homeFor(access) };
}

/** The signed-in account, or null. Cached per request. */
export const getAccount = cache(async () => {
  if (isMock) return getMockAccount();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) return null;
  const { data: row, error } = await supabase.from("profiles").select("*").eq("id", claims.sub).maybeSingle();
  if (error) throw new Error(`Could not load the account: ${error.message}`);
  if (!row) return null;
  const profile: Profile = {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    city: row.city,
    institution: row.institution,
    targetProgram: row.target_program,
    targetRound: row.target_round,
    role: row.role,
    status: row.status,
    accessExpiresAt: row.access_expires_at,
    referralCode: null,
    approvedAt: row.approved_at,
    lastLoginAt: row.last_login_at,
    createdAt: row.created_at,
  };
  return { profile, sessionId: String(claims.session_id), home: homeFor(row) };
});

/** Second check behind the middleware, for layouts and pages. */
export async function requireAccount(area?: "app" | "admin") {
  const account = await getAccount();
  if (!account) redirect("/login");
  if (area === "admin" && account.home !== "/admin") redirect(account.home);
  if (area === "app" && account.home !== "/app" && account.home !== "/admin") redirect(account.home);
  return account;
}
