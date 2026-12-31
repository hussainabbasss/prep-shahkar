import "server-only";

import { cache } from "react";

import { requireAccount } from "@/lib/auth/account";
import { bookIds, isPack, orderUpdate, soldAt } from "@/lib/books";
import { mediaUrls } from "@/lib/media";
import { programs } from "@/lib/programs";
import { predict } from "@/lib/scoring";
import { defaultSettings, settingKeys } from "@/lib/settings";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type {
  AccountStatus, Announcement, Attempt, AttemptAnswer, AuditEntry, BookOrder, Cutoff, Feedback, FlagStatus, ImportBatch, MailThread, Notification, OptionKey,
  Passage, Payment, PracticeQuestion, Profile, PublicQuestion, Question, QuestionFlag, ReferralCode, Settings, SubjectKey, Test, Topic,
} from "@/lib/types";

/* eslint-disable @typescript-eslint/no-explicit-any -- database rows are mapped to typed objects right here */
type Row = Record<string, any>;

/** The same functions as mock.ts, answered by Supabase as the signed-in user, so Row Level Security applies. */

async function rpc<T = any>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await (await createClient()).rpc(name, args);
  if (error) throw new Error(`${name}: ${error.message}`);
  return data as T;
}
/** Reads every row, 1,000 at a time (the API's limit per request). */
async function all(query: (from: number, to: number) => PromiseLike<{ data: Row[] | null; error: { message: string } | null }>) {
  const rows: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await query(from, from + 999);
    if (error) throw new Error(error.message);
    rows.push(...data!);
    if (data!.length < 1000) return rows;
  }
}
const isUuid = (id: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);

/* ---------------- rows to objects ---------------- */
const toTest = (t: Row, questionIds: string[] = []): Test => ({
  id: t.id, name: t.name, type: t.type, description: t.description, durationSeconds: t.duration_seconds, sections: t.sections,
  marksCorrect: t.marks_correct, marksWrong: t.marks_wrong, marksSkipped: t.marks_skipped, instantFeedback: t.instant_feedback,
  status: t.status, questionCount: t.sections.reduce((n: number, s: Row) => n + s.count, 0), questionIds, visibleFrom: t.visible_from,
});
const toAnswer = (q: Row): AttemptAnswer => ({ questionId: q.id, selected: q.selected_option, marked: q.marked_for_review, timeSpentSeconds: q.time_spent_seconds });
const toAttempt = (a: Row, answers: AttemptAnswer[] = []): Attempt => ({
  id: a.id, userId: a.user_id, testId: a.test_id, attemptNumber: a.attempt_number, type: a.type, status: a.status, startedAt: a.started_at,
  deadlineAt: a.deadline_at, submittedAt: a.submitted_at, scoreTotal: a.score_total, maxTotal: a.max_total ?? 0, sectionScores: a.score_by_section ?? [],
  correctCount: a.correct_count, wrongCount: a.wrong_count, skippedCount: a.skipped_count,
  timeUsedSeconds: Math.max(0, Math.round((new Date(a.submitted_at ?? Date.now()).getTime() - new Date(a.started_at).getTime()) / 1000)), answers,
});
const toPublic = (q: Row, urls: Map<string, string>): PublicQuestion => ({
  id: q.id, code: q.code, subject: q.subject, topicId: q.topic_id, passageId: q.passage_id, difficulty: q.difficulty, stem: q.stem,
  stemImage: urls.get(q.stem_image_path), options: q.options, estTimeSeconds: q.est_time_seconds,
});
const toReviewed = (q: Row, urls: Map<string, string>): Question => ({
  ...toPublic(q, urls), correctOption: q.correct_option, explanation: q.explanation, explanationImage: urls.get(q.explanation_image_path),
  methodTag: null, status: "published", version: 1, timesAnswered: 0, percentCorrect: 0, openFlags: 0, updatedAt: "",
});
const toCutoff = (c: Row): Cutoff => ({
  id: c.id, program: c.program, round: c.round, year: c.year, mathsCutoff: c.maths_cutoff, englishCutoff: c.english_cutoff, totalCutoff: c.total_cutoff,
  mathsMax: c.maths_max, englishMax: c.english_max, totalMax: c.total_max, sourceUrl: c.source_url ?? "", isCurrent: c.is_current,
});
const toAnnouncement = (a: Row): Announcement => ({ id: a.id, text: a.text, type: a.type, activeFrom: a.active_from, activeTo: a.active_to });
const statusOf = (p: Row): AccountStatus =>
  p.role !== "admin" && p.status === "approved" && !(p.access_expires_at && new Date(p.access_expires_at) > new Date()) ? "expired" : p.status;
const toProfile = (p: Row): Profile => ({
  id: p.id, fullName: p.full_name, email: p.email, phone: p.phone, city: p.city, institution: p.institution, targetProgram: p.target_program,
  targetRound: p.target_round, role: p.role, status: statusOf(p), accessExpiresAt: p.access_expires_at, referralCode: p.referral_codes?.code ?? null,
  approvedAt: p.approved_at, lastLoginAt: p.last_login_at, createdAt: p.created_at,
});
const toFlag = (f: Row): QuestionFlag => ({
  id: f.id, questionId: f.question_id, attemptId: f.attempt_id, userId: f.user_id, reason: f.reason, comment: f.comment, suggestedOption: f.suggested_option,
  status: f.status, adminReply: f.admin_reply, createdAt: f.created_at,
});
const toPassage = (p: Row): Passage => ({ id: p.id, title: p.title, text: p.text });
const toReferral = (r: Row): ReferralCode => ({
  id: r.id, code: r.code, ambassadorName: r.ambassador_name, commission: r.commission, active: r.active, registered: r.registered, signups: r.signups, revenue: r.revenue,
});
const imagePaths = (qs: Row[]) => qs.flatMap((q) => [q.stem_image_path, q.explanation_image_path]);

