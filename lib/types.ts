/**
 * Domain types. Mirror the database schema in docs/project-overview.md §7.
 * In Step 2 these are replaced/augmented by types generated from Supabase.
 */

export type Role = "student" | "admin" | "reviewer";
export type AccountStatus = "pending" | "approved" | "rejected" | "suspended" | "expired";
export type PaymentStatus = "pending" | "approved" | "rejected";
export type PaymentMethod = "JazzCash" | "Easypaisa" | "Bank transfer";
export type Difficulty = "easy" | "medium" | "hard";
export type OptionKey = "A" | "B" | "C" | "D";
export type QuestionStatus = "draft" | "published" | "archived";
export type TestType = "mock" | "topical" | "speed";
export type AttemptStatus = "in_progress" | "submitted" | "auto_submitted";
export type FlagReason =
  | "wrong_key"
  | "two_correct"
  | "typo"
  | "explanation_wrong"
  | "rendering"
  | "other";
export type FlagStatus = "open" | "under_review" | "fixed" | "no_change";
export type FeedbackCategory = "bug" | "feature" | "content" | "payment" | "other";
export type FeedbackStatus = "new" | "in_progress" | "resolved";
export type PredictorBand = "safe" | "borderline" | "below";
export type SubjectKey = "maths" | "english";

export interface Profile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  institution: string;
  targetProgram: string;
  targetRound: 1 | 2 | 3;
  role: Role;
  status: AccountStatus;
  accessExpiresAt: string | null;
  referralCode: string | null;
  approvedAt: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface Payment {
  id: string;
  userId: string;
  method: PaymentMethod;
  transactionId: string;
  amount: number;
  screenshotUrl: string;
  status: PaymentStatus;
  rejectionReason: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  duplicateWarning?: string;
}

export interface ReferralCode {
  id: string;
  code: string;
  ambassadorName: string;
  commission: number;
  active: boolean;
  /** Everyone who registered with the code. */
  registered: number;
  /** Those whose payment was approved. */
  signups: number;
  revenue: number;
}

export interface Subject {
  key: SubjectKey;
  name: string;
}

export interface Topic {
  id: string;
  subject: SubjectKey;
  area: string;
  name: string;
  description: string;
  order: number;
}

export interface Passage {
  id: string;
  title: string;
  text: string;
}

export interface QuestionOption {
  key: OptionKey;
  text: string;
}

export interface Question {
  id: string;
  code: string; // human-readable ID, e.g. M-0012
  subject: SubjectKey;
  topicId: string;
  passageId: string | null;
  difficulty: Difficulty;
  stem: string;
  /** Signed link for showing the image, and the stored path for saving it again. */
  stemImage?: string;
  stemImagePath?: string | null;
  options: QuestionOption[];
  correctOption: OptionKey;
  explanation: string;
  explanationImage?: string;
  explanationImagePath?: string | null;
  methodTag: string | null;
  estTimeSeconds: number;
  status: QuestionStatus;
  version: number;
  timesAnswered: number;
  percentCorrect: number;
  openFlags: number;
  updatedAt: string;
}

/** What the client receives during a timed test: no key, no explanation (overview §9). */
export type PublicQuestion = Omit<Question, "correctOption" | "explanation" | "explanationImage" | "explanationImagePath" | "stemImagePath" | "methodTag" | "timesAnswered" | "percentCorrect" | "openFlags" | "status" | "version" | "updatedAt">;

/** What a practice answer reveals. */
export type PracticeAnswer = { selected: OptionKey; correctOption: OptionKey; explanation: string; explanationImage?: string };
export type PracticeQuestion = PublicQuestion & { answer: PracticeAnswer | null };

export interface TestSection {
  key: SubjectKey;
  label: string;
  count: number;
}

export interface Test {
  id: string;
  name: string;
  type: TestType;
  description: string;
  durationSeconds: number | null;
  sections: TestSection[];
  marksCorrect: number;
  marksWrong: number;
  marksSkipped: number;
  instantFeedback: boolean;
  status: "draft" | "published";
  questionCount: number;
  /** Filled in for admins only. */
  questionIds: string[];
  visibleFrom: string | null;
}

