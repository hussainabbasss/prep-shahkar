"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireAccount } from "@/lib/auth/account";
import { isMock } from "@/lib/auth/mock-flag";
import { readImage } from "@/lib/auth/payment";
import { getSettings, listPayments, listStudents } from "@/lib/data";
import { emailIsOn, sendBooksOffer, sendDecision, sendOrderUpdate, sendPasswordReset, sendPayReminders, type EmailResult } from "@/lib/email";
import { mediaUrls } from "@/lib/media";
import { orderStatuses } from "@/lib/books";
import { OFFER_SENT, offerAudience } from "@/lib/books-offer";
import { programs } from "@/lib/programs";
import { settingKeys } from "@/lib/settings";
import { attachmentUrl, sendReply } from "@/lib/support-mail";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Announcement, Cutoff, FeedbackStatus, QuestionStatus, Settings, Topic } from "@/lib/types";
import { failed, type Result } from "./result";

/**
 * Admin actions. Each one runs as the signed-in admin, so the database checks the role again,
 * and each change is written to the audit log. In mock mode they succeed without saving.
 */
type Db = Awaited<ReturnType<typeof createClient>>;
const id = z.uuid();
const no = (message: string, field?: string) => ({ ok: false as const, message, field });
const bad = no("Something looks wrong with that. Refresh and try again.");
const firstIssue = (e: z.ZodError) => no(e.issues[0].message, String(e.issues[0].path[0] ?? ""));

/** Checks the admin, then runs `work`. Every admin page is refreshed after a save. */
async function admin<T extends object>(mock: T, work: (db: Db, adminId: string) => Promise<Result<T>>): Promise<Result<T>> {
  const { profile } = await requireAccount("admin");
  if (isMock) return { ok: true, ...mock };
  const result = await work(await createClient(), profile.id);
  if (result.ok) revalidatePath("/", "layout");
  return result;
}
const rpc = async (db: Db, name: string, args: Record<string, unknown>) => {
  const { error } = await db.rpc(name, args);
  return error ? failed(error) : { ok: true as const };
};
async function log(db: Db, actor: string, action: string, entity: string, entityId: string, before: object | null, after: object | null) {
  const { error } = await db.from("audit_log").insert({ actor_id: actor, action, entity, entity_id: entityId, before, after });
  if (error) console.error("audit log failed:", action, error.message);
}

/* ---------------- payments ---------------- */
export async function paymentScreenshot(paymentId: string): Promise<Result<{ url: string }>> {
  await requireAccount("admin");
  if (isMock) {
    const row = (await listPayments()).find((r) => r.payment.id === paymentId);
    return row ? { ok: true, url: row.payment.screenshotUrl } : bad;
  }
  if (!id.safeParse(paymentId).success) return bad;
  const { data, error } = await (await createClient()).from("payments").select("screenshot_path").eq("id", paymentId).single();
  if (error) return failed(error, "We couldn't load the screenshot.");
  const url = (await mediaUrls([data.screenshot_path], "payment-proofs")).get(data.screenshot_path);
  return url ? { ok: true, url } : no("We couldn't load the screenshot. Try again.");
}

type Reviewed = { done: string[]; problems: string[]; email: EmailResult };
/** Approves or rejects one or more payments. One that fails doesn't stop the rest. */
export async function reviewPayments(ids: string[], approve: boolean, reason?: string): Promise<Result<Reviewed>> {
  if (!approve && !reason?.trim()) return no("Write a reason so the student knows what to fix.");
  return admin<Reviewed>({ done: ids, problems: [], email: "off" }, async (db) => {
    if (!z.array(id).min(1).max(200).safeParse(ids).success) return bad;
    const done: string[] = [], problems: string[] = [], emails: EmailResult[] = [];
    for (const paymentId of ids) {
      const saved = await rpc(db, "review_payment", { p_payment_id: paymentId, p_approve: approve, p_reason: reason?.trim() ?? null });
      if (!saved.ok) { problems.push(saved.message); continue; }
      done.push(paymentId);
      if (!emailIsOn()) continue;
      const { data } = await db.from("payments").select("student:profiles!payments_user_id_fkey(email, full_name, access_expires_at)").eq("id", paymentId).single();
      const s = data?.student as unknown as { email: string; full_name: string; access_expires_at: string | null } | undefined;
      emails.push(s ? await sendDecision(s.email, { name: s.full_name, approved: approve, expiry: s.access_expires_at, reason }) : "failed");
    }
    if (!done.length) return no(problems[0]);
    return { ok: true, done, problems, email: !emailIsOn() ? "off" : emails.includes("failed") ? "failed" : "sent" };
  });
}