/* ======================= shared ======================= */
export const getSettings = cache(async (): Promise<Settings> => {
  const { data, error } = await (await createClient()).from("settings").select("key, value");
  if (error) throw new Error(error.message);
  const saved = new Map(data.map((r) => [r.key, r.value]));
  return Object.fromEntries(Object.entries(settingKeys).map(([k, { key }]) => [k, saved.get(key) ?? defaultSettings[k as keyof Settings]])) as unknown as Settings;
});
export async function getPrograms() {
  return [...programs];
}
export const getTopics = cache(async (): Promise<Topic[]> => {
  const { data, error } = await (await createClient()).from("topics").select("*, subjects(key)").order("order");
  if (error) throw new Error(error.message);
  return data.map((t: Row) => ({ id: t.id, subject: t.subjects.key, area: t.area, name: t.name, description: t.description, order: t.order }));
});
async function currentCutoff(program: string) {
  const { data, error } = await (await createClient()).from("cutoffs").select("*").eq("program", program).eq("is_current", true).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toCutoff(data) : undefined;
}

/* ======================= student ======================= */
type Mine = { attempt: Attempt; test: Test; answered: number; total: number };
const myAttempts = cache(async (): Promise<Mine[]> =>
  (await rpc<Row[]>("my_attempts")).map((a) => ({ attempt: toAttempt(a), test: toTest(a.test), answered: a.answered, total: a.total })));
type TopicStat = { topic_id: string; total: number; practised: number; answered: number; correct: number; last_at: string | null };
const myTopicStats = cache(async () => (await rpc<TopicStat[] | null>("my_topic_stats")) ?? []);
const isDone = (m: Mine) => m.attempt.status !== "in_progress";
const shortName = (name: string, short: string) => name.replace(/^Mock Exam /, short);

async function myAccuracy() {
  const [topics, stats] = await Promise.all([getTopics(), myTopicStats()]);
  return stats.filter((s) => s.answered > 0).map((s) => ({
    topic: topics.find((t) => t.id === s.topic_id)!, answered: s.answered, accuracy: Math.round((s.correct / s.answered) * 100),
  })).sort((a, b) => a.accuracy - b.accuracy);
}

export async function getStudentDashboard() {
  const { profile } = await requireAccount("app");
  const db = await createClient();
  const nowIso = new Date().toISOString();
  const [mine, settings, cutoff, accuracy, activity, news] = await Promise.all([
    myAttempts(), getSettings(), currentCutoff(profile.targetProgram), myAccuracy(), rpc<Row>("my_activity"),
    db.from("announcements").select("*").lte("active_from", nowIso).gte("active_to", nowIso).order("active_from", { ascending: false }).limit(1),
  ]);
  const mocks = mine.filter((m) => isDone(m) && m.attempt.type === "mock");
  const latest = (mocks[0] ?? null) as Mine | null;
  const examDate = settings.roundDates[profile.targetRound] ?? null;
  const share = (k: SubjectKey) => (activity.sections[k] ? Math.round((activity.sections[k].correct / activity.sections[k].answered) * 100) : null);
  return {
    profile,
    examDate,
    daysToTest: examDate ? Math.ceil((new Date(examDate).getTime() - Date.now()) / 86_400_000) : null,
    latest,
    cutoff,
    prediction: latest && cutoff ? predict(cutoff, latest.attempt.sectionScores, latest.attempt.scoreTotal!, latest.attempt.maxTotal, settings.predictorBand) : null,
    stats: {
      mocksTaken: mocks.length,
      averageMock: mocks.length ? Math.round(mocks.reduce((s, m) => s + m.attempt.scoreTotal!, 0) / mocks.length) : 0,
      mathsAccuracy: share("maths"),
      englishAccuracy: share("english"),
      questionsAnswered: Number(activity.sections.maths?.answered ?? 0) + Number(activity.sections.english?.answered ?? 0),
    },
    weakest: accuracy.slice(0, 3),
    unfinished: mine.filter((m) => !isDone(m)),
    announcement: news.data?.[0] ? toAnnouncement(news.data[0]) : null,
    mockTrend: mocks.slice().reverse().map((m) => ({ label: `${shortName(m.test.name, "M")} #${m.attempt.attemptNumber}`, score: m.attempt.scoreTotal! })),
  };
}

export async function listMocks() {
  const [{ data, error }, mine] = await Promise.all([
    (await createClient()).from("tests").select("*").eq("type", "mock").eq("status", "published").order("created_at"), myAttempts(),
  ]);
  if (error) throw new Error(error.message);
  return data.map((t) => {
    const done = mine.filter((m) => m.attempt.testId === t.id && isDone(m));
    return {
      test: toTest(t),
      attempts: done.length,
      best: done.length ? Math.max(...done.map((m) => m.attempt.scoreTotal!)) : null,
      last: done[0]?.attempt ?? null,
      inProgress: mine.find((m) => m.attempt.testId === t.id && !isDone(m))?.attempt ?? null,
      locked: !!t.visible_from && new Date(t.visible_from) > new Date(),
    };
  });
}

export async function getTest(id: string) {
  if (!isUuid(id)) return null;
  const { data, error } = await (await createClient()).from("tests").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toTest(data) : null;
}

