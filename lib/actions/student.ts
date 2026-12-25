"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireAccount } from "@/lib/auth/account";
import { isMock } from "@/lib/auth/mock-flag";
import { readImage } from "@/lib/auth/payment";
import { questionById } from "@/lib/data/sample";
import { mediaUrls } from "@/lib/media";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { AttemptAnswer, FlagReason, OptionKey, PracticeAnswer } from "@/lib/types";
import { failed, type Result } from "./result";

/** Student actions. The database functions check access, ownership and time; nothing here is trusted from the browser. */
const id = z.uuid();
const option = z.enum(["A", "B", "C", "D"]);
const bad = { ok: false as const, message: "Something looks wrong with that. Refresh and try again." };

export async function startTest(testId: string): Promise<Result<{ to: string }>> {
  if (isMock) return { ok: true, to: "/app/attempt/att-3" };
  if (!id.safeParse(testId).success) return bad;
  const { data, error } = await (await createClient()).rpc("start_attempt", { p_test_id: testId });
  return error ? failed(error, "We couldn't start the test. Try again.") : { ok: true, to: `/app/attempt/${data}` };
}

const answers = z.array(z.object({ questionId: id, selected: option.nullable(), marked: z.boolean(), timeSpentSeconds: z.number().int().min(0).max(86_400) })).min(1).max(300);

/** `closed` means the test is over, so the browser should stop trying and open the result. */
export async function saveAnswers(attemptId: string, changed: AttemptAnswer[]): Promise<{ ok: true } | { ok: false; closed: boolean }> {
  if (isMock) return { ok: true };
  const parsed = answers.safeParse(changed);
  if (!parsed.success || !id.safeParse(attemptId).success) return { ok: false, closed: false };
  const { error } = await (await createClient()).rpc("save_answers", {
    p_attempt_id: attemptId,
    p_answers: parsed.data.map((a) => ({ question_id: a.questionId, selected: a.selected, marked: a.marked, time_spent: a.timeSpentSeconds })),
  });
  if (!error) return { ok: true };
  const closed = ["ATTEMPT_CLOSED", "TIME_UP"].includes(error.message);
  if (!closed) console.error("saving answers failed:", error.message);
  return { ok: false, closed };
}

export async function submitAttempt(attemptId: string): Promise<Result<{ to: string }>> {
  if (isMock) return { ok: true, to: "/app/attempt/att-6/result" };
  if (!id.safeParse(attemptId).success) return bad;
  const { error } = await (await createClient()).rpc("submit_attempt", { p_attempt_id: attemptId });
  if (error) return failed(error, "We couldn't submit your test. Your answers are safe; try again.");
  revalidatePath("/app", "layout");
  return { ok: true, to: `/app/attempt/${attemptId}/result` };
}

export async function answerPractice(questionId: string, selected: OptionKey, seconds: number): Promise<Result<{ answer: PracticeAnswer }>> {
  if (isMock) {
    const q = questionById.get(questionId);
    return q ? { ok: true, answer: { selected, correctOption: q.correctOption, explanation: q.explanation } } : bad;
  }
  if (!id.safeParse(questionId).success || !option.safeParse(selected).success) return bad;
  const { data, error } = await (await createClient()).rpc("answer_practice", { p_question_id: questionId, p_selected: selected, p_time_spent: Math.round(Number(seconds) || 0) });
  if (error) return failed(error, "That answer didn't save. Check your connection and try again.");
  const image = data.explanation_image_path && (await mediaUrls([data.explanation_image_path])).get(data.explanation_image_path);
  return { ok: true, answer: { selected: data.selected_option, correctOption: data.correct_option, explanation: data.explanation, explanationImage: image || undefined } };
}

export async function resetPractice(topicId: string): Promise<Result> {
  if (isMock) return { ok: true };
  if (!id.safeParse(topicId).success) return bad;
  const { error } = await (await createClient()).rpc("reset_practice", { p_topic_id: topicId });
  if (error) return failed(error);
  revalidatePath("/app/topicals", "layout");
  return { ok: true };
}

const report = z.object({
  questionId: id, attemptId: id.nullable(), reason: z.enum(["wrong_key", "two_correct", "typo", "explanation_wrong", "rendering", "other"]),
  comment: z.string().max(2000, "Keep your comment under 2,000 characters."), option: option.nullable(),
});
export async function reportQuestion(input: { questionId: string; attemptId: string | null; reason: FlagReason; comment: string; option: OptionKey | null }): Promise<Result> {
  if (isMock) return { ok: true };
  const p = report.safeParse(input);
  if (!p.success) return p.error.issues[0].path[0] === "comment" ? { ok: false, message: p.error.issues[0].message } : bad;
  const { error } = await (await createClient()).rpc("report_question", {
    p_question_id: p.data.questionId, p_attempt_id: p.data.attemptId, p_reason: p.data.reason, p_comment: p.data.comment, p_option: p.data.option,
  });
  return error ? failed(error, "Your report didn't send. Try again.") : { ok: true };
}

export async function sendFeedback(form: FormData): Promise<Result> {
  const { profile } = await requireAccount("app");
  const p = z.object({ category: z.enum(["bug", "feature", "content", "payment", "other"]), message: z.string().trim().min(10).max(4000, "Keep your message under 4,000 characters.") })
    .safeParse({ category: form.get("category"), message: form.get("message") });
  if (!p.success) return { ok: false, message: p.error.issues[0].message };
  const file = form.get("screenshot");
  if (isMock) return { ok: true };
  let path: string | null = null;
  const bucket = createAdminClient().storage.from("feedback-media");
  if (file instanceof File && file.size > 0) {
    const shot = await readImage(file);
    if (!shot.ok) return shot;
    path = `${profile.id}/${randomUUID()}.webp`;
    const { error } = await bucket.upload(path, shot.image, { contentType: "image/webp" });
    if (error) return failed(error, "We couldn't upload your screenshot. Try again.");
  }
  const { error } = await (await createClient()).rpc("send_feedback", { p_category: p.data.category, p_message: p.data.message, p_screenshot_path: path });
  if (error) {
    if (path) await bucket.remove([path]);
    return failed(error, "Your feedback didn't send. Try again.");
  }
  revalidatePath("/app/feedback");
  return { ok: true };
}

export async function markNotificationsRead(): Promise<void> {
  if (isMock) return;
  const { profile } = await requireAccount("app");
  const { error } = await (await createClient()).from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", profile.id).is("read_at", null);
  if (error) console.error("marking notifications read failed:", error.message);
}