/* ---------------- book orders ---------------- */
export async function orderScreenshot(orderId: string): Promise<Result<{ url: string }>> {
  await requireAccount("admin");
  if (isMock) return { ok: true, url: "/sample/payment-screenshot.svg" };
  if (!id.safeParse(orderId).success) return bad;
  const { data, error } = await (await createClient()).from("book_orders").select("screenshot_path").eq("id", orderId).single();
  if (error) return failed(error, "We couldn't load the screenshot.");
  const url = (await mediaUrls([data.screenshot_path], "payment-proofs")).get(data.screenshot_path);
  return url ? { ok: true, url } : no("We couldn't load the screenshot. Try again.");
}

const orderChange = z.object({
  status: z.enum(orderStatuses), courier: z.string().trim().max(80, "That courier name is too long."),
  trackingNumber: z.string().trim().max(80, "That tracking number is too long."), message: z.string().trim().max(500, "Keep the message under 500 characters."),
});
type Updated = { email: EmailResult; changed: boolean };
/** Moves an order along. The buyer hears about it by email, and in the app if they have an account. */
export async function updateOrder(orderId: string, change: z.input<typeof orderChange>): Promise<Result<Updated>> {
  const p = orderChange.safeParse(change);
  if (!p.success) return firstIssue(p.error);
  if (p.data.status === "cancelled" && !p.data.message) return no("Write a reason so the buyer knows why it was cancelled.", "message");
  return admin<Updated>({ email: "off", changed: true }, async (db) => {
    if (!id.safeParse(orderId).success) return bad;
    const { data: changed, error } = await db.rpc("update_book_order", { p_id: orderId, p_status: p.data.status, p_courier: p.data.courier, p_tracking: p.data.trackingNumber, p_message: p.data.message });
    if (error?.code === "23505") return no("This order's transaction ID has been used on another order since it was cancelled.");
    if (error) return failed(error);
    if (!changed || !emailIsOn()) return { ok: true, changed, email: "off" };
    const { data } = await db.from("book_orders").select("number, items, price, full_name, email, user_id, student:profiles!book_orders_user_id_fkey(email)").eq("id", orderId).single();
    const to = data?.email ?? (data?.student as unknown as { email: string } | null)?.email;
    return { ok: true, changed, email: to ? await sendOrderUpdate(to, data!.full_name, { number: data!.number, status: p.data.status, items: data!.items, price: data!.price, courier: p.data.courier, tracking: p.data.trackingNumber, message: p.data.message }, data!.user_id ? "/app/books" : `/order/${orderId}`) : "failed" };
  });
}

/* ---------------- students ---------------- */
export async function setAccess(userId: string, action: "suspend" | "unsuspend" | "extend", v: { months?: number; reason?: string } = {}): Promise<Result> {
  if (action === "suspend" && !v.reason?.trim()) return no("Write a reason for the audit log.");
  return admin({}, (db) => rpc(db, "set_student_access", { p_user_id: userId, p_action: action, p_months: v.months ?? null, p_reason: v.reason ?? null }));
}

export async function setProgram(userId: string, program: string): Promise<Result> {
  if (!(programs as readonly string[]).includes(program)) return bad;
  return admin({}, async (db, me) => {
    const { data: before } = await db.from("profiles").select("full_name, target_program").eq("id", userId).single();
    if (!before) return bad;
    const { error } = await db.from("profiles").update({ target_program: program }).eq("id", userId);
    if (error) return failed(error);
    await log(db, me, "student.program", "profile", userId, { name: before.full_name, target_program: before.target_program }, { target_program: program });
    return { ok: true };
  });
}

export async function sendStudentReset(userId: string): Promise<Result> {
  return admin({}, async (db) => {
    const { data } = await db.from("profiles").select("email").eq("id", userId).single();
    if (!data) return bad;
    if (emailIsOn()) return (await sendPasswordReset(data.email)) === "sent" ? { ok: true } : no("We couldn't send the email. Try again in a minute.");
    // Without our own email service, only the student's browser can start a reset (the link must open where it was asked for).
    return no("Email isn't set up yet. Ask the student to use “Forgot password” on the login page.");
  });
}

