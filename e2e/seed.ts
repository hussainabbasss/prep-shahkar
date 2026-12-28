import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

import { questions, tests, topics, passages } from "@/lib/data/sample";
import { approved, createAccount, db, inDays, must, signedIn } from "./accounts";

const FILE = "e2e/.auth/ids.json";
export type Ids = {
  mock: string; mock2: string; drill: string; topic: string; question: string; student: string; studentPage: string; open: string; first: string; second: string; guest: string;
};
export const ids = () => JSON.parse(readFileSync(FILE, "utf8")) as Ids;
/** Turns "/app/mocks/:mock" into a real address. */
export const at = (path: string) => path.replace(/:(\w+)/g, (_, k: string) => ids()[k as keyof Ids]);

const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

function wipe() {
  execFileSync("docker", ["exec", "supabase_db_shahkar-prep", "psql", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-qc",
    `truncate public.attempts, public.attempt_answers, public.question_flags, public.feedback, public.rate_limits, public.payments, public.user_sessions,
       public.passages, public.import_batches, public.test_questions, public.cutoffs, public.announcements, public.question_versions, public.audit_log,
       public.notifications, public.support_mail, public.tests, public.questions, public.referral_codes, public.profiles cascade;
     delete from auth.users;
     delete from public.topics where slug not in (select slug from public.topics order by "order" limit 25);
     delete from public.settings where key not in ('access_months', 'max_devices', 'refund_text', 'price', 'predictor_band');`]);
}

/** Adds a payment with a real screenshot file, waiting for review. */
export async function addPayment(userId: string, amount = 1000) {
  const path = `${userId}/receipt.png`;
  must(await db.storage.from("payment-proofs").upload(path, png, { contentType: "image/png", upsert: true }));
  return must(await db.from("payments").insert({ user_id: userId, method: "JazzCash", transaction_id: `T${Date.now()}${Math.floor(Math.random() * 1e6)}`, amount, screenshot_path: path, screenshot_hash: path }).select("id").single())!.id as string;
}

