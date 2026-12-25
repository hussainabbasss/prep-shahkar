import { requireAccount } from "@/lib/auth/account";
import { isMock } from "@/lib/auth/mock-flag";
import { getAttemptResult, getTopics } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import { attemptPdf } from "@/lib/pdf/attempt-pdf";
import { allow } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

/** The PDF of one finished attempt (overview §5.7). Only the student who took it can open it. */
export async function GET(request: Request, { params }: { params: Promise<{ attemptId: string }> }) {
  const { profile } = await requireAccount("app");
  const { attemptId } = await params;
  const include = new Set((new URL(request.url).searchParams.get("include") ?? "wrong,skipped").split(","));
  if (!isMock && !(await allow(`pdf:${profile.id}`, 30, 3600))) return new Response("Too many PDFs in the last hour. Try again later.", { status: 429 });

  const [r, topics] = await Promise.all([getAttemptResult(attemptId), getTopics()]);
  if (!r) return new Response("Attempt not found.", { status: 404 });
  const items = r.questions
    .map((question, index) => ({ question, answer: r.attempt.answers[index], index }))
    .filter(({ question: q, answer: a }) =>
      include.has(a.selected === null ? "skipped" : a.selected === q.correctOption ? "correct" : "wrong") || (include.has("marked") && a.marked));
  if (!items.length) return new Response("No questions match.", { status: 400 });

  const pdf = await attemptPdf({
    title: `${r.test.name}: review`,
    subtitle: `Attempt ${r.attempt.attemptNumber}  ·  ${r.attempt.scoreTotal} / ${r.attempt.maxTotal}  ·  ${formatDateTime(r.attempt.submittedAt)}  ·  ${items.length} question${items.length === 1 ? "" : "s"}`,
    student: { name: profile.fullName, email: profile.email },
    items, passages: r.passages, topicName: (id) => topics.find((t) => t.id === id)?.name ?? "",
  });
  const file = `${r.test.name} attempt ${r.attempt.attemptNumber}`.replace(/[^\w -]+/g, "").trim().replace(/\s+/g, "-").toLowerCase() || "review";
  return new Response(new Uint8Array(pdf), {
    headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="shahkar-prep-${file}.pdf"`, "cache-control": "private, no-store" },
  });
}
