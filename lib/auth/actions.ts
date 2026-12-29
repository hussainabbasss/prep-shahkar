"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { findReferralCode, getPrograms, getSettings } from "@/lib/data";
import { emailIsOn, sendPasswordReset, sendPayLink, sendReceived } from "@/lib/email";
import { allow, clientIp } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { detailsSchema, paymentSchema, registrationSchema, screenshotSchema, type ActionResult } from "@/lib/validation/account";
import { VISITOR_COOKIE, VISITOR_ID } from "@/lib/visits";
import { getAccount } from "./account";
import { MOCK_COOKIE, MOCK_PASSWORD, mockAccess } from "./mock";
import { isMock } from "./mock-flag";
import { hasPendingPayment } from "./pending-payment";
import { fail, readImage, savePayment, transactionUsed } from "./payment";
import { homeFor, mayOpen } from "./routes";

const firstIssue = (e: { issues: { path: PropertyKey[]; message: string }[] }) => fail(e.issues[0].message, String(e.issues[0].path[0] ?? "") || undefined);

const APP_PATH = /^\/(app|admin)(\/[\w\-/]*)?$/;

/** Mock mode only: signs in as a sample account without touching Supabase. */
export async function mockLogin(email: string, password: string, next?: string): Promise<{ ok: true; to: string } | { ok: false; message: string }> {
  if (!isMock) return { ok: false, message: "Mock mode is off." };
  const name = /^([a-z]+)@example\.com$/.exec(email.trim().toLowerCase())?.[1];
  const access = mockAccess(name);
  if (!access || password !== MOCK_PASSWORD) return { ok: false, message: "That email and password don't match. Try again or reset your password." };
  (await cookies()).set(MOCK_COOKIE, name!, { httpOnly: true, sameSite: "lax", path: "/" });
  return { ok: true, to: next && APP_PATH.test(next) && mayOpen(access, next) ? next : homeFor(access) };
}

/** Creates the account only. The student pays on /pay, straight away or later. */
export async function registerStudent(form: FormData): Promise<{ ok: true; emailed: boolean } | Extract<ActionResult, { ok: false }>> {
  const raw = Object.fromEntries(form);
  const parsed = registrationSchema.safeParse({ ...raw, terms: raw.terms === "true", refunds: raw.refunds === "true", affiliation: raw.affiliation === "true" });
  if (!parsed.success) return firstIssue(parsed.error);
  const v = parsed.data;
  if (!(await getPrograms()).includes(v.program)) return fail("Choose the program you're aiming for.", "program");
  if (v.referral && !(await findReferralCode(v.referral))) return fail("We don't recognise that code. Check it, or leave this empty.", "referral");

  if (isMock) return { ok: true, emailed: false }; // checked, but not saved
  const { paymentAccounts, price, accessMonths } = await getSettings();
  if (!paymentAccounts.length) return fail("Registration isn't open yet. Please check back soon.");
  if (!(await allow(`register:${await clientIp()}`, 30, 3600))) return fail("Too many registrations from this connection. Try again in an hour.");

  const admin = createAdminClient();
  // Confirmed straight away: an admin checks every payment before the account can do anything.
  const { data, error } = await admin.auth.admin.createUser({
    email: v.email,
    password: v.password,
    email_confirm: true,
    user_metadata: {
      full_name: v.fullName, phone: v.phone, city: v.city, institution: v.institution,
      target_program: v.program, target_round: v.round, referral_code: v.referral ?? "",
    },
  });
  if (error) {
    if (error.code === "email_exists") return fail("This email is already registered. Log in instead.", "email");
    if (error.code === "weak_password") return fail("That password is too easy to guess. Try a longer one.", "password");
    console.error("registration failed:", error.code, error.message);
    return fail("We couldn't create your account. Try again in a minute.");
  }
  const [email] = await Promise.all([sendPayLink(v.email, v.fullName, { price, months: accessMonths, accounts: paymentAccounts }), linkVisitor(admin, data.user.id)]);
  return { ok: true, emailed: email === "sent" };
}

/** Ties this browser's earlier visits to the new account, for the conversion rate on the admin dashboard. */
async function linkVisitor(admin: ReturnType<typeof createAdminClient>, userId: string) {
  const visitor = (await cookies()).get(VISITOR_COOKIE)?.value;
  if (!visitor || !VISITOR_ID.test(visitor)) return;
  const { error } = await admin.from("site_visitors").update({ user_id: userId }).eq("id", visitor).is("user_id", null);
  if (error) console.error("visitor not linked:", error.message);
}

/** For new students (first payment), rejected students (corrected payment) and expired students (renewal). */
export async function sendPayment(form: FormData): Promise<ActionResult> {
  const account = await getAccount();
  if (!account) return fail("Log in again to continue.");
  const first = account.home === "/pending";
  if (!first && account.home !== "/resubmit" && account.home !== "/expired") return fail("This account doesn't need a payment.");
  if (first && (await hasPendingPayment(account.profile.id))) return fail("We already have your payment and we're checking it now.");
  const parsed = paymentSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return firstIssue(parsed.error);
  const file = screenshotSchema.safeParse(form.get("screenshot"));
  if (!file.success) return fail(file.error.issues[0].message, "screenshot");

  if (isMock) {
    (await cookies()).set(MOCK_COOKIE, "pending", { httpOnly: true, sameSite: "lax", path: "/" });
    return { ok: true };
  }
  if (!(await allow(`pay:${account.profile.id}`, 10, 3600))) return fail("Too many tries. Wait an hour, or contact us.");

  const admin = createAdminClient();
  const used = await transactionUsed(admin, parsed.data.transactionId);
  if (used) return used;
  const shot = await readImage(file.data);
  if (!shot.ok) return shot;
  const saved = await savePayment(admin, account.profile.id, parsed.data, shot);
  if (!saved.ok) return saved;
  const { error } = await admin.from("profiles").update({ status: "pending" }).eq("id", account.profile.id).neq("status", "suspended");
  if (error) return fail("Your payment was saved, but we couldn't update your account. Contact us.");
  if (first) await sendReceived(account.profile.email, account.profile.fullName, (await getSettings()).price);
  return { ok: true };
}

