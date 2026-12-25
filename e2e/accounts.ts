import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

import { local } from "./env";

/**
 * Accounts for the e2e suite, made in the local Supabase. The whole database is wiped at the start of each run.
 */
const noSession = { auth: { persistSession: false, autoRefreshToken: false } };

export const db = createClient(local.url, local.secret, noSession);
export const password = `Test-${randomUUID()}`;
export const newEmail = (name: string) => `e2e-${name}-${randomUUID().slice(0, 8)}@example.com`;
export const must = <R extends { data: unknown; error: { message: string } | null }>(r: R) => {
  if (r.error) throw new Error(r.error.message);
  return r.data as Extract<R, { error: null }>["data"];
};

export async function createAccount(name: string, profile: Record<string, unknown> = {}, pass = password) {
  const email = newEmail(name);
  const { user } = must(await db.auth.admin.createUser({ email, password: pass, email_confirm: true, user_metadata: { full_name: "Ayesha Test", phone: "0300 1234567", city: "Karachi", institution: "Test College", target_program: "BBA", target_round: "1" } }));
  must(await db.from("profiles").update(profile).eq("id", user!.id));
  return { id: user!.id, email, password: pass };
}
export const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();
export const approved = () => ({ status: "approved", access_expires_at: inDays(180) });

/** A client that acts as that person, with Row Level Security applied. */
export async function signedIn(a: { email: string; password: string }) {
  const client = createClient(local.url, local.publishable, noSession);
  must(await client.auth.signInWithPassword({ email: a.email, password: a.password }));
  return client;
}