export async function getAttemptForTaking(attemptId: string) {
  if (!isUuid(attemptId)) return null;
  const { data: d, error } = await (await createClient()).rpc("get_attempt", { p_attempt_id: attemptId });
  if (error?.message === "ATTEMPT_NOT_FOUND") return null;
  if (error) throw new Error(error.message);
  if (d.attempt.status !== "in_progress") return { attempt: toAttempt(d.attempt), test: null as Test | null, questions: [] as PublicQuestion[], passages: [] as Passage[], serverTime: null as string | null };
  const urls = await mediaUrls(imagePaths(d.questions));
  return {
    attempt: toAttempt(d.attempt, d.questions.map(toAnswer)),
    test: toTest(d.test) as Test | null,
    questions: d.questions.map((q: Row) => toPublic(q, urls)) as PublicQuestion[],
    passages: d.passages.map(toPassage) as Passage[],
    serverTime: d.server_time as string | null,
  };
}

const getReview = cache(async (attemptId: string) => {
  if (!isUuid(attemptId)) return null;
  const { data: d, error } = await (await createClient()).rpc("get_attempt_review", { p_attempt_id: attemptId });
  if (error && /ATTEMPT_(NOT_FOUND|OPEN)/.test(error.message)) return null;
  if (error) throw new Error(error.message);
  const urls = await mediaUrls(imagePaths(d.questions));
  return {
    attempt: toAttempt(d.attempt, d.questions.map(toAnswer)),
    test: toTest(d.test),
    questions: d.questions.map((q: Row) => toReviewed(q, urls)) as Question[],
    passages: d.passages.map(toPassage) as Passage[],
  };
});

function accuracyIn(topics: Topic[], questions: Question[], answers: AttemptAnswer[]) {
  return topics.flatMap((topic) => {
    const picked = questions.map((q, i) => ({ q, a: answers[i] })).filter((x) => x.q.topicId === topic.id && x.a.selected);
    return picked.length ? [{ topic, answered: picked.length, accuracy: Math.round((picked.filter((x) => x.a.selected === x.q.correctOption).length / picked.length) * 100) }] : [];
  });
}

export async function getAttemptResult(attemptId: string) {
  const { profile } = await requireAccount("app");
  const r = await getReview(attemptId);
  if (!r) return null;
  const { attempt, test, questions, passages } = r;
  const [mine, settings, cutoff, topics] = await Promise.all([myAttempts(), getSettings(), currentCutoff(profile.targetProgram), getTopics()]);
  const same = mine.filter((m) => m.attempt.testId === test.id && isDone(m)).map((m) => m.attempt).sort((a, b) => a.attemptNumber - b.attemptNumber);
  const previousId = same.filter((a) => a.attemptNumber < attempt.attemptNumber).at(-1)?.id;
  const before = previousId ? await getReview(previousId) : null;
  const beforeTopics = new Map(before ? accuracyIn(topics, before.questions, before.attempt.answers).map((t) => [t.topic.id, t.accuracy]) : []);
  // Match by question, because a test can change between attempts.
  const beforeAnswers = new Map(before?.questions.map((q, i) => [q.id, before.attempt.answers[i].selected === q.correctOption]));
  const isMock = test.type === "mock";
  return {
    attempt, test, questions, passages, profile,
    band: settings.predictorBand,
    cutoff: isMock ? cutoff : undefined,
    prediction: cutoff && isMock ? predict(cutoff, attempt.sectionScores, attempt.scoreTotal!, attempt.maxTotal, settings.predictorBand) : null,
    previous: before?.attempt ?? null,
    best: same.filter((a) => a.id !== attempt.id).sort((a, b) => b.scoreTotal! - a.scoreTotal!)[0] ?? null,
    history: same.map((a) => ({
      label: `#${a.attemptNumber}`, score: a.scoreTotal!,
      maths: a.sectionScores.find((s) => s.key === "maths")?.score ?? 0, english: a.sectionScores.find((s) => s.key === "english")?.score ?? 0,
    })),
    topics: accuracyIn(topics, questions, attempt.answers).sort((a, b) => a.accuracy - b.accuracy).map((t) => ({ ...t, previous: beforeTopics.get(t.topic.id) ?? null })),
    slowest: attempt.answers.map((a, i) => ({ index: i, ...a, question: questions[i] })).sort((a, b) => b.timeSpentSeconds - a.timeSpentSeconds).slice(0, 5),
    changed: questions.flatMap((question, index) => {
      const was = beforeAnswers.get(question.id);
      const now = attempt.answers[index].selected === question.correctOption;
      return was === undefined || was === now ? [] : [{ index, question, direction: now ? ("improved" as const) : ("worse" as const) }];
    }),
  };
}

export async function listTopicals() {
  const [topics, stats] = await Promise.all([getTopics(), myTopicStats()]);
  return topics.map((topic) => {
    const s = stats.find((x) => x.topic_id === topic.id);
    return {
      topic, total: s?.total ?? 0, answered: s?.practised ?? 0,
      accuracy: s?.answered ? Math.round((s.correct / s.answered) * 100) : null, lastPractised: s?.last_at ?? null,
    };
  });
}

export async function getTopicSession(topicId: string) {
  const topic = (await getTopics()).find((t) => t.id === topicId);
  if (!topic) return null;
  const d = await rpc<{ questions: Row[]; passages: Row[] }>("get_topic_session", { p_topic_id: topicId });
  const urls = await mediaUrls(imagePaths(d.questions));
  return {
    topic,
    passages: d.passages.map(toPassage),
    questions: d.questions.map((q): PracticeQuestion => ({
      ...toPublic(q, urls),
      answer: q.selected_option
        ? { selected: q.selected_option, correctOption: q.correct_option, explanation: q.explanation, explanationImage: urls.get(q.explanation_image_path) }
        : null,
    })),
  };
}

