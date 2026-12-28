/** Sample answers for mock mode and design work. The real ones are in live.ts; index.ts picks between them. */
import { requireAccount } from "@/lib/auth/account";
import { predict } from "@/lib/scoring";
import type { Attempt, BookOrder, Cutoff, FlagStatus, MailThread, Passage, PracticeQuestion, PublicQuestion, Question, SubjectKey, Test } from "@/lib/types";
import * as db from "./sample";

const clone = <T,>(v: T): T => structuredClone(v);

/* ======================= shared ======================= */
export async function getSettings() {
  return clone(db.settings);
}
export async function getPrograms() {
  return [...db.programs];
}
export async function getTopics() {
  return clone(db.topics);
}

function allAttempts(): Attempt[] {
  return [...db.attempts, db.inProgressAttempt()];
}
function currentCutoff(program: string): Cutoff | undefined {
  return db.cutoffs.find((c) => c.program === program && c.isCurrent);
}
function testById(id: string) {
  return db.tests.find((t) => t.id === id);
}
const strip = (q: Question): PublicQuestion => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { correctOption, explanation, timesAnswered, percentCorrect, openFlags, status, version, updatedAt, ...rest } = q;
  return rest;
};

const withTest = (a: Attempt) => ({ attempt: a, test: testById(a.testId)!, answered: a.answers.filter((x) => x.selected).length, total: a.answers.length });

/* ======================= student ======================= */
function topicAccuracy(attempts: Attempt[]) {
  const map = new Map<string, { correct: number; total: number }>();
  for (const a of attempts.filter((x) => x.status !== "in_progress")) {
    for (const ans of a.answers) {
      const q = db.questionById.get(ans.questionId);
      if (!q || ans.selected === null) continue;
      const m = map.get(q.topicId) ?? { correct: 0, total: 0 };
      m.total++;
      if (ans.selected === q.correctOption) m.correct++;
      map.set(q.topicId, m);
    }
  }
  return db.topics
    .map((t) => {
      const m = map.get(t.id) ?? { correct: 0, total: 0 };
      return { topic: t, answered: m.total, accuracy: m.total ? Math.round((m.correct / m.total) * 100) : null };
    })
    .filter((x) => x.accuracy !== null) as { topic: (typeof db.topics)[number]; answered: number; accuracy: number }[];
}

export async function getStudentDashboard() {
  const { profile } = await requireAccount("app");
  const attempts = allAttempts();
  const done = attempts.filter((a) => a.status !== "in_progress");
  const mocks = done.filter((a) => a.type === "mock").sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const latest = mocks[0];
  const cutoff = currentCutoff(profile.targetProgram);
  const prediction = latest && cutoff ? predict(cutoff, latest.sectionScores, latest.scoreTotal!, latest.maxTotal, db.settings.predictorBand) : null;
  const acc = topicAccuracy(done);
  const weakest = [...acc].sort((a, b) => a.accuracy - b.accuracy).slice(0, 3);
  const sectionAcc = (key: SubjectKey) => {
    let c = 0, t = 0;
    for (const a of done) for (const s of a.sectionScores.filter((x) => x.key === key)) { c += s.correct; t += s.correct + s.wrong; }
    return t ? Math.round((c / t) * 100) : null;
  };
  const unfinished = attempts.filter((a) => a.status === "in_progress").map(withTest);
  const now = Date.now();
  const examDate = db.settings.roundDates[profile.targetRound] ?? null;
  const daysToTest = examDate ? Math.ceil((new Date(examDate).getTime() - now) / 86400000) : null;
  return clone({
    profile,
    examDate,
    daysToTest,
    latest: latest ? withTest(latest) : null,
    cutoff,
    prediction,
    stats: {
      mocksTaken: mocks.length,
      averageMock: mocks.length ? Math.round(mocks.reduce((s, a) => s + a.scoreTotal!, 0) / mocks.length) : 0,
      mathsAccuracy: sectionAcc("maths"),
      englishAccuracy: sectionAcc("english"),
      questionsAnswered: done.reduce((s, a) => s + a.answers.filter((x) => x.selected !== null).length, 0),
    },
    weakest,
    unfinished,
    announcement: db.announcements[0] ?? null,
    mockTrend: mocks.slice().reverse().map((a) => ({ label: `${testById(a.testId)!.name.replace("Mock Exam ", "M")} #${a.attemptNumber}`, score: a.scoreTotal! })),
  });
}