/** Emails everyone who registered but hasn't paid. Anyone reminded in the last 24 hours is left out. */
export async function remindUnpaid(): Promise<Result<{ sent: number; skipped: number; failed: number }>> {
  return admin({ sent: 0, skipped: 0, failed: 0 }, async (db, me) => {
    if (!emailIsOn()) return no("Email isn't set up yet, so nothing was sent.");
    const [rows, { price, accessMonths, paymentAccounts }, recent] = await Promise.all([
      listStudents(), getSettings(),
      db.from("audit_log").select("entity_id").eq("action", "student.payment_reminder").gte("created_at", new Date(Date.now() - 86_400_000).toISOString()).order("created_at", { ascending: false }).limit(1000),
    ]);
    if (recent.error) return failed(recent.error, "We couldn't check who was already reminded, so nothing was sent. Try again.");
    if (!paymentAccounts.length) return no("Add a payment account in Settings first, so students know where to pay.");
    const unpaid = rows.filter((r) => r.unpaid).map((r) => r.student);
    if (!unpaid.length) return no("Everyone who registered has sent a payment.");
    const reminded = new Set(recent.data.map((r) => r.entity_id));
    const due = unpaid.filter((s) => !reminded.has(s.id));
    let sent = 0;
    for (let i = 0; i < due.length; i += 100) {
      const group = due.slice(i, i + 100);
      if ((await sendPayReminders(group.map((s) => ({ email: s.email, name: s.fullName })), { price, months: accessMonths, accounts: paymentAccounts })) !== "sent") break;
      sent += group.length;
      const { error } = await db.from("audit_log").insert(group.map((s) => ({ actor_id: me, action: "student.payment_reminder", entity: "profile", entity_id: s.id, before: null, after: { name: s.fullName } })));
      if (error) console.error("audit log failed: student.payment_reminder", error.message);
    }
    if (due.length && !sent) return no("We couldn't send the emails. Try again in a minute.");
    return { ok: true, sent, skipped: unpaid.length - due.length, failed: due.length - sent };
  });
}

/** Emails students about the books: everyone in `offerAudience`. */
export async function emailBooks(): Promise<Result<{ sent: number; failed: number }>> {
  return admin({ sent: 0, failed: 0 }, async (db, me) => {
    if (!emailIsOn()) return no("Email isn't set up yet, so nothing was sent.");
    const settings = await getSettings();
    if (!settings.bookPack.open) return no("Book orders are closed. Open them in Settings first.");
    const { due } = await offerAudience();
    if (!due.length) return no("There's nobody to email right now.");
    let sent = 0;
    for (let i = 0; i < due.length; i += 100) {
      const group = due.slice(i, i + 100);
      if ((await sendBooksOffer(group.map((s) => ({ id: s.id, email: s.email, name: s.fullName })), settings)) !== "sent") break;
      sent += group.length;
      const { error } = await db.from("audit_log").insert(group.map((s) => ({ actor_id: me, action: OFFER_SENT, entity: "profile", entity_id: s.id, before: null, after: { name: s.fullName } })));
      // Without this record the same people could be emailed twice, so stop here.
      if (error) { console.error("audit log failed:", OFFER_SENT, error.message); break; }
    }
    if (!sent) return no("We couldn't send the emails. Try again in a minute.");
    return { ok: true, sent, failed: due.length - sent };
  });
}
/** Sends the books email to the admin who asked, and nobody else. */
export async function emailBooksTest(): Promise<Result<{ to: string }>> {
  const { profile } = await requireAccount("admin");
  if (isMock) return { ok: true, to: profile.email };
  if (!emailIsOn()) return no("Email isn't set up yet, so nothing was sent.");
  if ((await sendBooksOffer([{ id: profile.id, email: profile.email, name: profile.fullName }], await getSettings())) !== "sent") return no("We couldn't send the test. Try again in a minute.");
  return { ok: true, to: profile.email };
}

export async function signOutStudentDevice(sessionRow: string): Promise<Result> {
  return admin({}, async (db, me) => {
    if (!id.safeParse(sessionRow).success) return bad;
    const { data, error } = await createAdminClient().from("user_sessions").update({ revoked_at: new Date().toISOString() })
      .eq("id", sessionRow).is("revoked_at", null).select("user_id, device_label, profiles(full_name)").maybeSingle();
    if (error) return failed(error);
    if (data) await log(db, me, "student.device", "profile", data.user_id, { name: (data.profiles as unknown as { full_name: string }).full_name, device: data.device_label }, null);
    return { ok: true };
  });
}