export async function listDrills() {
  const [{ data, error }, mine] = await Promise.all([
    (await createClient()).from("tests").select("*").eq("type", "speed").eq("status", "published").order("created_at"), myAttempts(),
  ]);
  if (error) throw new Error(error.message);
  return data.filter((t) => !t.visible_from || new Date(t.visible_from) <= new Date()).map((t) => {
    const test = toTest(t);
    const last = mine.find((m) => m.attempt.testId === t.id && isDone(m));
    return {
      test,
      targetPace: test.questionCount / ((test.durationSeconds ?? 60) / 60),
      lastPace: last && last.attempt.timeUsedSeconds ? last.answered / (last.attempt.timeUsedSeconds / 60) : null,
      lastScore: last?.attempt.scoreTotal ?? null,
      lastMax: last?.attempt.maxTotal ?? null,
      lastAttemptId: last?.attempt.id ?? null,
      inProgressId: mine.find((m) => m.attempt.testId === t.id && !isDone(m))?.attempt.id ?? null,
    };
  });
}

export async function listHistory() {
  const groups = Map.groupBy(await myAttempts(), (m) => m.attempt.testId);
  return [...groups.values()].map((list) => { // my_attempts is newest first, and so are the groups
    const done = list.filter(isDone);
    return {
      test: list[0].test,
      attempts: list.map(({ attempt }) => {
        const before = done.find((d) => d.attempt.attemptNumber === attempt.attemptNumber - 1);
        return { attempt, change: before && attempt.scoreTotal !== null ? attempt.scoreTotal - before.attempt.scoreTotal! : null };
      }),
      best: done.length ? Math.max(...done.map((m) => m.attempt.scoreTotal!)) : null,
      lastAt: list[0].attempt.startedAt,
    };
  });
}

export async function getProgress() {
  const { profile } = await requireAccount("app");
  const [mine, topicAccuracy, activity, cutoff] = await Promise.all([myAttempts(), myAccuracy(), rpc<Row>("my_activity"), currentCutoff(profile.targetProgram)]);
  return {
    mockTrend: mine.filter((m) => isDone(m) && m.attempt.type === "mock").reverse().map(({ attempt: a, test }) => ({
      label: `${shortName(test.name, "Mock ")} #${a.attemptNumber}`,
      total: a.scoreTotal!,
      maths: a.sectionScores.find((s) => s.key === "maths")?.score ?? 0,
      english: a.sectionScores.find((s) => s.key === "english")?.score ?? 0,
    })),
    topicAccuracy,
    perDay: (activity.per_day as { day: string; answered: number }[]).map((d) => ({ label: dayLabel(d.day), answered: d.answered })),
    avgTime: { maths: Number(activity.sections.maths?.avg_time ?? 0), english: Number(activity.sections.english?.avg_time ?? 0) },
    cutoff,
  };
}
const dayLabel = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export async function listMyFlags() {
  return (await rpc<Row[]>("my_flags")).map((f) => ({ flag: toFlag(f), question: { code: f.code as string, stem: f.stem as string } }));
}
const toFeedback = (f: Row, urls?: Map<string, string>): Feedback => ({
  id: f.id, userId: f.user_id, category: f.category, message: f.message, screenshotUrl: urls?.get(f.screenshot_path) ?? null, status: f.status,
  adminReply: f.admin_reply, createdAt: f.created_at,
});
export async function listMyFeedback() {
  const { profile } = await requireAccount("app");
  const { data, error } = await (await createClient()).from("feedback").select("*").eq("user_id", profile.id).order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data.map((f) => toFeedback(f));
}
export async function getProfilePage() {
  const { profile, sessionId } = await requireAccount("app");
  const [{ data, error }, settings] = await Promise.all([
    (await createClient()).from("user_sessions").select("*").eq("user_id", profile.id).is("revoked_at", null).order("last_seen_at", { ascending: false }),
    getSettings(),
  ]);
  if (error) throw new Error(error.message);
  return { profile, programs: [...programs], settings, sessions: data.map((s) => ({ ...toSession(s), current: s.session_id === sessionId })) };
}
const toSession = (s: Row) => ({ id: s.id as string, deviceLabel: s.device_label as string, ip: (s.ip ?? "unknown") as string, lastSeenAt: s.last_seen_at as string, current: false });

export async function listNotifications(): Promise<Notification[]> {
  const { profile } = await requireAccount("app");
  const { data, error } = await (await createClient()).from("notifications").select("*").eq("user_id", profile.id).order("created_at", { ascending: false }).limit(20);
  if (error) throw new Error(error.message);
  return data.map((n) => {
    const p = n.payload;
    if (n.type === "book_order") return { id: n.id, type: n.type, ...orderUpdate(p), readAt: n.read_at, createdAt: n.created_at };
    const text = n.type === "rescored"
      ? { title: `${p.test} was re-scored`, body: `An answer key was corrected. Your attempt ${p.attempt} score changed from ${p.before} to ${p.after}.` }
      : n.type === "flag_resolved"
        ? { title: `Your report on ${p.code} was answered`, body: p.reply ?? (p.status === "fixed" ? "We fixed the question. Thank you." : "We checked it and no change was needed.") }
        : { title: "We replied to your feedback", body: p.reply ?? "" };
    return { id: n.id, type: n.type, ...text, readAt: n.read_at, createdAt: n.created_at };
  });
}

