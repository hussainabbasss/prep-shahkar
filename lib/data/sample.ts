/**
 * SAMPLE data for Step 1 (UI on sample data). Every name, number and cut-off here is made up.
 * Replaced by Supabase in Step 2.
 */
import type {
  Announcement,
  Attempt,
  AttemptAnswer,
  AuditEntry,
  Cutoff,
  Feedback,
  ImportBatch,
  Notification,
  OptionKey,
  Payment,
  PaymentMethod,
  Profile,
  QuestionFlag,
  ReferralCode,
  Settings,
  Test,
  TestType,
  UserSession,
} from "@/lib/types";
import { defaultSettings } from "@/lib/settings";
import { programs } from "@/lib/programs";
import { scoreAttempt } from "@/lib/scoring";
import { englishQuestions, mathsQuestions, questions, topics, passages } from "./questions";

export { questions, topics, passages };
export const questionById = new Map(questions.map((q) => [q.id, q]));

/* ---------------- deterministic random ---------------- */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------- settings ---------------- */
export const settings: Settings = {
  ...defaultSettings,
  price: 1000,
  paymentAccounts: [
    { method: "JazzCash", title: "Shahkar Prep", number: "0300 0000000" },
    { method: "Easypaisa", title: "Shahkar Prep", number: "0345 0000000" },
    { method: "Bank transfer", title: "Shahkar Prep · Sample Bank", number: "PK00 SAMP 0000 0000 0000 0000" },
  ],
  roundDates: { 1: "2027-02-14", 2: "2027-04-11", 3: "2027-06-06" },
};

export { programs };

/* ---------------- tests ---------------- */
const mockSections = [
  { key: "maths" as const, label: "Maths", count: 45 },
  { key: "english" as const, label: "English", count: 45 },
];
const pubMaths = mathsQuestions.filter((q) => q.status === "published").slice(0, 45).map((q) => q.id);
const pubEnglish = englishQuestions.slice(0, 45).map((q) => q.id);
const rotate = <T,>(arr: T[], n: number) => [...arr.slice(n), ...arr.slice(0, n)];
const keepPassagesTogether = (ids: string[]) => {
  // Reading-comprehension questions must stay grouped with their passage.
  const rc = ids.filter((id) => questionById.get(id)?.passageId);
  const rest = ids.filter((id) => !questionById.get(id)?.passageId);
  return [...rc, ...rest];
};

const mock = (id: string, name: string, n: number, extra: Partial<Test> = {}): Test => ({
  id,
  name,
  type: "mock",
  description: "Full IBA-pattern paper: 45 Maths + 45 English, 2 h 45 min, no negative marking.",
  durationSeconds: 9900,
  sections: mockSections,
  marksCorrect: 4,
  marksWrong: 0,
  marksSkipped: 0,
  instantFeedback: false,
  status: "published",
  questionIds: [...rotate(pubMaths, n * 7), ...keepPassagesTogether(rotate(pubEnglish, n * 5))],
  questionCount: 90,
  visibleFrom: null,
  ...extra,
});

const drill = (id: string, name: string, description: string, ids: string[], minutes: number, type: TestType = "speed"): Test => {
  const qs = ids.map((i) => questionById.get(i)!);
  const maths = qs.filter((q) => q.subject === "maths").length;
  const english = qs.length - maths;
  return {
    id,
    name,
    type,
    description,
    durationSeconds: minutes ? minutes * 60 : null,
    sections: [
      ...(maths ? [{ key: "maths" as const, label: "Maths", count: maths }] : []),
      ...(english ? [{ key: "english" as const, label: "English", count: english }] : []),
    ],
    marksCorrect: 4,
    marksWrong: 0,
    marksSkipped: 0,
    instantFeedback: false,
    status: "published",
    questionIds: ids,
    questionCount: ids.length,
    visibleFrom: null,
  };
};

const byTopic = (topicId: string) => questions.filter((q) => q.topicId === topicId && q.status === "published").map((q) => q.id);

export const tests: Test[] = [
  mock("mock-1", "Mock Exam 1", 0),
  mock("mock-2", "Mock Exam 2", 1),
  mock("mock-3", "Mock Exam 3", 2, { visibleFrom: "2026-12-20T00:00:00+05:00" }),
  mock("mock-4", "Mock Exam 4", 3, { status: "draft" }),
  drill("speed-pct", "Percentages sprint", "10 percentage questions in 12 minutes.", byTopic("t-pct").slice(0, 10), 12),
  drill("speed-lin", "Linear equations sprint", "10 equations in 12 minutes.", byTopic("t-lin1").slice(0, 10), 12),
  drill("speed-vocab", "Vocabulary blitz", "15 synonyms and antonyms in 9 minutes.", [...byTopic("t-syn").slice(0, 8), ...byTopic("t-ant").slice(0, 7)], 9),
  drill("speed-mixed", "Mixed sprint", "20 mixed questions at full-paper pace.", [...pubMaths.slice(20, 30), ...pubEnglish.slice(16, 26)], 37),
];

