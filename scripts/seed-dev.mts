/**
 * Fills the empty DEV database with sample accounts, payments, questions and tests.
 *   node scripts/seed-dev.mts
 * Reads .env.netlify.dev, refuses any other project, and stops if there are already accounts. Logins go to ../dev-logins.txt.
 */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";

import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

// Lets plain Node follow the app's "@/..." imports and leave off ".ts".
registerHooks({
  resolve(name, context, next) {
    const own = context.parentURL && !context.parentURL.includes("/node_modules/");
    if (!name.startsWith("@/") && !(own && name.startsWith("."))) return next(name, context);
    const base = name.startsWith("@/") ? new URL(`../${name.slice(2)}`, import.meta.url) : new URL(name, context.parentURL);
    const file = [".ts", ".tsx", "/index.ts"].map((end) => new URL(base.href + end)).find((u) => existsSync(u));
    return next(file?.href ?? base.href, context);
  },
});
const { passages, questions, tests, topics } = await import("@/lib/data/sample");

const env = Object.fromEntries(
  readFileSync(".env.netlify.dev", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]),
);
const url = env.NEXT_PUBLIC_SUPABASE_URL;
if (url !== "https://jxwzbfqguawtdhbuckzx.supabase.co") throw new Error("This only runs on the dev database.");

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const db = createClient(url, env.SUPABASE_SECRET_KEY, options);
type Reply = { data: unknown; error: { message: string } | null };
const must = <T = unknown>(r: Reply) => {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
};
const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString();
if (must<unknown[]>(await db.from("profiles").select("id").limit(1)).length) throw new Error("There are already accounts here, so nothing was added.");

const password = `Dev-${randomBytes(6).toString("hex")}`;
const logins: string[] = [];
async function account(email: string, name: string, note: string, profile: Record<string, unknown> = {}) {
  const { user } = must<{ user: { id: string } }>(await db.auth.admin.createUser({
    email, password, email_confirm: true,
    user_metadata: { full_name: name, phone: "0300 1234567", city: "Karachi", institution: "Sample College", target_program: "BBA", target_round: "2" },
  }));
  if (Object.keys(profile).length) must(await db.from("profiles").update(profile).eq("id", user.id));
  logins.push(`${note.padEnd(30)} ${email}`);
  return { id: user.id, email, name };
}
async function signedIn(email: string) {
  const c = createClient(url, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, options);
  must(await c.auth.signInWithPassword({ email, password }));
  return c;
}
// Resend's own test inbox: emails to it count as delivered and never bounce.
const inbox = (label: string) => `delivered+${label}@resend.dev`;
const approved = { status: "approved", access_expires_at: inDays(180) };

const boss = await account("admin@dev.shahkar.test", "Dev Admin", "Admin", { role: "admin", status: "approved" });
const ayesha = await account(inbox("ayesha"), "Ayesha Khan", "Student with results", { ...approved, approved_at: inDays(-5) }); // long enough to be offered the books
await account(inbox("bilal"), "Bilal Ahmed", "Student, nothing done yet", { ...approved, approved_at: inDays(0) });
await account(inbox("hamza"), "Hamza Ali", "Registered, hasn't paid");
await account(inbox("sara"), "Sara Malik", "Registered, hasn't paid");
await account(inbox("zain"), "Zain Raza", "Registered, hasn't paid");
const maryam = await account(inbox("maryam"), "Maryam Siddiqui", "Paid, waiting for approval");
const usman = await account(inbox("usman"), "Usman Tariq", "Paid, waiting for approval");
const hira = await account(inbox("hira"), "Hira Shah", "Payment rejected");
await account(inbox("omar"), "Omar Farooq", "Access expired", { status: "approved", approved_at: inDays(-183), access_expires_at: inDays(-3) });

must(await db.from("settings").upsert([
  { key: "payment_accounts", value: [{ method: "JazzCash", title: "DEV - do not pay", number: "0300 0000000" }], is_public: true },
  { key: "price", value: 1000, is_public: true },
  { key: "round_dates", value: { 1: null, 2: "2027-03-21", 3: null }, is_public: true },
]));