const toOrder = (o: Row): BookOrder => ({
  id: o.id, number: o.number, items: o.items ?? [...bookIds], fullName: o.full_name, phone: o.phone, address: o.address, city: o.city, notes: o.notes, price: o.price, method: o.method,
  transactionId: o.transaction_id, status: o.status, courier: o.courier, trackingNumber: o.tracking_number, message: o.message, history: o.history, createdAt: o.created_at,
});
/** Newest first. Null if they couldn't be loaded, so a problem with orders never takes the home page down. */
export async function listMyOrders(): Promise<BookOrder[] | null> {
  const { profile } = await requireAccount("app");
  const { data, error } = await (await createClient()).from("book_orders").select("*").eq("user_id", profile.id).order("created_at", { ascending: false }).limit(50);
  if (error) console.error("loading book orders failed:", error.message);
  return error ? null : data.map(toOrder);
}

/**
 * One order by its private link, for buyers without an account. The ID is random, so only someone with the link can
 * find it. The page still leaves out the address and phone number, because links get forwarded.
 */
export async function getOrderByLink(orderId: string): Promise<BookOrder | null> {
  const { data, error } = await createAdminClient().from("book_orders").select("*").eq("id", orderId).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toOrder(data) : null;
}

/* ======================= admin ======================= */
export async function getAdminBadges() {
  const [badges, orders, mail] = await Promise.all([
    rpc<{ payments: number; flags: number; feedback: number }>("admin_badges"),
    (await createClient()).from("book_orders").select("id", { count: "exact", head: true }).eq("status", "placed"),
    (await createClient()).from("support_mail").select("id", { count: "exact", head: true }).eq("direction", "in").is("read_at", null),
  ]);
  return { ...badges, orders: orders.count ?? 0, mail: mail.count ?? 0 };
}

export const MAIL_LIMIT = 500;
/** The latest emails, grouped by who we're talking to, newest conversation first. */
export async function listMail(): Promise<MailThread[]> {
  const db = await createClient();
  const [mail, people] = await Promise.all([
    db.from("support_mail").select("*, admin:profiles(full_name)").order("created_at", { ascending: false }).limit(MAIL_LIMIT),
    all((a, b) => db.from("profiles").select("id, full_name, email").eq("role", "student").order("id").range(a, b)),
  ]);
  if (mail.error) throw new Error(mail.error.message);
  const students = new Map(people.map((p) => [p.email.toLowerCase() as string, { id: p.id as string, name: p.full_name as string }]));
  return [...Map.groupBy(mail.data as Row[], (m) => m.contact_email as string)].map(([email, rows]) => ({
    email, name: rows.find((m) => m.contact_name)?.contact_name || students.get(email)?.name || email, student: students.get(email) ?? null,
    messages: rows.toReversed().map((m) => ({
      id: m.id, direction: m.direction, subject: m.subject, body: m.body, verified: m.verified, attachments: m.attachments,
      sentBy: m.admin?.full_name ?? null, read: m.direction === "out" || !!m.read_at, createdAt: m.created_at,
    })),
  }));
}

export async function listBookOrders(): Promise<(BookOrder & { email: string; hasAccount: boolean; sameScreenshot: boolean })[]> {
  const db = await createClient();
  const [rows, payments] = await Promise.all([
    all((a, b) => db.from("book_orders").select("*, student:profiles!book_orders_user_id_fkey(email)").order("created_at", { ascending: false }).order("id").range(a, b)),
    all((a, b) => db.from("payments").select("id, screenshot_hash").order("id").range(a, b)),
  ]);
  const seen = Map.groupBy([...rows, ...payments], (r: Row) => r.screenshot_hash as string);
  return rows.map((o: Row) => ({ ...toOrder(o), email: o.email ?? o.student?.email ?? "", hasAccount: !!o.user_id, sameScreenshot: seen.get(o.screenshot_hash)!.length > 1 }));
}

export async function getAdminStats(days: number | null = 30, round: number | null = null) {
  const db = await createClient();
  const [s, referrals, bank, waiting, allOrders] = await Promise.all([
    rpc<Row>("admin_stats", { p_days: days, p_round: round }), listReferralCodes(), listQuestionsAdmin(),
    all((a, b) => {
      const q = db.from("profiles").select("id, payments!payments_user_id_fkey(status)").eq("role", "student").eq("status", "pending");
      return (round ? q.eq("target_round", round) : q).order("id").range(a, b);
    }),
    all((a, b) => {
      return db.from("book_orders").select("*, student:profiles!book_orders_user_id_fkey(role, target_round)").neq("status", "cancelled").order("id").range(a, b);
    }),
  ]);
  // Admins' own test orders aren't sales. Buyers without an account have no test round, so they only count in "all rounds".
  const orders = allOrders.filter((o) => o.student?.role !== "admin" && (!round || o.student?.target_round === round));
  // The same days as admin_stats: whole days in Karachi (UTC+5), today included.
  const DAY = 86_400_000, KARACHI = 5 * 3_600_000;
  const from = days ? (Math.floor((Date.now() + KARACHI) / DAY) - (days - 1)) * DAY - KARACHI : 0;
  const sold = orders.filter((o) => (soldAt({ status: o.status, history: o.history, createdAt: o.created_at })?.getTime() ?? -1) >= from);
  const bookRevenue = sold.reduce((n, o) => n + o.price, 0);
  const unpaid = waiting.filter((p) => !p.payments.some((x: Row) => x.status === "pending")).length;
  const qs = bank.map((b) => b.question);
  const published = qs.filter((q) => q.status === "published");
  const measured = published.filter((q) => q.timesAnswered >= 5).sort((a, b) => a.percentCorrect - b.percentCorrect);
  return {
    totals: {
      approved: s.approved, pending: waiting.length - unpaid, unpaid, rejected: s.rejected, revenue: s.revenue + bookRevenue, bookRevenue, booksSold: sold.filter((o) => isPack(o.items ?? bookIds)).length, singleBooksSold: sold.filter((o) => o.items && !isPack(o.items)).reduce((n, o) => n + o.items.length, 0), booksToCheck: orders.filter((o) => o.status === "placed").length, approvalsToday: s.approvals_today, approvalsWeek: s.approvals_week,
      active7d: s.active_7d, attemptsToday: s.attempts_today, questionsAnswered: s.questions_answered,
    },
    daily: (s.daily as Row[]).map((d) => ({
      date: d.date as string, label: dayLabel(d.date), approvals: d.approvals as number, revenue: d.revenue as number, mock: d.mock as number,
      topical: d.topical as number, speed: d.speed as number, avgMock: d.avg_mock as number | null,
    })),
    byProgram: (s.by_program as Row[]).map((p) => ({ name: String(p.name).replace("BS ", ""), students: p.students as number })),
    byCity: s.by_city as { name: string; students: number }[],
    referrals,
    content: {
      bySubject: (["maths", "english"] as SubjectKey[]).map((subject) => ({
        subject, published: published.filter((q) => q.subject === subject).length, draft: qs.filter((q) => q.subject === subject && q.status === "draft").length,
      })),
      openFlags: s.open_flags as number,
      oldestOpenFlagDays: s.oldest_flag ? Math.floor((Date.now() - new Date(s.oldest_flag).getTime()) / 86_400_000) : null,
      hardest: measured.slice(0, 5),
      easiest: measured.slice(-5).reverse(),
      suspicious: published.filter((q) => q.openFlags > 0 || (q.timesAnswered >= 5 && q.percentCorrect < 20)).slice(0, 5),
      avgTimeByTopic: s.time_by_topic as { name: string; seconds: number }[],
    },
  };
}