export async function listMocks() {
  const attempts = allAttempts();
  return clone(
    db.tests
      .filter((t) => t.type === "mock" && t.status === "published")
      .map((t) => {
        const mine = attempts.filter((a) => a.testId === t.id);
        const done = mine.filter((a) => a.status !== "in_progress");
        return {
          test: t,
          attempts: done.length,
          best: done.length ? Math.max(...done.map((a) => a.scoreTotal!)) : null,
          last: done.sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0] ?? null,
          inProgress: mine.find((a) => a.status === "in_progress") ?? null,
          locked: t.visibleFrom ? new Date(t.visibleFrom).getTime() > Date.now() : false,
        };
      }),
  );
}

export async function getTest(id: string) {
  const t = testById(id);
  return t ? clone(t) : null;
}

export async function getAttemptForTaking(attemptId: string) {
  const attempt = allAttempts().find((a) => a.id === attemptId);
  if (!attempt) return null;
  const test = testById(attempt.testId)!;
  const questions = test.questionIds.map((id) => strip(db.questionById.get(id)!));
  const passageIds = new Set(questions.map((q) => q.passageId).filter(Boolean));
  return clone({
    attempt,
    test: test as Test | null,
    serverTime: new Date().toISOString() as string | null,
    questions, // never includes correctOption/explanation (overview §9)
    passages: db.passages.filter((p) => passageIds.has(p.id)) as Passage[],
  });
}

export async function getAttemptResult(attemptId: string) {
  const attempt = allAttempts().find((a) => a.id === attemptId && a.status !== "in_progress");
  if (!attempt) return null;
  const test = testById(attempt.testId)!;
  const { profile } = await requireAccount("app");
  const cutoff = currentCutoff(profile.targetProgram);
  const prediction = cutoff && test.type === "mock" ? predict(cutoff, attempt.sectionScores, attempt.scoreTotal!, attempt.maxTotal, db.settings.predictorBand) : null;
  const sameTest = db.attempts
    .filter((a) => a.testId === attempt.testId && a.status !== "in_progress")
    .sort((a, b) => a.attemptNumber - b.attemptNumber);
  const previous = sameTest.filter((a) => a.attemptNumber < attempt.attemptNumber).at(-1) ?? null;
  const best = sameTest.filter((a) => a.id !== attempt.id).sort((a, b) => b.scoreTotal! - a.scoreTotal!)[0] ?? null;
  const questions = test.questionIds.map((id) => db.questionById.get(id)!);

  const topicRows = topicAccuracy([attempt]).sort((a, b) => a.accuracy - b.accuracy);
  const prevTopics = previous ? new Map(topicAccuracy([previous]).map((t) => [t.topic.id, t.accuracy])) : null;
  const slowest = attempt.answers
    .map((a, i) => ({ index: i, ...a, question: db.questionById.get(a.questionId)! }))
    .sort((a, b) => b.timeSpentSeconds - a.timeSpentSeconds)
    .slice(0, 5);
  const changed = previous
    ? attempt.answers
        .map((a, i) => {
          const q = db.questionById.get(a.questionId)!;
          const p = previous.answers[i];
          const now = a.selected === q.correctOption;
          const before = p?.selected === q.correctOption;
          return now !== before ? { index: i, question: q, direction: now ? ("improved" as const) : ("worse" as const) } : null;
        })
        .filter(Boolean)
    : [];

  return clone({
    attempt,
    test,
    questions,
    passages: db.passages,
    cutoff: test.type === "mock" ? cutoff : undefined,
    prediction,
    band: db.settings.predictorBand,
    previous,
    best,
    history: sameTest.map((a) => ({ label: `#${a.attemptNumber}`, score: a.scoreTotal!, maths: a.sectionScores.find((s) => s.key === "maths")?.score ?? 0, english: a.sectionScores.find((s) => s.key === "english")?.score ?? 0 })),
    topics: topicRows.map((t) => ({ ...t, previous: prevTopics?.get(t.topic.id) ?? null })),
    slowest,
    changed: changed as { index: number; question: Question; direction: "improved" | "worse" }[],
    profile,
  });
}