/* ---------------- people ---------------- */
const first = ["Ayesha", "Hamza", "Zainab", "Bilal", "Fatima", "Usman", "Maryam", "Ali", "Hira", "Saad", "Mahnoor", "Daniyal", "Iqra", "Faizan", "Areeba", "Taha", "Noor", "Rayyan", "Sana", "Ibrahim", "Laiba", "Omer", "Alina", "Shahzaib", "Eman", "Haris", "Anaya", "Zaid", "Kinza", "Arham", "Rida", "Mustafa", "Hafsa", "Abdullah", "Mehwish", "Sameer"];
const last = ["Siddiqui", "Khan", "Qureshi", "Sheikh", "Malik", "Ahmed", "Raza", "Hussain", "Baig", "Farooqui", "Memon", "Abbasi"];
const cities = ["Karachi", "Karachi", "Karachi", "Hyderabad", "Lahore", "Islamabad", "Quetta", "Sukkur"];
const schools = ["Karachi Grammar School", "Habib Public School", "Nixor College", "Bay View Academy", "Aga Khan Higher Secondary", "PECHS Girls College", "DA Degree College", "The Lyceum"];
const methods: PaymentMethod[] = ["JazzCash", "Easypaisa", "Bank transfer"];

const r = rng(42);
const pick = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)];
/** Sample dates count back from today, so mock mode never looks out of date. */
const TODAY = new Date().setUTCHours(6, 0, 0, 0);
const day = (d: number) => new Date(TODAY - d * 86400000).toISOString();
const addMonths = (iso: string, m: number) => {
  const d = new Date(iso);
  d.setUTCMonth(d.getUTCMonth() + m);
  return d.toISOString();
};

const statusFor = (i: number): Profile["status"] =>
  i === 0 ? "approved" : i < 7 ? "pending" : i < 9 ? "rejected" : i === 9 ? "suspended" : i === 10 ? "expired" : "approved";

export const students: Profile[] = first.map((f, i) => {
  const status = statusFor(i);
  const created = day(i === 0 ? 63 : i < 7 ? i * 0.3 : 5 + ((i * 7) % 80));
  const approvedAt = status === "approved" || status === "suspended" ? day(i === 0 ? 62 : 3 + ((i * 7) % 78)) : status === "expired" ? day(200) : null;
  return {
    id: `u-${i + 1}`,
    fullName: `${f} ${i === 0 ? "Siddiqui" : pick(last)}`,
    email: `${f.toLowerCase()}.${i + 1}@example.com`,
    phone: `03${String(10 + ((i * 17) % 40)).padStart(2, "0")} ${String(1000000 + i * 7919).slice(0, 7)}`,
    city: i === 0 ? "Karachi" : pick(cities),
    institution: i === 0 ? "Nixor College" : pick(schools),
    targetProgram: i === 0 ? "BBA" : pick(programs),
    targetRound: ((i % 3) + 1) as 1 | 2 | 3,
    role: "student",
    status,
    accessExpiresAt: approvedAt ? addMonths(approvedAt, 6) : null,
    referralCode: i % 4 === 0 ? "NIXOR10" : i % 5 === 0 ? "HUSNA" : null,
    approvedAt,
    lastLoginAt: status === "approved" ? day((i * 3) % 12) : null,
    createdAt: created,
  };
});

export const admins: Profile[] = [
  { ...students[0], id: "admin-1", fullName: "Shahkar Admin", email: "admin@example.com", role: "admin", status: "approved", referralCode: null, city: "Karachi", institution: "-", targetProgram: "-" },
];

export const currentStudent = students[0];
export const currentAdmin = admins[0];