export interface AttemptAnswer {
  questionId: string;
  selected: OptionKey | null;
  marked: boolean;
  timeSpentSeconds: number;
}

export interface SectionScore {
  key: SubjectKey;
  score: number;
  max: number;
  correct: number;
  wrong: number;
  skipped: number;
}

export interface Attempt {
  id: string;
  userId: string;
  testId: string;
  attemptNumber: number;
  type: TestType;
  status: AttemptStatus;
  startedAt: string;
  deadlineAt: string | null;
  submittedAt: string | null;
  scoreTotal: number | null;
  maxTotal: number;
  sectionScores: SectionScore[];
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  timeUsedSeconds: number;
  answers: AttemptAnswer[];
}

export interface QuestionFlag {
  id: string;
  questionId: string;
  attemptId: string | null;
  userId: string;
  reason: FlagReason;
  comment: string;
  suggestedOption: OptionKey | null;
  status: FlagStatus;
  adminReply: string | null;
  createdAt: string;
}

export interface Feedback {
  id: string;
  userId: string;
  category: FeedbackCategory;
  message: string;
  screenshotUrl: string | null;
  status: FeedbackStatus;
  adminReply: string | null;
  createdAt: string;
}

/** One email in the support inbox, or an admin's reply to one. */
export interface SupportMail {
  id: string;
  direction: "in" | "out";
  subject: string;
  body: string;
  verified: boolean;
  attachments: { id: string; name: string; size: number | null }[];
  sentBy: string | null;
  read: boolean;
  createdAt: string;
}
/** Everything exchanged with one address. Messages are oldest first. */
export interface MailThread {
  email: string;
  name: string;
  student: { id: string; name: string } | null;
  messages: SupportMail[];
}

export interface Cutoff {
  id: string;
  program: string;
  round: 1 | 2 | 3;
  year: number;
  mathsCutoff: number;
  englishCutoff: number;
  totalCutoff: number;
  mathsMax: number;
  englishMax: number;
  totalMax: number;
  sourceUrl: string;
  isCurrent: boolean;
}

export interface Announcement {
  id: string;
  text: string;
  type: "info" | "warning";
  activeFrom: string;
  activeTo: string;
}

export interface UserSession {
  id: string;
  deviceLabel: string;
  ip: string;
  lastSeenAt: string;
  current: boolean;
}

export interface AuditEntry {
  id: string;
  actor: string;
  action: string;
  entity: string;
  entityId: string;
  summary: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  createdAt: string;
}

export interface Notification {
  id: string;
  type: "rescored" | "flag_resolved" | "feedback_reply" | "announcement" | "book_order";
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

export type OrderStatus = "placed" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled";

export type BookId = "maths" | "english" | "mock";

export interface BookOrder {
  id: string;
  number: number;
  items: BookId[];
  fullName: string;
  phone: string;
  address: string;
  city: string;
  notes: string;
  price: number;
  method: PaymentMethod;
  transactionId: string;
  status: OrderStatus;
  courier: string | null;
  trackingNumber: string | null;
  /** From the admin to the student. Always there when an order is cancelled. */
  message: string | null;
  history: { status: OrderStatus; at: string }[];
  createdAt: string;
}

export interface ImportBatch {
  id: string;
  fileName: string;
  uploadedBy: string;
  totalRows: number;
  importedRows: number;
  errorRows: number;
  status: "draft" | "published" | "rolled_back";
  createdAt: string;
}

export interface Settings {
  price: number;
  /** All three printed books together. `open` switches every book order on or off. */
  bookPack: { price: number; fullPrice: number; open: boolean };
  /** Each book bought on its own. */
  bookPrices: Record<BookId, number>;
  accessMonths: number;
  maxDevices: number;
  refundText: string;
  paymentAccounts: { method: PaymentMethod; title: string; number: string }[];
  predictorBand: number;
  /** Test day per round (ISO date), or null while IBA hasn't announced it. */
  roundDates: Record<1 | 2 | 3, string | null>;
  testDefaults: { minutes: number; maths: number; english: number; correct: number; wrong: number; skipped: number };
  emailTemplates: Record<"approval" | "rejection", { subject: string; body: string }>;
}