export async function listTopicals() {
  const acc = new Map(topicAccuracy(db.attempts).map((t) => [t.topic.id, t]));
  return clone(
    db.topics.map((t) => {
      const total = db.questions.filter((q) => q.topicId === t.id && q.status === "published").length;
      const a = acc.get(t.id);
      return {
        topic: t,
        total,
        answered: Math.min(total, a?.answered ?? 0),
        accuracy: a?.accuracy ?? null,
        lastPractised: a ? db.attempts[1].startedAt : null,
      };
    }),
  );
}

export async function getTopicSession(topicId: string) {
  const topic = db.topics.find((t) => t.id === topicId);
  if (!topic) return null;
  const qs = db.questions.filter((q) => q.topicId === topicId && q.status === "published");
  return clone({ topic, questions: qs.map((q): PracticeQuestion => ({ ...strip(q), answer: null })), passages: db.passages });
}

export async function listDrills() {
  return clone(
    db.tests
      .filter((t) => t.type === "speed")
      .map((t) => {
        const mine = db.attempts.filter((a) => a.testId === t.id);
        const last = mine.at(-1);
        return {
          test: t,
          targetPace: t.questionCount / ((t.durationSeconds ?? 60) / 60),
          lastPace: last ? last.answers.filter((a) => a.selected).length / (last.timeUsedSeconds / 60) : null,
          lastScore: last ? last.scoreTotal : null,
          lastMax: last?.maxTotal ?? null,
          inProgressId: null as string | null,
          lastAttemptId: last?.id ?? null,
        };
      }),
  );
}

export async function listHistory() {
  const groups = new Map<string, Attempt[]>();
  for (const a of allAttempts()) groups.set(a.testId, [...(groups.get(a.testId) ?? []), a]);
  return clone(
    [...groups.entries()]
      .map(([testId, list]) => {
        const sorted = list.sort((a, b) => b.attemptNumber - a.attemptNumber);
        const done = sorted.filter((a) => a.status !== "in_progress");
        return {
          test: testById(testId)!,
          attempts: sorted.map((a) => {
            const prev = done.find((p) => p.attemptNumber === a.attemptNumber - 1);
            return { attempt: a, change: prev && a.scoreTotal !== null ? a.scoreTotal - prev.scoreTotal! : null };
          }),
          best: done.length ? Math.max(...done.map((a) => a.scoreTotal!)) : null,
          lastAt: sorted[0].startedAt,
        };
      })
      .sort((a, b) => b.lastAt.localeCompare(a.lastAt)),
  );
}

export async function getProgress() {
  const done = db.attempts;
  const mocks = done.filter((a) => a.type === "mock").sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const perDay = Array.from({ length: 28 }, (_, i) => {
    const d = new Date(Date.now() - (27 - i) * 86400000);
    const seed = (i * 37) % 11;
    return { label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }), answered: i % 6 === 5 ? 0 : 8 + seed * 4 + (i > 20 ? 20 : 0) };
  });
  const avgTime = (key: SubjectKey) => {
    const xs = done.flatMap((a) => a.answers.filter((x) => db.questionById.get(x.questionId)?.subject === key && x.selected));
    return xs.length ? Math.round(xs.reduce((s, x) => s + x.timeSpentSeconds, 0) / xs.length) : 0;
  };
  return clone({
    mockTrend: mocks.map((a) => ({
      label: `${testById(a.testId)!.name.replace("Mock Exam ", "Mock ")} #${a.attemptNumber}`,
      total: a.scoreTotal!,
      maths: a.sectionScores.find((s) => s.key === "maths")?.score ?? 0,
      english: a.sectionScores.find((s) => s.key === "english")?.score ?? 0,
    })),
    topicAccuracy: topicAccuracy(done).sort((a, b) => a.accuracy - b.accuracy),
    perDay,
    avgTime: { maths: avgTime("maths"), english: avgTime("english") },
    cutoff: currentCutoff((await requireAccount("app")).profile.targetProgram),
  });
}