export const payments: Payment[] = students.map((s, i) => ({
  id: `pay-${i + 1}`,
  userId: s.id,
  method: pick(methods),
  transactionId: `${["JC", "EP", "BT"][i % 3]}${String(80000000 + i * 104729).slice(0, 8)}`,
  amount: i === 4 ? 800 : settings.price,
  screenshotUrl: "/sample/payment-screenshot.svg",
  status: s.status === "pending" ? "pending" : s.status === "rejected" ? "rejected" : "approved",
  rejectionReason: s.status === "rejected" ? (i === 7 ? "The transaction ID doesn't match the screenshot." : "The amount paid is less than the course price.") : null,
  reviewedBy: s.status === "pending" ? null : "Shahkar Admin",
  reviewedAt: s.approvedAt,
  createdAt: s.createdAt,
  duplicateWarning: i === 3 ? "Transaction ID matches pay-12 (approved 14 Nov)" : i === 5 ? "Screenshot looks identical to pay-20" : undefined,
}));

export const referralCodes: ReferralCode[] = [
  { id: "rc-1", code: "NIXOR10", ambassadorName: "Hira Baig", commission: 100, active: true, registered: 11, signups: 9, revenue: 9000 },
  { id: "rc-2", code: "HUSNA", ambassadorName: "Husna Memon", commission: 100, active: true, registered: 6, signups: 6, revenue: 6000 },
  { id: "rc-3", code: "LYCEUM", ambassadorName: "Taha Raza", commission: 80, active: false, registered: 2, signups: 2, revenue: 2000 },
];

/* ---------------- attempts ---------------- */
function makeAnswers(test: Test, seed: number, accuracy: { maths: number; english: number }, answeredShare = 0.95): AttemptAnswer[] {
  const rr = rng(seed);
  return test.questionIds.map((id) => {
    const q = questionById.get(id)!;
    const acc = accuracy[q.subject];
    const roll = rr();
    let selected: OptionKey | null;
    if (rr() > answeredShare) selected = null;
    else if (roll < acc) selected = q.correctOption;
    else {
      const wrong = q.options.map((o) => o.key).filter((k) => k !== q.correctOption);
      selected = wrong[Math.floor(rr() * wrong.length)];
    }
    return {
      questionId: id,
      selected,
      marked: rr() < 0.06,
      timeSpentSeconds: Math.round((q.subject === "maths" ? 70 : 45) + rr() * (q.subject === "maths" ? 120 : 70)),
    };
  });
}

function makeAttempt(id: string, testId: string, attemptNumber: number, startedDaysAgo: number, seed: number, accuracy: { maths: number; english: number }, answeredShare?: number): Attempt {
  const test = tests.find((t) => t.id === testId)!;
  const answers = makeAnswers(test, seed, accuracy, answeredShare);
  const s = scoreAttempt(test, answers, questionById);
  const timeUsed = Math.min(test.durationSeconds ?? 99999, answers.reduce((t, a) => t + a.timeSpentSeconds, 0));
  const started = day(startedDaysAgo);
  return {
    id,
    userId: currentStudent.id,
    testId,
    attemptNumber,
    type: test.type,
    status: "submitted",
    startedAt: started,
    deadlineAt: test.durationSeconds ? new Date(new Date(started).getTime() + test.durationSeconds * 1000).toISOString() : null,
    submittedAt: new Date(new Date(started).getTime() + timeUsed * 1000).toISOString(),
    scoreTotal: s.total,
    maxTotal: s.max,
    sectionScores: s.sections,
    correctCount: s.correct,
    wrongCount: s.wrong,
    skippedCount: s.skipped,
    timeUsedSeconds: timeUsed,
    answers,
  };
}

export const attempts: Attempt[] = [
  makeAttempt("att-1", "mock-1", 1, 26, 11, { maths: 0.55, english: 0.66 }, 0.9),
  makeAttempt("att-2", "mock-1", 2, 12, 23, { maths: 0.68, english: 0.66 }, 0.97),
  makeAttempt("att-4", "speed-pct", 1, 9, 5, { maths: 0.8, english: 0 }),
  makeAttempt("att-5", "speed-vocab", 1, 4, 8, { maths: 0, english: 0.73 }),
  makeAttempt("att-6", "mock-2", 1, 2, 31, { maths: 0.7, english: 0.71 }, 0.98),
];

