import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { isMock } from "@/lib/auth/mock-flag";
import { listBookOrders, listStudents } from "@/lib/data";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile } from "@/lib/types";

/**
 * The books email admins send to students from Book orders. The audit log remembers who got it and who opted out.
 */
export const OFFER_SENT = "student.books_email", OFFER_OFF = "student.offers_off";
const OFFER_EVERY_DAYS = 7;

/** Students an action was logged for, since a date if given. */
async function logged(action: string, since?: string): Promise<Set<string>> {
  const db = createAdminClient(), ids = new Set<string>();
  for (let from = 0; ; from += 1000) {
    let query = db.from("audit_log").select("entity_id").eq("action", action);
    if (since) query = query.gte("created_at", since);
    const { data, error } = await query.order("created_at").order("id").range(from, from + 999);
    if (error) throw new Error(error.message);
    data.forEach((r) => ids.add(r.entity_id));
    if (data.length < 1000) return ids;
  }
}

export type OfferAudience = { due: Profile[]; ordered: number; recent: number; optedOut: number };
/** Every student except suspended ones, those who already ordered, those who opted out and those emailed this week. */
export async function offerAudience(): Promise<OfferAudience> {
  const none = new Set<string>();
  const [students, orders, off, sent] = await Promise.all([
    listStudents(), listBookOrders(), isMock ? none : logged(OFFER_OFF), isMock ? none : logged(OFFER_SENT, new Date(Date.now() - OFFER_EVERY_DAYS * 86_400_000).toISOString()),
  ]);
  const buyers = new Set(orders.filter((o) => o.status !== "cancelled").map((o) => o.email.toLowerCase()));
  const result: OfferAudience = { due: [], ordered: 0, recent: 0, optedOut: 0 };
  for (const { student: s } of students) {
    if (s.status === "suspended") continue;
    if (off.has(s.id)) result.optedOut++;
    else if (buyers.has(s.email.toLowerCase())) result.ordered++;
    else if (sent.has(s.id)) result.recent++;
    else result.due.push(s);
  }
  return result;
}

/** Signs the opt-out link, so nobody can opt someone else out by guessing. */
const sign = (userId: string) => createHmac("sha256", process.env.SUPABASE_SECRET_KEY ?? "").update(`offers-off:${userId}`).digest("base64url");
export const optOutQuery = (userId: string) => `u=${userId}&t=${sign(userId)}`;
export function validOptOut(userId: string | null | undefined, token: string | null | undefined): userId is string {
  if (!userId || !token || !process.env.SUPABASE_SECRET_KEY) return false;
  const a = Buffer.from(token), b = Buffer.from(sign(userId));
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function optOut(userId: string): Promise<boolean> {
  const db = createAdminClient();
  const [{ data: person }, { data: already }] = await Promise.all([
    db.from("profiles").select("full_name").eq("id", userId).maybeSingle(),
    db.from("audit_log").select("id").eq("action", OFFER_OFF).eq("entity_id", userId).limit(1),
  ]);
  if (!person || already?.length) return !!person;
  const { error } = await db.from("audit_log").insert({ actor_id: null, action: OFFER_OFF, entity: "profile", entity_id: userId, before: null, after: { name: person.full_name } });
  if (error) console.error("opt-out not saved:", error.message);
  return !error;
}