export async function listMyFlags() {
  return clone(
    db.flags
      .filter((f) => f.userId === db.currentStudent.id)
      .map((f) => ({ flag: f, question: db.questionById.get(f.questionId)! })),
  );
}
export async function listMyFeedback() {
  return clone(db.feedback.filter((f) => f.userId === db.currentStudent.id));
}
export async function getProfilePage() {
  const { profile } = await requireAccount("app");
  return { profile, sessions: clone(db.sessions), programs: clone(db.programs), settings: clone(db.settings) };
}
export async function listNotifications() {
  return clone(db.notifications);
}

const sampleOrder = (number: number, status: BookOrder["status"], hours: number): BookOrder => ({
  id: `order-${number}`, number, items: number === 1002 ? ["maths"] : ["maths", "english", "mock"], fullName: "Ayesha Khan", phone: "0300 1234567", address: "House 12, Street 4, Gulshan-e-Iqbal", city: "Karachi", notes: "", price: number === 1002 ? 2500 : 5000,
  method: "JazzCash", transactionId: `BK${number}77`, status, courier: null, trackingNumber: null, message: null, history: [],
  createdAt: new Date(Date.now() - hours * 3_600_000).toISOString(),
});
export async function listMyOrders(): Promise<BookOrder[] | null> {
  return [];
}
export async function getOrderByLink(): Promise<BookOrder | null> {
  return sampleOrder(1004, "placed", 0);
}
export async function listBookOrders() {
  return [sampleOrder(1003, "placed", 2), sampleOrder(1002, "confirmed", 20), sampleOrder(1001, "delivered", 90)].map((o) => ({ ...o, email: "ayesha@example.com", hasAccount: o.number !== 1002, sameScreenshot: false }));
}

/* ======================= admin ======================= */
export async function getAdminBadges() {
  return {
    orders: 1,
    mail: 1,
    payments: db.payments.filter((p) => p.status === "pending").length,
    flags: new Set(db.flags.filter((f) => f.status === "open" || f.status === "under_review").map((f) => f.questionId)).size,
    feedback: db.feedback.filter((f) => f.status === "new").length,
  };
}