/* ---------------- referral codes ---------------- */
const referral = z.object({
  id: id.optional(),
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/, "Use 3 to 20 letters and numbers, with no spaces."),
  ambassadorName: z.string().trim().min(2, "Enter the ambassador's name.").max(80, "That name is too long."),
  commission: z.number({ error: "Enter the commission in rupees." }).int("Use whole rupees.").min(0, "Commission can't be negative.").max(100_000, "That commission is too high."),
  active: z.boolean(),
});
export async function saveReferral(input: { id?: string; code: string; ambassadorName: string; commission: number; active: boolean }): Promise<Result<{ id: string }>> {
  const p = referral.safeParse(isMock ? { ...input, id: undefined } : input);
  if (!p.success) return firstIssue(p.error);
  const v = p.data;
  return admin({ id: input.id ?? randomUUID() }, async (db, me) => {
    const row = { code: v.code, ambassador_name: v.ambassadorName, commission: v.commission, active: v.active };
    const { data, error } = await (v.id ? db.from("referral_codes").update(row).eq("id", v.id) : db.from("referral_codes").insert(row)).select("id").single();
    if (error?.code === "23505") return no(`${v.code} already exists. Choose another code.`, "code");
    if (error) return failed(error);
    await log(db, me, v.id ? "referral.update" : "referral.create", "referral_code", data.id, null, row);
    return { ok: true, id: data.id };
  });
}

/** Only unused codes can be deleted, so sign-ups and commission never disappear. */
export async function deleteReferral(codeId: string): Promise<Result> {
  return admin({}, async (db, me) => {
    const { count, error: countError } = await db.from("profiles").select("id", { count: "exact", head: true }).eq("referral_code_id", codeId);
    if (countError) return failed(countError);
    if (count) return no("Students have used this code. Turn it off instead, so its sign-ups stay on record.");
    const { data, error } = await db.from("referral_codes").delete().eq("id", codeId).select("code").maybeSingle();
    if (error) return failed(error);
    if (data) await log(db, me, "referral.delete", "referral_code", codeId, { code: data.code }, null);
    return { ok: true };
  });
}

/* ---------------- settings and admins ---------------- */
const whole = (label: string, min: number, max: number) =>
  z.number({ error: `Enter ${label}.` }).int(`Use a whole number for ${label}.`).min(min, `${label[0].toUpperCase()}${label.slice(1)} must be at least ${min}.`).max(max, `${label[0].toUpperCase()}${label.slice(1)} can't be over ${max}.`);
const day = z.iso.date("Enter a valid date.").nullable();
const template = z.object({ subject: z.string().trim().min(3, "Emails need a subject.").max(150), body: z.string().trim().min(10, "Emails need a message.").max(4000) });
const settingsSchema = z.object({
  price: whole("the price", 1, 1_000_000),
  bookPack: z.object({ price: whole("the book price", 1, 1_000_000), fullPrice: whole("the full book price", 1, 1_000_000), open: z.boolean() })
    .refine((b) => b.price <= b.fullPrice, "The book price can't be higher than its full price."),
  bookPrices: z.object({ maths: whole("the Maths textbook price", 1, 1_000_000), english: whole("the English textbook price", 1, 1_000_000), mock: whole("the mock test price", 1, 1_000_000) }),
  accessMonths: whole("the access period", 1, 36),
  maxDevices: whole("the number of devices", 1, 10),
  refundText: z.string().trim().min(5, "Write the refund policy.").max(500),
  paymentAccounts: z.array(z.object({
    method: z.enum(["JazzCash", "Easypaisa", "Bank transfer"]), title: z.string().trim().min(2, "Every payment account needs a title.").max(100),
    number: z.string().trim().min(5, "Every payment account needs a number.").max(60),
  })).max(3),
  predictorBand: whole("the band width", 0, 180),
  roundDates: z.object({ 1: day, 2: day, 3: day }),
  testDefaults: z.object({
    minutes: whole("the duration", 1, 600), maths: whole("the Maths count", 0, 200), english: whole("the English count", 0, 200),
    correct: whole("the marks for correct", 1, 100), wrong: whole("the marks for wrong", -100, 0), skipped: whole("the marks for skipped", -100, 100),
  }),
  emailTemplates: z.object({ approval: template, rejection: template }),
}).partial();

export async function saveSettings(input: Partial<Settings>): Promise<Result<{ changed: number }>> {
  const p = settingsSchema.safeParse(input);
  if (!p.success) return no(p.error.issues[0].message);
  return admin({ changed: Object.keys(p.data).length }, async (db, me) => {
    const now = await getSettings();
    const changed = (Object.keys(p.data) as (keyof Settings)[]).filter((k) => JSON.stringify(p.data[k]) !== JSON.stringify(now[k]));
    if (!changed.length) return { ok: true, changed: 0 };
    const { error } = await db.from("settings").upsert(changed.map((k) => ({
      key: settingKeys[k].key, value: p.data[k], is_public: settingKeys[k].isPublic, updated_at: new Date().toISOString(),
    })));
    if (error) return failed(error);
    const pick = (from: Partial<Settings>) => Object.fromEntries(changed.map((k) => [settingKeys[k].key, from[k]]));
    await log(db, me, "settings.update", "settings", changed.map((k) => settingKeys[k].key).join(", "), pick(now), pick(p.data as Partial<Settings>));
    return { ok: true, changed: changed.length };
  });
}