/** Visits to the public pages. Null when they can't be read, so the rest of the dashboard still opens. */
export async function getSiteStats(days: number | null = 30) {
  const { data, error } = await (await createClient()).rpc("site_stats", { p_days: days });
  if (error) {
    console.error("site_stats:", error.message);
    return null;
  }
  const s = data as Row;
  return {
    views: s.views as number, visitors: s.visitors as number, registered: s.registered as number, buyers: s.buyers as number, since: s.since as string | null,
    daily: (s.daily as Row[]).map((d) => ({ label: dayLabel(d.date), views: d.views as number, visitors: d.visitors as number })),
  };
}

const PERSON = "*, referral_codes(code)";
export async function listPayments() {
  const db = await createClient();
  const rows = await all((a, b) => db.from("payments").select(`*, student:profiles!payments_user_id_fkey(${PERSON}), reviewer:profiles!payments_reviewed_by_fkey(full_name)`).order("created_at", { ascending: false }).order("id").range(a, b));
  const byHash = Map.groupBy(rows, (p) => p.screenshot_hash as string);
  const byTransaction = Map.groupBy(rows, (p) => p.transaction_id as string);
  return rows.map((p) => {
    const twin = (list: Row[]) => list.find((x) => x.id !== p.id && x.user_id !== p.user_id);
    const shot = twin(byHash.get(p.screenshot_hash)!);
    const tx = twin(byTransaction.get(p.transaction_id)!);
    const who = (x: Row) => `${x.student.full_name} (${x.status})`;
    return { payment: toPayment(p, tx ? `Same transaction ID as ${who(tx)}` : shot ? `Same screenshot as ${who(shot)}` : undefined), student: toProfile(p.student) };
  });
}
const toPayment = (p: Row, duplicateWarning?: string): Payment => ({
  id: p.id, userId: p.user_id, method: p.method, transactionId: p.transaction_id, amount: p.amount, screenshotUrl: "", // loaded when an admin opens the payment
  status: p.status, rejectionReason: p.rejection_reason, reviewedBy: p.reviewer?.full_name ?? null, reviewedAt: p.reviewed_at, createdAt: p.created_at, duplicateWarning,
});

export async function listStudents() {
  const db = await createClient();
  const rows = await all((a, b) => db.from("profiles").select(`${PERSON}, attempts(count), payments!payments_user_id_fkey(status)`).eq("role", "student").order("created_at", { ascending: false }).order("id").range(a, b));
  return rows.map((p) => ({ student: toProfile(p), attempts: p.attempts[0]?.count ?? 0, unpaid: p.status === "pending" && !p.payments.some((x: Row) => x.status === "pending") }));
}

export async function getStudentDetail(id: string) {
  if (!isUuid(id)) return null;
  const db = await createClient();
  const get = async (q: PromiseLike<{ data: Row[] | null; error: { message: string } | null }>) => {
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data!;
  };
  const newest = { ascending: false };
  const [people, payments, attempts, flags, feedback, sessions] = await Promise.all([
    get(db.from("profiles").select(PERSON).eq("id", id)),
    get(db.from("payments").select("*").eq("user_id", id).order("created_at", newest)),
    get(db.from("attempts").select("*, tests(*)").eq("user_id", id).not("test_id", "is", null).neq("status", "in_progress").order("started_at", newest)),
    get(db.from("question_flags").select("*").eq("user_id", id).order("created_at", newest)),
    get(db.from("feedback").select("*").eq("user_id", id).order("created_at", newest)),
    get(db.from("user_sessions").select("*").eq("user_id", id).order("last_seen_at", newest).limit(200)),
  ]);
  if (!people[0]) return null;
  const week = Date.now() - 7 * 86_400_000;
  return {
    student: toProfile(people[0]),
    payments: payments.map((p) => toPayment(p)),
    attempts: attempts.map((a) => ({ attempt: toAttempt(a), test: toTest(a.tests) })),
    flags: flags.map(toFlag),
    feedback: feedback.map((f) => toFeedback(f)),
    sessions: sessions.filter((s) => !s.revoked_at).map(toSession),
    deviceSwitches: sessions.filter((s) => new Date(s.created_at).getTime() > week).length,
  };
}