export async function getSiteStats(days: number | null = 30) {
  const daily = (days ? db.dailyStats.slice(-days) : db.dailyStats).map((d, i) => ({ label: d.label, views: 150 + ((i * 37) % 90), visitors: 60 + ((i * 17) % 40) }));
  const visitors = daily.reduce((n, d) => n + d.visitors, 0);
  return { views: daily.reduce((n, d) => n + d.views, 0), visitors, registered: Math.round(visitors * 0.09), buyers: Math.round(visitors * 0.07), since: "2026-12-01" as string | null, daily };
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- the sample numbers don't change with the filters
export async function getAdminStats(days: number | null = 30, round: number | null = null) {
  const approved = db.students.filter((s) => s.status === "approved");
  const revenue = db.payments.filter((p) => p.status === "approved").reduce((s, p) => s + p.amount, 0);
  const byProgram = db.programs.map((p) => ({ name: p.replace("BS ", ""), students: approved.filter((s) => s.targetProgram === p).length }));
  const cityMap = new Map<string, number>();
  approved.forEach((s) => cityMap.set(s.city, (cityMap.get(s.city) ?? 0) + 1));
  const published = db.questions.filter((q) => q.status === "published");
  const sortedByPct = [...published].sort((a, b) => a.percentCorrect - b.percentCorrect);
  return clone({
    totals: {
      approved: approved.length + 212,
      pending: db.students.filter((s) => s.status === "pending").length,
      unpaid: 0,
      rejected: db.students.filter((s) => s.status === "rejected").length,
      revenue: revenue + 212 * db.settings.price + 10000,
      bookRevenue: 7500,
      booksSold: 1,
      singleBooksSold: 1,
      booksToCheck: 1,
      approvalsToday: 5,
      approvalsWeek: 31,
      active7d: 164,
      attemptsToday: 58,
      questionsAnswered: 48210,
    },
    daily: days ? db.dailyStats.slice(-days) : db.dailyStats,
    byProgram,
    byCity: [...cityMap.entries()].map(([name, students]) => ({ name, students: students * 9 })).sort((a, b) => b.students - a.students),
    referrals: db.referralCodes,
    content: {
      bySubject: (["maths", "english"] as SubjectKey[]).map((k) => ({
        subject: k,
        published: db.questions.filter((q) => q.subject === k && q.status === "published").length,
        draft: db.questions.filter((q) => q.subject === k && q.status === "draft").length,
      })),
      openFlags: db.flags.filter((f) => f.status === "open").length,
      oldestOpenFlagDays: 3 as number | null,
      hardest: sortedByPct.slice(0, 5),
      easiest: sortedByPct.slice(-5).reverse(),
      suspicious: published.filter((q) => q.openFlags > 0 || q.percentCorrect < 20).slice(0, 5),
      avgTimeByTopic: db.topics.slice(0, 8).map((t, i) => ({ name: t.name, seconds: 55 + ((i * 23) % 70) })),
    },
  });
}

export async function listPayments() {
  return clone(
    db.payments
      .map((p) => ({ payment: p, student: db.students.find((s) => s.id === p.userId)! }))
      .sort((a, b) => b.payment.createdAt.localeCompare(a.payment.createdAt)),
  );
}

export async function listStudents() {
  return clone(
    db.students.map((s) => ({
      student: s,
      attempts: s.id === db.currentStudent.id ? db.attempts.length : (s.id.length * 3) % 9,
      unpaid: s.status === "pending" && !db.payments.some((p) => p.userId === s.id && p.status === "pending"),
    })),
  );
}

export async function getStudentDetail(id: string) {
  const s = db.students.find((x) => x.id === id);
  if (!s) return null;
  const isMain = s.id === db.currentStudent.id;
  return clone({
    student: s,
    payments: db.payments.filter((p) => p.userId === id),
    attempts: isMain ? db.attempts.map((a) => ({ attempt: a, test: testById(a.testId)! })) : [],
    flags: db.flags.filter((f) => f.userId === id),
    feedback: db.feedback.filter((f) => f.userId === id),
    sessions: isMain ? db.sessions : [{ id: "s-x", deviceLabel: "Chrome on Android", ip: "119.160.xx.xx", lastSeenAt: s.lastLoginAt ?? s.createdAt, current: false }],
    deviceSwitches: s.status === "suspended" ? 6 : isMain ? 2 : 1,
  });
}

export async function listQuestionsAdmin() {
  return clone(db.questions.map((q) => ({ question: q, topic: db.topics.find((t) => t.id === q.topicId)!, usedIn: db.tests.filter((t) => t.questionIds.includes(q.id)).length })));
}
export async function getQuestionAdmin(id: string) {
  const q = db.questionById.get(id);
  if (!q) return null;
  return clone({
    question: q,
    topics: db.topics,
    passages: db.passages,
    versions: [
      { version: 2, changedBy: "Shahkar Admin", at: "2026-11-30T09:12:00Z", note: "Clarified the explanation", keyChanged: false },
      { version: 1, changedBy: "Shahkar Admin", at: "2026-10-12T14:40:00Z", note: "Imported from maths-algebra-oct.xlsx", keyChanged: false },
    ],
  });
}
export async function listImportBatches() {
  return clone(db.importBatches);
}

export async function listTestsAdmin() {
  return clone(
    db.tests.map((t) => ({
      test: t,
      attempts: db.attempts.filter((a) => a.testId === t.id).length * 37,
      warnings: t.questionIds.filter((id) => {
        const q = db.questionById.get(id);
        return q && (q.status !== "published" || q.openFlags > 0);
      }).length,
    })),
  );
}
const blankTest = (): Test => ({
  id: "new", name: "", type: "mock", description: "", durationSeconds: 165 * 60, sections: [], marksCorrect: 4, marksWrong: 0, marksSkipped: 0,
  instantFeedback: false, status: "draft", questionCount: 0, questionIds: [], visibleFrom: null,
});
export async function getTestAdmin(id: string) {
  const t = id === "new" ? blankTest() : testById(id);
  if (!t) return null;
  return clone({
    test: t,
    questions: t.questionIds.map((qid) => db.questionById.get(qid)!),
    bank: db.questions,
    topics: db.topics,
  });
}

export async function listTopicsAdmin() {
  return clone(db.topics.map((t) => ({ topic: t, questions: db.questions.filter((q) => q.topicId === t.id).length })));
}
export async function listCutoffs() {
  return clone(db.cutoffs);
}
export async function listFlagsAdmin() {
  const groups = new Map<string, typeof db.flags>();
  for (const f of db.flags) groups.set(f.questionId, [...(groups.get(f.questionId) ?? []), f]);
  return clone(
    [...groups.entries()].map(([qid, list]) => {
      const q = db.questionById.get(qid)!;
      const dist = q.options.map((o, i) => ({ key: o.key, pct: o.key === q.correctOption ? q.percentCorrect : Math.round(((100 - q.percentCorrect) * [0.5, 0.3, 0.2][i % 3])) }));
      return {
        question: q,
        flags: list.map((f) => ({ ...f, student: db.students.find((s) => s.id === f.userId)?.fullName ?? "Student" })),
        distribution: dist,
        status: (list.some((f) => f.status === "open") ? "open" : list.some((f) => f.status === "under_review") ? "under_review" : list[0].status) as FlagStatus,
      };
    }),
  );
}
export const MAIL_LIMIT = 500;
export async function listMail(): Promise<MailThread[]> {
  const at = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();
  const base = { verified: true, attachments: [], sentBy: null };
  return [
    { email: "sana@example.com", name: "Sana Malik", student: null, messages: [{ ...base, id: "m1", direction: "in", subject: "Payment not approved yet", body: "Hi, I paid last night but my account is still locked. Can you check?", read: false, createdAt: at(2) }] },
    { email: "bilal@example.com", name: "Bilal Ahmed", student: null, messages: [
      { ...base, id: "m2", direction: "in", subject: "Book delivery", body: "Do you deliver to Hyderabad?", read: true, createdAt: at(30) },
      { ...base, id: "m3", direction: "out", subject: "Re: Book delivery", body: "Yes, we do. Delivery is included in the price.", sentBy: "Admin", read: true, createdAt: at(28) },
    ] },
  ];
}
export async function listFeedbackAdmin() {
  return clone(db.feedback.map((f) => ({ feedback: f, student: db.students.find((s) => s.id === f.userId)! })));
}
export async function listAnnouncements() {
  return clone(db.announcements);
}
export async function listReferralCodes() {
  return clone(db.referralCodes);
}
export async function listAuditLog() {
  return clone(db.auditLog);
}
export async function listAdmins() {
  return clone(db.admins);
}

export async function getPassages() {
  return clone(db.passages);
}
export async function findReferralCode(code: string) {
  return db.referralCodes.some((r) => r.active && r.code === code.trim().toUpperCase());
}