export async function setAdmin(email: string, on: boolean): Promise<Result> {
  if (!z.email().safeParse(email.trim()).success) return no("Enter a valid email.");
  return admin({}, (db) => rpc(db, "set_admin", { p_email: email, p_on: on }));
}

/* ---------------- topics ---------------- */
const topicSchema = z.object({
  id: id.optional(), subject: z.enum(["maths", "english"]), area: z.string().trim().min(1, "Enter an area, such as Algebra.").max(80),
  name: z.string().trim().min(2, "Give the topic a name.").max(100), description: z.string().trim().max(300, "Keep the description under 300 characters."),
});
export async function saveTopic(input: { id?: string; subject: Topic["subject"]; area: string; name: string; description: string }): Promise<Result<{ topic: Topic }>> {
  const p = topicSchema.safeParse(isMock ? { ...input, id: undefined } : input);
  if (!p.success) return firstIssue(p.error);
  const v = p.data;
  return admin({ topic: { ...v, id: input.id ?? randomUUID(), order: 999 } }, async (db, me) => {
    const { data: subject, error: noSubject } = await db.from("subjects").select("id").eq("key", v.subject).single();
    if (noSubject) return failed(noSubject);
    if (v.id) {
      const { count } = await db.from("questions").select("id", { count: "exact", head: true }).eq("topic_id", v.id).neq("subject_id", subject.id);
      if (count) return no("This topic has questions, so its subject can't change.", "subject");
    }
    const row = { subject_id: subject.id, area: v.area, name: v.name, description: v.description };
    const { data: last } = await db.from("topics").select("order").order("order", { ascending: false }).limit(1).maybeSingle();
    const slug = `${v.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40)}-${randomUUID().slice(0, 4)}`;
    const { data, error } = await (v.id ? db.from("topics").update(row).eq("id", v.id) : db.from("topics").insert({ ...row, slug, order: (last?.order ?? 0) + 1 })).select("id, order").single();
    if (error) return failed(error);
    await log(db, me, v.id ? "topic.edit" : "topic.create", "topic", data.id, null, { name: v.name, area: v.area });
    return { ok: true, topic: { id: data.id, order: data.order, subject: v.subject, area: v.area, name: v.name, description: v.description } };
  });
}

export async function swapTopics(a: { id: string; order: number }, b: { id: string; order: number }): Promise<Result> {
  return admin({}, async (db) => {
    const saved = await Promise.all([db.from("topics").update({ order: b.order }).eq("id", a.id), db.from("topics").update({ order: a.order }).eq("id", b.id)]);
    const error = saved.find((s) => s.error)?.error;
    return error ? failed(error) : { ok: true };
  });
}

/* ---------------- cut-offs ---------------- */
const cutoffSchema = z.object({
  program: z.enum(programs as unknown as [string, ...string[]]), year: whole("the year", 2000, 2100), round: whole("the round", 1, 3),
  mathsCutoff: whole("the Maths cut-off", 0, 180), englishCutoff: whole("the English cut-off", 0, 180), totalCutoff: whole("the total cut-off", 1, 360),
  sourceUrl: z.union([z.literal(""), z.url({ protocol: /^https?$/, error: "The source must be a web link." })]),
});
export async function saveCutoff(input: Pick<Cutoff, "program" | "year" | "round" | "mathsCutoff" | "englishCutoff" | "totalCutoff" | "sourceUrl">): Promise<Result<{ id: string }>> {
  const p = cutoffSchema.safeParse(input);
  if (!p.success) return firstIssue(p.error);
  const v = p.data;
  return admin({ id: randomUUID() }, async (db, me) => {
    const { data, error } = await db.from("cutoffs").insert({
      program: v.program, year: v.year, round: v.round, maths_cutoff: v.mathsCutoff, english_cutoff: v.englishCutoff, total_cutoff: v.totalCutoff, source_url: v.sourceUrl || null,
    }).select("id").single();
    if (error?.code === "23505") return no(`${v.program} ${v.year} round ${v.round} is already in the list. Delete it first to correct it.`);
    if (error) return failed(error);
    await log(db, me, "cutoff.create", "cutoff", data.id, null, v);
    return { ok: true, id: data.id };
  });
}
export async function setCurrentCutoff(cutoffId: string, on: boolean): Promise<Result> {
  return admin({}, (db) => rpc(db, "set_current_cutoff", { p_id: cutoffId, p_on: on }));
}
export async function deleteCutoff(cutoffId: string): Promise<Result> {
  return admin({}, async (db, me) => {
    const { data, error } = await db.from("cutoffs").delete().eq("id", cutoffId).select("program, year, round, total_cutoff").maybeSingle();
    if (error) return failed(error);
    await log(db, me, "cutoff.delete", "cutoff", cutoffId, data, null);
    return { ok: true };
  });
}