type Stat = { id: string; answered: number; correct: number; a: number; b: number; c: number; d: number; open_flags: number };
const toBankQuestion = (q: Row, s: Stat | undefined, urls?: Map<string, string>): Question => ({
  id: q.id, code: `${q.subjects.key === "maths" ? "M" : "E"}-${String(q.number).padStart(4, "0")}`, subject: q.subjects.key, topicId: q.topic_id, passageId: q.passage_id,
  difficulty: q.difficulty, stem: q.stem, stemImage: urls?.get(q.stem_image_path), stemImagePath: q.stem_image_path, options: q.options, correctOption: q.correct_option,
  explanation: q.explanation, explanationImage: urls?.get(q.explanation_image_path), explanationImagePath: q.explanation_image_path, methodTag: q.method_tag,
  estTimeSeconds: q.est_time_seconds, status: q.status, version: q.version, timesAnswered: s?.answered ?? 0,
  percentCorrect: s?.answered ? Math.round((s.correct / s.answered) * 100) : 0, openFlags: s?.open_flags ?? 0, updatedAt: q.updated_at,
});
const stats = cache(async () => new Map((await rpc<Stat[]>("question_stats")).map((s) => [s.id, s])));

export async function listQuestionsAdmin() {
  const db = await createClient();
  const [rows, topics, st] = await Promise.all([
    all((a, b) => db.from("questions").select("*, subjects(key), test_questions(count)").order("number", { ascending: false }).range(a, b)), getTopics(), stats(),
  ]);
  return rows.map((q) => ({ question: toBankQuestion(q, st.get(q.id)), topic: topics.find((t) => t.id === q.topic_id)!, usedIn: q.test_questions[0]?.count ?? 0 }));
}
export async function getQuestionAdmin(id: string) {
  if (!isUuid(id)) return null;
  const db = await createClient();
  const [q, versions, st, topics, passages] = await Promise.all([
    db.from("questions").select("*, subjects(key)").eq("id", id).maybeSingle(),
    db.from("question_versions").select("*, profiles(full_name)").eq("question_id", id).order("version", { ascending: false }),
    rpc<Stat[]>("question_stats", { p_ids: [id] }), getTopics(), getPassages(),
  ]);
  if (q.error || versions.error) throw new Error((q.error ?? versions.error)!.message);
  if (!q.data) return null;
  const urls = await mediaUrls(imagePaths([q.data]));
  return {
    question: toBankQuestion(q.data, st[0], urls), topics, passages,
    versions: versions.data.map((v, i) => ({
      version: v.version as number, changedBy: (v.profiles?.full_name ?? "Removed account") as string, at: v.created_at as string, note: (v.change_note ?? "Edited") as string,
      keyChanged: !!versions.data[i + 1] && versions.data[i + 1].snapshot.correct_option !== v.snapshot.correct_option,
    })),
  };
}
export async function listImportBatches(): Promise<ImportBatch[]> {
  const { data, error } = await (await createClient()).from("import_batches").select("*, profiles(full_name)").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data.map((b) => ({
    id: b.id, fileName: b.file_name, uploadedBy: b.profiles?.full_name ?? "Removed account", totalRows: b.total_rows, importedRows: b.imported_rows, errorRows: b.error_rows,
    status: b.status, createdAt: b.created_at,
  }));
}
export async function listTestsAdmin() {
  const db = await createClient();
  const [tests, links, bank] = await Promise.all([
    db.from("tests").select("*, attempts(count)").order("created_at", { ascending: false }),
    all((a, b) => db.from("test_questions").select("test_id, question_id").order("test_id").order("position").range(a, b)), listQuestionsAdmin(),
  ]);
  if (tests.error) throw new Error(tests.error.message);
  const byId = new Map(bank.map((b) => [b.question.id, b.question]));
  return tests.data.map((t) => {
    const ids = links.filter((l) => l.test_id === t.id).map((l) => l.question_id as string);
    return { test: toTest(t, ids), attempts: (t.attempts[0]?.count ?? 0) as number, warnings: ids.filter((id) => byId.get(id)!.status !== "published" || byId.get(id)!.openFlags > 0).length };
  });
}
export async function getTestAdmin(id: string) {
  const [topics, bank, settings] = await Promise.all([getTopics(), listQuestionsAdmin(), getSettings()]);
  const questions = bank.map((b) => b.question);
  if (id === "new") {
    const d = settings.testDefaults;
    const test: Test = {
      id: "new", name: "", type: "mock", description: "", durationSeconds: d.minutes * 60, sections: [], marksCorrect: d.correct, marksWrong: d.wrong, marksSkipped: d.skipped,
      instantFeedback: false, status: "draft", questionCount: 0, questionIds: [], visibleFrom: null,
    };
    return { test, questions: [], bank: questions, topics };
  }
  const row = await getTest(id);
  if (!row) return null;
  const { data, error } = await (await createClient()).from("test_questions").select("question_id").eq("test_id", id).order("position");
  if (error) throw new Error(error.message);
  const byId = new Map(questions.map((q) => [q.id, q]));
  return { test: { ...row, questionIds: data.map((l) => l.question_id as string) }, questions: data.map((l) => byId.get(l.question_id)!), bank: questions, topics };
}
export async function listTopicsAdmin() {
  const [topics, bank] = await Promise.all([getTopics(), listQuestionsAdmin()]);
  return topics.map((topic) => ({ topic, questions: bank.filter((b) => b.question.topicId === topic.id).length }));
}
export async function listCutoffs() {
  const { data, error } = await (await createClient()).from("cutoffs").select("*");
  if (error) throw new Error(error.message);
  return data.map(toCutoff);
}
export async function listFlagsAdmin() {
  const db = await createClient();
  const rows = await all((a, b) => db.from("question_flags").select("*, student:profiles!question_flags_user_id_fkey(full_name), questions(*, subjects(key))").order("created_at", { ascending: false }).order("id").range(a, b));
  const st = await stats();
  return [...Map.groupBy(rows, (f) => f.question_id as string).values()].map((list) => {
    const q = list[0].questions;
    const s = st.get(q.id);
    const share = (n = 0) => (s?.answered ? Math.round((n / s.answered) * 100) : 0);
    const status: FlagStatus = list.some((f) => f.status === "open") ? "open" : list.some((f) => f.status === "under_review") ? "under_review" : list[0].status;
    return {
      question: toBankQuestion(q, s),
      flags: list.map((f) => ({ ...toFlag(f), student: f.student.full_name as string })),
      distribution: ([["A", s?.a], ["B", s?.b], ["C", s?.c], ["D", s?.d]] as [OptionKey, number | undefined][]).map(([key, n]) => ({ key, pct: share(n) })),
      status,
    };
  });
}
export async function listFeedbackAdmin() {
  const db = await createClient();
  const rows = await all((a, b) => db.from("feedback").select(`*, profiles(${PERSON})`).order("created_at", { ascending: false }).order("id").range(a, b));
  const urls = await mediaUrls(rows.map((f) => f.screenshot_path), "feedback-media");
  return rows.map((f) => ({ feedback: toFeedback(f, urls), student: toProfile(f.profiles) }));
}
export async function listAnnouncements() {
  const { data, error } = await (await createClient()).from("announcements").select("*").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data.map(toAnnouncement);
}
export async function listReferralCodes() {
  return (await rpc<Row[]>("referral_stats")).map(toReferral);
}