/** The in-progress attempt used by the test-taking screen. Its deadline is set relative to "now". */
export function inProgressAttempt(): Attempt {
  const test = tests.find((t) => t.id === "mock-2")!;
  const answers = makeAnswers(test, 77, { maths: 0.7, english: 0.7 }, 1).map((a, i) =>
    i < 11 || [12, 14, 15, 16, 18, 21].includes(i) ? a : { ...a, selected: null, timeSpentSeconds: 0, marked: false },
  );
  answers[2].marked = true;
  answers[8].marked = true;
  answers[13] = { ...answers[13], selected: null, marked: true };
  answers[16].marked = true;
  const now = Date.now();
  return {
    id: "att-3",
    userId: currentStudent.id,
    testId: test.id,
    attemptNumber: 2,
    type: "mock",
    status: "in_progress",
    startedAt: new Date(now - (9900 - 4360) * 1000).toISOString(),
    deadlineAt: new Date(now + 4360 * 1000).toISOString(),
    submittedAt: null,
    scoreTotal: null,
    maxTotal: 360,
    sectionScores: [],
    correctCount: 0,
    wrongCount: 0,
    skippedCount: 0,
    timeUsedSeconds: 9900 - 4360,
    answers,
  };
}

/* ---------------- cut-offs (sample values) ---------------- */
const cut = (id: string, program: string, maths: number, english: number, total: number, isCurrent = true, year = 2026, round: 1 | 2 | 3 = 1): Cutoff => ({
  id, program, round, year, mathsCutoff: maths, englishCutoff: english, totalCutoff: total,
  mathsMax: 180, englishMax: 180, totalMax: 360, sourceUrl: "https://example.com/sample-cutoff-source", isCurrent,
});
export const cutoffs: Cutoff[] = [
  cut("c-1", "BBA", 96, 100, 212),
  cut("c-2", "BS Computer Science", 112, 92, 220),
  cut("c-3", "BS Accounting & Finance", 100, 96, 208),
  cut("c-4", "BS Economics", 92, 96, 200),
  cut("c-5", "BS Economics & Mathematics", 108, 88, 204),
  cut("c-6", "BS Social Sciences & Liberal Arts", 80, 104, 196),
  cut("c-7", "BBA", 92, 96, 204, false, 2025),
  cut("c-8", "BBA", 100, 100, 216, false, 2026, 2),
];

/* ---------------- flags, feedback, notifications ---------------- */
export const flags: QuestionFlag[] = [
  { id: "f-1", questionId: questions[3].id, attemptId: "att-2", userId: "u-1", reason: "wrong_key", comment: "I think the vertex is (3, 4) but the key says otherwise in my review.", suggestedOption: "A", status: "under_review", adminReply: null, createdAt: day(10) },
  { id: "f-2", questionId: questions[14].id, attemptId: "att-1", userId: "u-1", reason: "explanation_wrong", comment: "The explanation skips a step.", suggestedOption: null, status: "fixed", adminReply: "Thanks, we added the missing step to the explanation.", createdAt: day(22) },
  { id: "f-3", questionId: questions[60].id, attemptId: "att-1", userId: "u-1", reason: "typo", comment: "", suggestedOption: null, status: "no_change", adminReply: "The spelling follows British English, so no change is needed.", createdAt: day(24) },
  { id: "f-4", questionId: questions[3].id, attemptId: null, userId: "u-14", reason: "wrong_key", comment: "Option A is right.", suggestedOption: "A", status: "open", adminReply: null, createdAt: day(3) },
  { id: "f-5", questionId: questions[14].id, attemptId: null, userId: "u-19", reason: "two_correct", comment: "B and C both look right to me.", suggestedOption: "C", status: "open", adminReply: null, createdAt: day(1) },
  { id: "f-6", questionId: questions[50].id, attemptId: null, userId: "u-22", reason: "rendering", comment: "The fraction didn't show on my phone.", suggestedOption: null, status: "open", adminReply: null, createdAt: day(0.5) },
];

export const feedback: Feedback[] = [
  { id: "fb-1", userId: "u-1", category: "feature", message: "Could the timer be hidden on mobile? It makes me anxious.", screenshotUrl: null, status: "resolved", adminReply: "Good idea. You can now tap the timer to hide it; it comes back at 10 minutes.", createdAt: day(20) },
  { id: "fb-2", userId: "u-1", category: "content", message: "More reading comprehension practice please.", screenshotUrl: null, status: "in_progress", adminReply: null, createdAt: day(6) },
  { id: "fb-3", userId: "u-15", category: "bug", message: "The review page jumped to the top when I changed filters.", screenshotUrl: "/sample/payment-screenshot.svg", status: "new", adminReply: null, createdAt: day(1) },
  { id: "fb-4", userId: "u-21", category: "payment", message: "I paid twice by mistake, can you check?", screenshotUrl: "/sample/payment-screenshot.svg", status: "new", adminReply: null, createdAt: day(0.4) },
  { id: "fb-5", userId: "u-30", category: "other", message: "Is there a WhatsApp group for students?", screenshotUrl: null, status: "new", adminReply: null, createdAt: day(2) },
];