/* ---------------- announcements ---------------- */
const announcement = z.object({ text: z.string().trim().min(3, "Write the announcement.").max(500, "Keep it under 500 characters."), type: z.enum(["info", "warning"]), from: z.iso.date("Choose a start date."), to: z.iso.date("Choose an end date.") })
  .refine((v) => v.to >= v.from, { message: "The end date can't be before the start date.", path: ["to"] });
/** Dates are whole days in Pakistan time, and the last day is included. */
export async function saveAnnouncement(input: { text: string; type: Announcement["type"]; from: string; to: string }): Promise<Result<{ item: Announcement }>> {
  const p = announcement.safeParse(input);
  if (!p.success) return firstIssue(p.error);
  const v = { text: p.data.text, type: p.data.type, activeFrom: new Date(`${p.data.from}T00:00:00+05:00`).toISOString(), activeTo: new Date(`${p.data.to}T23:59:59+05:00`).toISOString() };
  return admin({ item: { id: randomUUID(), ...v } }, async (db, me) => {
    const { data, error } = await db.from("announcements").insert({ text: v.text, type: v.type, active_from: v.activeFrom, active_to: v.activeTo }).select("id").single();
    if (error) return failed(error);
    await log(db, me, "announcement.create", "announcement", data.id, null, { text: v.text });
    return { ok: true, item: { id: data.id, ...v } };
  });
}
export async function deleteAnnouncement(itemId: string): Promise<Result> {
  return admin({}, async (db, me) => {
    const { data, error } = await db.from("announcements").delete().eq("id", itemId).select("text").maybeSingle();
    if (error) return failed(error);
    await log(db, me, "announcement.delete", "announcement", itemId, data, null);
    return { ok: true };
  });
}

/* ---------------- reports and feedback ---------------- */
export async function resolveFlags(questionId: string, status: "fixed" | "no_change", reply: string): Promise<Result> {
  if (!reply.trim()) return no("Write a short reply so students know why.");
  return admin({}, (db) => rpc(db, "resolve_flags", { p_question_id: questionId, p_status: status, p_reply: reply.trim() }));
}
/** Hides the question from new attempts and marks its reports as being looked at. */
export async function unpublishFlagged(questionId: string): Promise<Result> {
  return admin({}, async (db) => {
    const hidden = await rpc(db, "set_question_status", { p_ids: [questionId], p_status: "draft" });
    return hidden.ok ? rpc(db, "resolve_flags", { p_question_id: questionId, p_status: "under_review", p_reply: null }) : hidden;
  });
}
export async function rescoreQuestion(questionId: string): Promise<Result<{ attempts: number; changed: number }>> {
  return admin({ attempts: 0, changed: 0 }, async (db) => {
    const { data, error } = await db.rpc("rescore_question", { p_question_id: questionId });
    return error ? failed(error, "Re-scoring didn't finish, and no scores changed. Try again.") : { ok: true, attempts: data.attempts, changed: data.changed };
  });
}
export async function answerFeedback(feedbackId: string, status: FeedbackStatus, reply: string | null): Promise<Result> {
  if (reply !== null && (!reply.trim() || reply.length > 4000)) return no("Write a reply of up to 4,000 characters.");
  return admin({}, (db) => rpc(db, "answer_feedback", { p_id: feedbackId, p_status: status, p_reply: reply?.trim() ?? null }));
}