const money = (n: unknown) => `Rs ${Number(n).toLocaleString("en-US")}`;
function summary(e: Row): string {
  const a = e.after ?? {}, b = e.before ?? {};
  const reason = a.reason ? `: ${a.reason}` : "";
  const texts: Record<string, string> = {
    "payment.approve": `Approved a payment${a.name ? ` from ${a.name}` : ""}`,
    "payment.reject": `Rejected a payment${a.name ? ` from ${a.name}` : ""}${reason}`,
    "student.suspend": `Suspended ${b.name}${reason}`,
    "student.unsuspend": `Unsuspended ${b.name}`,
    "student.extend": `Extended access for ${b.name}`,
    "student.program": `Changed the target program of ${b.name} to ${a.target_program}`,
    "student.payment_reminder": `Sent a payment reminder to ${a.name}`,
    "student.books_email": `Emailed ${a.name} about the books`,
    "student.offers_off": `${a.name} stopped email offers`,
    "book_order.update": `Updated order ${a.name}${a.status !== b.status ? ` to ${a.status}` : ""}`,
    "mail.reply": `Replied to an email from ${a.to}`,
    "student.device": `Signed out a device of ${b.name}`,
    "admin.add": `Made ${a.email} an admin`,
    "admin.remove": `Removed ${a.email} as admin`,
    "question.create": `Created ${a.code}`,
    "question.edit": `Edited ${a.code}`,
    "question.answer_key": `Changed the answer key of ${a.code} from ${b.correct_option} to ${a.correct_option}`,
    "question.status": `Set ${e.entity_id} to ${a.status}`,
    "import.create": `Imported ${a.questions} questions from ${a.file}`,
    "import.publish": `Published ${a.file}`,
    "import.rollback": `Rolled back ${a.file}`,
    "test.create": `Created ${a.name}`,
    "test.edit": `Edited ${a.name}`,
    "attempt.rescore": `Re-scored ${a.attempts} attempts with ${a.code}; ${a.changed} scores changed`,
    "settings.update": `Changed ${Object.keys(a).join(", ").replaceAll("_", " ")}${"price" in a ? ` to ${money(a.price)}` : ""}`,
    "referral.create": `Created referral code ${a.code}`,
    "referral.update": `Changed referral code ${a.code}`,
    "referral.delete": `Deleted referral code ${b.code}`,
  };
  return texts[e.action] ?? `${String(e.action).replace(/[._]/g, " ")}${a.code ? ` (${a.code})` : ""}`;
}
export async function listAuditLog(): Promise<AuditEntry[]> {
  const { data, error } = await (await createClient()).from("audit_log").select("*, profiles(full_name)").order("created_at", { ascending: false }).limit(500);
  if (error) throw new Error(error.message);
  return data.map((e) => ({
    id: e.id, actor: e.profiles?.full_name ?? "Removed account", action: e.action, entity: e.entity, entityId: e.entity_id, summary: summary(e),
    before: e.before ?? undefined, after: e.after ?? undefined, createdAt: e.created_at,
  }));
}
export async function listAdmins() {
  const { data, error } = await (await createClient()).from("profiles").select("*").eq("role", "admin").order("created_at");
  if (error) throw new Error(error.message);
  return data.map(toProfile);
}
export async function getPassages() {
  const db = await createClient();
  return (await all((a, b) => db.from("passages").select("*").order("created_at", { ascending: false }).order("id").range(a, b))).map(toPassage);
}

/** For registration: the code's id if it exists and is active. Runs before anyone is signed in. */
export async function findReferralCode(code: string) {
  const { data, error } = await createAdminClient().from("referral_codes").select("id").eq("code", code.trim().toUpperCase()).eq("active", true).maybeSingle();
  if (error) throw new Error(error.message);
  return !!data;
}