async function pay(p: { id: string; name: string }) {
  const path = `${p.id}/receipt.png`;
  const picture = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><rect width="600" height="800" fill="#fff"/><g font-family="Arial" text-anchor="middle"><text x="300" y="300" font-size="42">SAMPLE RECEIPT</text><text x="300" y="380" font-size="30">${p.name}</text><text x="300" y="440" font-size="30">Rs 1,000</text></g></svg>`;
  must(await db.storage.from("payment-proofs").upload(path, await sharp(Buffer.from(picture)).png().toBuffer(), { contentType: "image/png" }));
  return must<{ id: string }>(await db.from("payments").insert({
    user_id: p.id, method: "JazzCash", transaction_id: `DEV${randomBytes(4).toString("hex")}`, amount: 1000, screenshot_path: path, screenshot_hash: path,
  }).select("id").single()).id;
}
await pay(maryam);
await pay(usman);
const cutOff = await pay(hira);

const admin = await signedIn(boss.email);
must(await admin.rpc("review_payment", { p_payment_id: cutOff, p_approve: false, p_reason: "The screenshot is cut off." }));

const topicId = new Map(must<{ id: string; name: string }[]>(await db.from("topics").select("id, name")).map((t) => [t.name, t.id]));
must(await admin.rpc("import_questions", {
  p_file: "sample-questions.xlsx", p_total: questions.length, p_errors: 0, p_publish: true,
  p_passages: passages.map((p) => ({ ref: p.id, title: p.title, text: p.text })),
  p_rows: questions.map((q) => ({
    topic_id: topicId.get(topics.find((t) => t.id === q.topicId)!.name), difficulty: q.difficulty, stem: q.stem, options: q.options, correct_option: q.correctOption,
    explanation: q.explanation, method_tag: q.methodTag, est_time_seconds: q.estTimeSeconds, tags: [], passage_ref: q.passageId,
  })),
}));
const saved = must<{ id: string; stem: string; correct_option: string }[]>(await db.from("questions").select("id, stem, correct_option"));
const real = (id: string) => saved.find((s) => s.stem === questions.find((q) => q.id === id)!.stem)!.id;
const make = async (name: string, type: string, minutes: number, list: string[]) => must<string>(await admin.rpc("save_test", {
  p: { id: null, name, description: "", type, duration_seconds: minutes * 60, marks_correct: 4, marks_wrong: 0, marks_skipped: 0, status: "published", visible_from: null },
  p_questions: [...new Set(list.map(real))],
}));
const mocks = tests.filter((t) => t.type === "mock");
const mock = await make("Mock Exam 1", "mock", 165, mocks[0].questionIds);
await make("Mock Exam 2", "mock", 165, mocks[1].questionIds);
await make("Speed Drill 1", "speed", 10, questions.filter((q) => q.subject === "maths").slice(0, 10).map((q) => q.id));

// Practice skips questions that are in a test, so it needs some of its own.
must(await admin.rpc("import_questions", {
  p_file: "sample-practice.xlsx", p_total: 10, p_errors: 0, p_publish: true, p_passages: [],
  p_rows: Array.from({ length: 10 }, (_, i) => i + 1).map((n) => ({
    topic_id: topicId.get("Linear functions"), difficulty: "easy", stem: `If $f(x) = ${n}x + 1$, what is $f(2)$?`,
    options: ["A", "B", "C", "D"].map((key, i) => ({ key, text: `$${2 * n + i}$` })), correct_option: "B",
    explanation: `$${n} \\times 2 + 1 = ${2 * n + 1}$.`, method_tag: null, est_time_seconds: 60, tags: [], passage_ref: null,
  })),
}));

must(await db.from("cutoffs").insert({ program: "BBA", year: 2026, round: 1, maths_cutoff: 100, english_cutoff: 100, total_cutoff: 220, is_current: true }));
must(await db.from("announcements").insert({ text: "This is the DEV site. Nothing here is real.", type: "info", active_from: inDays(-1), active_to: inDays(365) }));
must(await db.from("referral_codes").insert({ code: "DEVCODE", ambassador_name: "Sample Ambassador", commission: 100 }));

const me = await signedIn(ayesha.email);
const keys = new Map(saved.map((q) => [q.id, q.correct_option]));
for (const right of [40, 60]) {
  const id = must<string>(await me.rpc("start_attempt", { p_test_id: mock }));
  const { questions: qs } = must<{ questions: { id: string }[] }>(await me.rpc("get_attempt", { p_attempt_id: id }));
  must(await me.rpc("save_answers", {
    p_attempt_id: id,
    p_answers: qs.slice(0, 80).map((q, i) => ({ question_id: q.id, selected: i < right ? keys.get(q.id) : keys.get(q.id) === "A" ? "B" : "A", marked: i % 9 === 0, time_spent: 60 + i })),
  }));
  must(await me.rpc("submit_attempt", { p_attempt_id: id }));
}

writeFileSync("../dev-logins.txt", `DEV SITE ONLY. These accounts don't exist on the live site.\n\nPassword for all of them: ${password}\n\n${logins.join("\n")}\n`);
console.log("done:", logins.length, "accounts,", saved.length + 10, "questions, 3 tests");