/* ---------------- mail ---------------- */
const contact = z.string().max(320).regex(/^[^\s@<>,;]+@[^\s@<>,;]+$/);
export async function markMailRead(email: string): Promise<Result> {
  return admin({}, async () => {
    if (!contact.safeParse(email).success) return bad;
    const { error } = await createAdminClient().from("support_mail").update({ read_at: new Date().toISOString() }).eq("contact_email", email).eq("direction", "in").is("read_at", null);
    return error ? failed(error) : { ok: true };
  });
}
/** Only answers people who wrote to us, so this can't be used to email just anyone. */
export async function replyToMail(email: string, body: string): Promise<Result<{ saved: boolean }>> {
  const text = body.trim();
  if (!text || text.length > 10_000) return no("Write a reply of up to 10,000 characters.");
  return admin<{ saved: boolean }>({ saved: true }, async (db, me) => {
    if (!contact.safeParse(email).success) return bad;
    if (!emailIsOn()) return no("Email isn't set up yet, so nothing was sent.");
    const { data, error } = await db.from("support_mail").select("subject, message_id, contact_name").eq("contact_email", email).eq("direction", "in").order("created_at", { ascending: false }).limit(10);
    if (error) return failed(error);
    if (!data.length) return bad;
    const subject = (/^re:/i.test(data[0].subject) ? data[0].subject : `Re: ${data[0].subject || "Your message to Shahkar Prep"}`).replace(/\s+/g, " ").slice(0, 500);
    let resendId: string;
    try {
      resendId = await sendReply(email, subject, text, data.flatMap((m) => (/^<[^<>\s]+>$/.test(m.message_id ?? "") ? [m.message_id as string] : [])).reverse());
    } catch (e) {
      console.error("reply not sent:", e);
      return no("We couldn't send your reply. Try again in a minute.");
    }
    const writer = createAdminClient();
    const [saved] = await Promise.all([
      writer.from("support_mail").insert({ resend_id: resendId, direction: "out", contact_email: email, contact_name: data[0].contact_name, subject, body: text, sent_by: me }),
      writer.from("support_mail").update({ read_at: new Date().toISOString() }).eq("contact_email", email).eq("direction", "in").is("read_at", null),
      log(db, me, "mail.reply", "support_mail", resendId, null, { to: email, subject }),
    ]);
    if (saved.error) console.error("reply sent but not saved:", saved.error.message);
    return { ok: true, saved: !saved.error };
  });
}
export async function mailAttachment(mailId: string, attachmentId: string): Promise<Result<{ url: string }>> {
  await requireAccount("admin");
  if (isMock || !id.safeParse(mailId).success) return bad;
  const { data, error } = await (await createClient()).from("support_mail").select("resend_id, attachments").eq("id", mailId).single();
  if (error) return failed(error, "We couldn't open that file.");
  if (!data.attachments.some((a: { id: string }) => a.id === attachmentId)) return bad;
  try {
    return { ok: true, url: await attachmentUrl(data.resend_id, attachmentId) };
  } catch (e) {
    console.error("attachment not opened:", e);
    return no("We couldn't open that file. Attachments are only kept for 30 days.");
  }
}

/* ---------------- questions ---------------- */
const text = (label: string, max: number) => z.string().trim().min(1, `${label} can't be empty.`).max(max, `${label} is too long.`);
const path = z.string().regex(/^[\w-]+\/[\w-]+\.webp$/).nullable();
const questionSchema = z.object({
  topicId: id, difficulty: z.enum(["easy", "medium", "hard"]), stem: text("The question", 5000), stemImagePath: path,
  options: z.array(text("Each option", 1000)).length(4), correctOption: z.enum(["A", "B", "C", "D"]), explanation: text("The explanation", 8000), explanationImagePath: path,
  methodTag: z.string().trim().max(60).nullable(), estTimeSeconds: whole("the estimated time", 5, 3600), tags: z.array(z.string().max(40)).max(20).optional(),
});
export type QuestionInput = z.infer<typeof questionSchema>;
const toRow = (q: QuestionInput) => ({
  topic_id: q.topicId, difficulty: q.difficulty, stem: q.stem, stem_image_path: q.stemImagePath, options: q.options.map((t, i) => ({ key: "ABCD"[i], text: t })),
  correct_option: q.correctOption, explanation: q.explanation, explanation_image_path: q.explanationImagePath, method_tag: q.methodTag || null, est_time_seconds: q.estTimeSeconds, tags: q.tags ?? [],
});

export async function saveQuestion(input: QuestionInput & { id?: string; passageId: string | null; status: QuestionStatus }): Promise<Result<{ id: string; code: string; version: number }>> {
  return admin({ id: input.id ?? "q-1", code: "Question", version: 1 }, async (db) => {
    const p = questionSchema.extend({ id: id.optional(), passageId: id.nullable(), status: z.enum(["draft", "published", "archived"]) }).safeParse(input);
    if (!p.success) return no(p.error.issues[0].message);
    const { data, error } = await db.rpc("save_question", { p: { ...toRow(p.data), id: p.data.id ?? null, passage_id: p.data.passageId, status: p.data.status } });
    return error ? failed(error) : { ok: true, id: data.id, code: data.code, version: data.version };
  });
}