/** Fills the database through the same functions the app uses, so seeding also tests them. */
export async function seed() {
  wipe();
  const people = {
    student: await createAccount("student", approved()),
    admin: await createAccount("admin", { role: "admin", status: "approved" }),
    pending: await createAccount("pending"),
    unpaid: await createAccount("unpaid"),
  };
  must(await db.from("settings").upsert([
    { key: "payment_accounts", value: [{ method: "JazzCash", title: "Shahkar Prep", number: "0300 0000000" }], is_public: true },
    { key: "round_dates", value: { 1: inDays(40).slice(0, 10), 2: null, 3: null }, is_public: true },
  ]));
  const admin = await signedIn(people.admin);

  const topicId = new Map((must(await db.from("topics").select("id, name")))!.map((t) => [t.name as string, t.id as string]));
  must(await admin.rpc("import_questions", {
    p_file: "seed.xlsx", p_total: questions.length, p_errors: 0, p_publish: true,
    p_passages: passages.map((p) => ({ ref: p.id, title: p.title, text: p.text })),
    p_rows: questions.map((q) => ({
      topic_id: topicId.get(topics.find((t) => t.id === q.topicId)!.name), difficulty: q.difficulty, stem: q.stem, options: q.options, correct_option: q.correctOption,
      explanation: q.explanation, method_tag: q.methodTag, est_time_seconds: q.estTimeSeconds, tags: [], passage_ref: q.passageId,
    })),
  }));
  const byStem = new Map(must(await db.from("questions").select("id, stem"))!.map((q) => [q.stem as string, q.id as string]));
  const real = (id: string) => byStem.get(questions.find((q) => q.id === id)!.stem)!;
  const make = async (name: string, type: string, minutes: number, list: string[]) =>
    must(await admin.rpc("save_test", { p: { id: null, name, description: "", type, duration_seconds: minutes * 60, marks_correct: 4, marks_wrong: 0, marks_skipped: 0, status: "published", visible_from: null }, p_questions: [...new Set(list.map(real))] })) as string;
  const mocks = tests.filter((t) => t.type === "mock");
  const mock = await make("Mock Exam 1", "mock", 165, mocks[0].questionIds);
  const mock2 = await make("Mock Exam 2", "mock", 165, mocks[1].questionIds);
  const drill = await make("Linear sprint", "speed", 10, questions.filter((q) => q.subject === "maths").slice(0, 10).map((q) => q.id));

  // Practice skips questions that are in a test, so it needs some of its own.
  must(await admin.rpc("import_questions", {
    p_file: "practice.xlsx", p_total: 3, p_errors: 0, p_publish: true, p_passages: [],
    p_rows: [1, 2, 3].map((n) => ({
      topic_id: topicId.get("Linear functions"), difficulty: "easy", stem: `If $f(x) = ${n}x + 1$, what is $f(2)$?`,
      options: ["A", "B", "C", "D"].map((key, i) => ({ key, text: `$${2 * n + i}$` })), correct_option: "B",
      explanation: `$${n} \\times 2 + 1 = ${2 * n + 1}$.`, method_tag: null, est_time_seconds: 60, tags: [], passage_ref: null,
    })),
  }));

  must(await db.from("cutoffs").insert({ program: "BBA", year: 2026, round: 1, maths_cutoff: 100, english_cutoff: 100, total_cutoff: 220, is_current: true }));
  must(await db.from("announcements").insert({ text: "A new mock is out.", type: "info", active_from: inDays(-1), active_to: inDays(5) }));
  must(await db.from("referral_codes").insert({ code: "SEEDED", ambassador_name: "Seed Person", commission: 100 }));
  await addPayment(people.pending.id);

  // Two finished attempts and one still open for the shared student.
  const me = await signedIn(people.student);
  const sit = async (testId: string, right: number) => {
    const id = must(await me.rpc("start_attempt", { p_test_id: testId })) as string;
    const { questions: qs } = must(await me.rpc("get_attempt", { p_attempt_id: id })) as { questions: { id: string }[] };
    const keys = new Map(must(await db.from("questions").select("id, correct_option"))!.map((q) => [q.id as string, q.correct_option as string]));
    must(await me.rpc("save_answers", { p_attempt_id: id, p_answers: qs.slice(0, 80).map((q, i) => ({ question_id: q.id, selected: i < right ? keys.get(q.id) : keys.get(q.id) === "A" ? "B" : "A", marked: i % 9 === 0, time_spent: 60 + i })) }));
    must(await me.rpc("submit_attempt", { p_attempt_id: id }));
    return id;
  };
  const first = await sit(mock, 40);
  const second = await sit(mock, 60);
  const open = must(await me.rpc("start_attempt", { p_test_id: mock2 })) as string;
  const question = [...byStem.values()][0];
  must(await me.rpc("report_question", { p_question_id: question, p_attempt_id: null, p_reason: "typo", p_comment: "Seeded report", p_option: null }));
  must(await me.rpc("send_feedback", { p_category: "bug", p_message: "Seeded feedback message", p_screenshot_path: null }));

  const { data: sold, error: orderError } = await db.from("book_orders").insert({
    email: "visitor@example.com", full_name: "Visitor Buyer", phone: "0300 1234567", address: "House 1, Street 2, Clifton", city: "Karachi", items: ["english"], price: 2500,
    method: "JazzCash", transaction_id: "SEEDBOOK1", screenshot_path: "shop/none.webp", screenshot_hash: "seed-book",
  }).select("id").single();
  if (orderError) throw new Error(orderError.message);
  const found: Ids = { mock, mock2, drill, topic: topicId.get("Linear functions") ?? [...topicId.values()][0], question, student: people.student.id, studentPage: people.student.id, open, first, second, guest: sold.id };
  writeFileSync(FILE, JSON.stringify(found));
  return people;
}