export const notifications: Notification[] = [
  { id: "n-1", type: "flag_resolved", title: "Your report was answered", body: "We added the missing step to the explanation you flagged.", readAt: null, createdAt: day(1) },
  { id: "n-2", type: "rescored", title: "Mock Exam 1 was re-scored", body: "An answer key was corrected. Your attempt 1 score changed from 208 to 212.", readAt: null, createdAt: day(3) },
  { id: "n-3", type: "announcement", title: "Mock Exam 3 unlocks soon", body: "Take Mock Exam 2 first so you can compare.", readAt: day(4), createdAt: day(5) },
];

export const announcements: Announcement[] = [
  { id: "an-1", text: "Mock Exam 3 unlocks soon. Take Mock Exam 2 first so you can compare.", type: "info", activeFrom: day(5), activeTo: day(-16) },
  { id: "an-2", text: "Payments made on Sunday are verified on Monday morning.", type: "warning", activeFrom: day(40), activeTo: day(30) },
];

export const sessions: UserSession[] = [
  { id: "s-1", deviceLabel: "Chrome on Windows", ip: "39.57.xx.xx", lastSeenAt: new Date().toISOString(), current: true },
  { id: "s-2", deviceLabel: "Safari on iPhone", ip: "182.185.xx.xx", lastSeenAt: day(1), current: false },
];

export const auditLog: AuditEntry[] = [
  { id: "al-1", actor: "Shahkar Admin", action: "payment.approve", entity: "payment", entityId: "pay-12", summary: "Approved payment from Omer Khan (Rs 1,000)", createdAt: day(0.2) },
  { id: "al-2", actor: "Shahkar Admin", action: "question.answer_key", entity: "question", entityId: "M-0015", summary: "Changed answer key of M-0015 from B to C", before: { correctOption: "B" }, after: { correctOption: "C" }, createdAt: day(3) },
  { id: "al-3", actor: "Shahkar Admin", action: "attempt.rescore", entity: "question", entityId: "M-0015", summary: "Re-scored 42 attempts that included M-0015", createdAt: day(3) },
  { id: "al-4", actor: "Shahkar Admin", action: "payment.reject", entity: "payment", entityId: "pay-8", summary: "Rejected payment from Rayyan Malik: transaction ID doesn't match", createdAt: day(4) },
  { id: "al-5", actor: "Shahkar Admin", action: "student.suspend", entity: "profile", entityId: "u-10", summary: "Suspended Saad Hussain: account shared across 6 devices", createdAt: day(6) },
  { id: "al-6", actor: "Shahkar Admin", action: "settings.update", entity: "settings", entityId: "price", summary: "Changed price from Rs 900 to Rs 1,000", before: { price: 900 }, after: { price: 1000 }, createdAt: day(30) },
  { id: "al-7", actor: "Shahkar Admin", action: "import.publish", entity: "import_batch", entityId: "ib-2", summary: "Published import batch english-vocab-nov.xlsx (29 questions)", createdAt: day(14) },
];

export const importBatches: ImportBatch[] = [
  { id: "ib-1", fileName: "maths-algebra-oct.xlsx", uploadedBy: "Shahkar Admin", totalRows: 48, importedRows: 46, errorRows: 2, status: "published", createdAt: day(40) },
  { id: "ib-2", fileName: "english-vocab-nov.xlsx", uploadedBy: "Shahkar Admin", totalRows: 30, importedRows: 29, errorRows: 1, status: "published", createdAt: day(14) },
  { id: "ib-3", fileName: "geometry-batch-3.csv", uploadedBy: "Shahkar Admin", totalRows: 25, importedRows: 25, errorRows: 0, status: "draft", createdAt: day(1) },
];

/* ---------------- admin time series ---------------- */
export const dailyStats = Array.from({ length: 30 }, (_, i) => {
  const rr = rng(100 + i);
  const d = new Date(TODAY - (29 - i) * 86400000);
  const approvals = Math.round(2 + rr() * 6 + i / 6);
  return {
    date: d.toISOString().slice(0, 10),
    label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }),
    approvals,
    revenue: approvals * settings.price,
    mock: Math.round(8 + rr() * 14 + i / 2),
    topical: Math.round(20 + rr() * 30 + i),
    speed: Math.round(6 + rr() * 10),
    avgMock: Math.round(196 + i * 0.9 + rr() * 14),
  };
});