export async function uploadQuestionImage(form: FormData): Promise<Result<{ path: string }>> {
  const file = form.get("image");
  if (!(file instanceof File) || !file.size) return no("Choose an image.");
  await requireAccount("admin");
  const image = await readImage(file, "image");
  if (!image.ok) return image;
  if (isMock) return { ok: true, path: "mock/image.webp" };
  const name = `questions/${randomUUID()}.webp`;
  const { error } = await (await createClient()).storage.from("question-media").upload(name, image.image, { contentType: "image/webp" });
  return error ? failed(error, "We couldn't upload that image. Try again.") : { ok: true, path: name };
}

export async function savePassage(input: { title: string; text: string }): Promise<Result<{ id: string }>> {
  const p = z.object({ title: text("The title", 200), text: text("The passage", 20_000) }).safeParse(input);
  if (!p.success) return firstIssue(p.error);
  return admin({ id: randomUUID() }, async (db, me) => {
    const { data, error } = await db.from("passages").insert(p.data).select("id").single();
    if (error) return failed(error);
    await log(db, me, "passage.create", "passage", data.id, null, { title: p.data.title });
    return { ok: true, id: data.id };
  });
}

export async function setQuestionStatus(ids: string[], status: QuestionStatus): Promise<Result> {
  return admin({}, (db) => (z.array(id).min(1).max(5000).safeParse(ids).success ? rpc(db, "set_question_status", { p_ids: ids, p_status: status }) : Promise.resolve(bad)));
}

export async function importQuestions(input: {
  fileName: string; total: number; errors: number; publish: boolean; passages: { ref: string; title: string; text: string }[]; rows: (QuestionInput & { passageRef: string | null })[];
}): Promise<Result> {
  return admin({}, async (db) => {
    const p = z.object({
      fileName: z.string().min(1).max(200), total: z.number().int().min(1), errors: z.number().int().min(0), publish: z.boolean(),
      passages: z.array(z.object({ ref: text("The passage reference", 100), title: text("The passage title", 200), text: text("The passage", 20_000) })),
      rows: z.array(questionSchema.extend({ passageRef: z.string().nullable() })).min(1, "There's nothing to import.").max(2000, "Import up to 2,000 questions at a time."),
    }).safeParse(input);
    if (!p.success) return no(p.error.issues[0].message);
    const v = p.data;
    return rpc(db, "import_questions", {
      p_file: v.fileName, p_total: v.total, p_errors: v.errors, p_publish: v.publish, p_passages: v.passages, p_rows: v.rows.map((r) => ({ ...toRow(r), passage_ref: r.passageRef })),
    });
  });
}
export async function setBatchStatus(batchId: string, status: "published" | "rolled_back"): Promise<Result> {
  return admin({}, (db) => rpc(db, "set_batch_status", { p_batch: batchId, p_status: status }));
}

/* ---------------- tests ---------------- */
const testSchema = z.object({
  id: id.optional(), name: z.string().trim().min(2, "Give the test a name.").max(120), description: z.string().trim().max(500), type: z.enum(["mock", "topical", "speed"]),
  minutes: whole("the duration", 1, 600), correct: whole("the marks for correct", 1, 100), wrong: whole("the marks for wrong", -100, 0), skipped: whole("the marks for skipped", -100, 100),
  status: z.enum(["draft", "published"]), visibleFrom: z.iso.date().nullable(), questionIds: z.array(id).max(300),
}).refine((t) => t.status === "draft" || t.questionIds.length > 0, "Add questions before you publish.");
export type TestInput = z.infer<typeof testSchema>;
export async function saveTest(input: TestInput): Promise<Result<{ id: string }>> {
  return admin({ id: input.id ?? "mock-1" }, async (db) => {
    const p = testSchema.safeParse(input);
    if (!p.success) return no(p.error.issues[0].message);
    const v = p.data;
    const { data, error } = await db.rpc("save_test", {
      p: {
        id: v.id ?? null, name: v.name, description: v.description, type: v.type, duration_seconds: v.minutes * 60, marks_correct: v.correct, marks_wrong: v.wrong,
        marks_skipped: v.skipped, status: v.status, visible_from: v.visibleFrom ? `${v.visibleFrom}T00:00:00+05:00` : null,
      },
      p_questions: v.questionIds,
    });
    return error ? failed(error) : { ok: true, id: data };
  });
}