function deviceLabel(ua: string) {
  const browser = /Edg/.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Firefox|FxiOS/.test(ua) ? "Firefox" : /Safari/.test(ua) ? "Safari" : "Browser";
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "unknown device";
  return `${browser} on ${os}`;
}

/** Runs right after the browser signs in: registers the device, signs out the extra one, says where to go. */
export async function finishLogin(next?: string): Promise<{ ok: true; to: string } | { ok: false; message: string }> {
  const account = await getAccount();
  if (!account) return { ok: false, message: "We couldn't open your account. Try again." };
  const admin = createAdminClient();
  const h = await headers();
  const id = account.profile.id;
  const { error } = await admin.from("user_sessions").upsert(
    { user_id: id, session_id: account.sessionId, device_label: deviceLabel(h.get("user-agent") ?? ""), ip: h.get("x-forwarded-for")?.split(",")[0].trim() || null },
    { onConflict: "session_id", ignoreDuplicates: true },
  );
  if (error) {
    console.error("device registration failed:", error.message);
    return { ok: false, message: "We couldn't log you in. Try again in a minute." };
  }
  const [{ data: setting }, { data: active }] = await Promise.all([
    admin.from("settings").select("value").eq("key", "max_devices").maybeSingle(),
    admin.from("user_sessions").select("id, session_id").eq("user_id", id).is("revoked_at", null).order("last_seen_at", { ascending: false }),
    admin.from("profiles").update({ last_login_at: new Date().toISOString() }).eq("id", id),
  ]);
  const others = (active ?? []).filter((s) => s.session_id !== account.sessionId);
  const extra = others.slice(Math.max(0, Number(setting?.value ?? 2) - 1)).map((s) => s.id);
  if (extra.length) await admin.from("user_sessions").update({ revoked_at: new Date().toISOString() }).in("id", extra);

  const p = account.profile;
  const access = { role: p.role, status: p.status, access_expires_at: p.accessExpiresAt };
  const wanted = next && APP_PATH.test(next) && mayOpen(access, next) ? next : account.home;
  return { ok: true, to: wanted };
}

export async function logOut() {
  if (isMock) {
    (await cookies()).delete(MOCK_COOKIE);
    redirect("/login");
  }
  const account = await getAccount();
  if (account) {
    await createAdminClient().from("user_sessions").update({ revoked_at: new Date().toISOString() }).eq("session_id", account.sessionId);
  }
  await (await createClient()).auth.signOut({ scope: "local" });
  redirect("/login");
}

/** After a password reset: every device has to log in again. */
export async function logOutEverywhere(): Promise<ActionResult> {
  if (isMock) {
    (await cookies()).delete(MOCK_COOKIE);
    return { ok: true };
  }
  const account = await getAccount();
  if (!account) return fail("Your reset link has expired.");
  await createAdminClient().from("user_sessions").update({ revoked_at: new Date().toISOString() }).eq("user_id", account.profile.id).is("revoked_at", null);
  await (await createClient()).auth.signOut({ scope: "global" });
  return { ok: true };
}

export async function updateDetails(form: FormData): Promise<ActionResult> {
  const account = await getAccount();
  if (!account) return fail("Log in again to continue.");
  const parsed = detailsSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return firstIssue(parsed.error);
  const v = parsed.data;
  if (!(await getPrograms()).includes(v.program)) return fail("Choose the program you're aiming for.", "program");
  if (isMock) return { ok: true };
  const { error } = await (await createClient()).from("profiles")
    .update({ full_name: v.fullName, phone: v.phone, city: v.city, target_program: v.program, target_round: Number(v.round) })
    .eq("id", account.profile.id);
  if (error) return fail("We couldn't save your changes. Try again.");
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function signOutDevice(id: string): Promise<ActionResult> {
  const account = await getAccount();
  if (!account) return fail("Log in again to continue.");
  if (isMock) return { ok: true };
  const { data, error } = await createAdminClient().from("user_sessions").update({ revoked_at: new Date().toISOString() })
    .eq("id", id).eq("user_id", account.profile.id).neq("session_id", account.sessionId).select("id");
  return error || !data.length ? fail("We couldn't sign out that device. Refresh and try again.") : { ok: true };
}

/**
 * Emails a reset link if we send our own email. Otherwise the browser asks Supabase to send it ("supabase").
 * Never says whether the address has an account.
 */
export async function requestPasswordReset(email: string): Promise<{ ok: true; via: "email" | "supabase" } | { ok: false; message: string }> {
  if (isMock) return { ok: true, via: "email" };
  const address = String(email).trim().toLowerCase();
  if (!(await allow(`reset-ip:${await clientIp()}`, 20, 3600)) || !(await allow(`reset:${address}`, 4, 3600))) {
    return { ok: false, message: "Too many requests. Wait an hour and try again." };
  }
  if (!emailIsOn()) return { ok: true, via: "supabase" };
  await sendPasswordReset(address);
  return { ok: true, via: "email" };
}
