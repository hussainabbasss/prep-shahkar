import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";

import { expect, test, type Page } from "@playwright/test";
import { create as createFont, type Font } from "fontkit";

import { approved, createAccount, db, must, signedIn } from "./accounts";
import { watchErrors } from "./helpers";
import { at, ids } from "./seed";

/** A page signed in as a new student, so specs running side by side don't share attempts. */
async function asStudent(page: Page, name: string) {
  const a = await createAccount(name, approved());
  await page.goto("/login");
  await page.getByLabel("Email").fill(a.email);
  await page.getByLabel("Password", { exact: true }).fill(a.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/app$/);
  return a;
}
/** How many letters with a visible shape each font embedded in a PDF has. */
function drawnLetters(pdf: Buffer) {
  const raw = pdf.toString("latin1");
  return [...raw.matchAll(/\/FontFile2 (\d+) 0 R/g)].map(([, id]) => {
    const at = raw.search(new RegExp(`\\n${id} 0 obj`));
    const length = Number(/\/Length (\d+)/.exec(raw.slice(at, at + 200))![1]);
    const from = raw.indexOf("stream", at) + "stream\n".length;
    const font = createFont(inflateSync(pdf.subarray(from, from + length))) as Font;
    return Array.from({ length: font.numGlyphs }, (_, i) => { try { return font.getGlyph(i).path.commands.length; } catch { return 0; } }).filter(Boolean).length;
  });
}
const attemptId = (page: Page) => page.url().match(/attempt\/([0-9a-f-]{36})/)![1];
const saved = async (id: string) => (await db.from("attempt_answers").select("position, selected_option, marked_for_review, time_spent_seconds").eq("attempt_id", id).order("position")).data!;

test("take a mock: answer, mark, move, reload, submit, see the result", async ({ page }) => {
  test.setTimeout(120_000);
  const watch = watchErrors(page);
  await asStudent(page, "exam");
  await page.goto(at("/app/mocks/:mock"));
  await page.getByRole("button", { name: "Start Mock Exam 1" }).click();
  await expect(page).toHaveURL(/\/app\/attempt\/[0-9a-f-]{36}$/);
  const id = attemptId(page);
  await expect(page.getByRole("timer")).toContainText(/02:4\d:\d\d/);
  const position = page.getByText(/^Question \d+ of 90/);
  await expect(position).toHaveText(/Question 1 of 90/);

  // Keyboard: A selects, A again clears, M marks
  const optionA = page.getByRole("radio", { name: /Option A/ });
  await page.keyboard.press("a");
  await expect(optionA).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("a");
  await expect(optionA).toHaveAttribute("aria-checked", "false");
  await optionA.click();
  await page.keyboard.press("m");
  await expect(page.getByRole("button", { name: "Question 1, answered and marked for review, current" })).toBeVisible();
  await page.waitForTimeout(1500);
  await page.keyboard.press("ArrowRight");
  await expect(position).toHaveText(/Question 2 of 90/);
  await page.keyboard.press("b");
  await expect.poll(async () => (await saved(id)).slice(0, 2).map((x) => [x.selected_option, x.marked_for_review])).toEqual([["A", true], ["B", false]]);
  expect((await saved(id))[0].time_spent_seconds).toBeGreaterThan(0);

  // Reload: everything comes back
  await page.reload();
  await expect(position).toHaveText(/Question 3 of 90/);
  await expect(page.getByRole("button", { name: /^Question 1, answered and marked/ })).toBeVisible();

  // Jump into English: passage beside the question, palette in a drawer
  await page.getByRole("button", { name: /^Question 46,/ }).click();
  await expect(position).toHaveText(/Question 46 of 90 · English/);
  await expect(page.getByRole("region", { name: /Passage:/ })).toBeVisible();

  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.locator("#keep-working")).toBeFocused();
  await page.getByRole("button", { name: "Submit test" }).click();
  await expect(page).toHaveURL(new RegExp(`/app/attempt/${id}/result$`));
  await expect(page.getByRole("heading", { name: "Mock Exam 1 result" })).toBeVisible();
  const { data: done } = await db.from("attempts").select("status, score_total, correct_count, skipped_count").eq("id", id).single();
  expect(done!.status).toBe("submitted");
  expect(done!.score_total).toBe(done!.correct_count * 4);
  expect(done!.skipped_count).toBe(88);
  await page.goto(`/app/attempt/${id}`);
  await expect(page).toHaveURL(/\/result$/); // a finished test can't be reopened
  watch.expectNone();
});

test("answers given offline are kept through a crash and saved later", async ({ page, context }) => {
  test.setTimeout(90_000);
  await asStudent(page, "offline");
  await page.goto(at("/app/drills"));
  await page.getByRole("button", { name: "Start drill" }).first().click();
  await expect(page).toHaveURL(/\/app\/attempt\//);
  const id = attemptId(page);
  await expect(page.getByText(/^Question 1 of/)).toBeVisible();
  await context.setOffline(true);
  await page.getByRole("radio", { name: /Option C/ }).click();
  await expect(page.getByText(/You're offline/)).toBeVisible();
  await page.waitForTimeout(1500);
  expect((await saved(id))[0].selected_option).toBeNull();
  await context.setOffline(false);
  await page.reload();
  await expect(page.getByRole("button", { name: /^Question 1, answered/ })).toBeVisible();
  await expect.poll(async () => (await saved(id))[0].selected_option, { timeout: 15_000 }).toBe("C");
});

test("when time runs out the test submits itself", async ({ page }) => {
  test.setTimeout(90_000);
  await asStudent(page, "timeup");
  await page.goto("/app/drills");
  await page.getByRole("button", { name: "Start drill" }).first().click();
  await expect(page).toHaveURL(/\/app\/attempt\//);
  const id = attemptId(page);
  must(await db.from("attempts").update({ deadline_at: new Date(Date.now() + 9_000).toISOString() }).eq("id", id));
  await page.reload();
  await page.getByRole("radio", { name: /Option A/ }).click();
  await expect(page).toHaveURL(/\/result$/, { timeout: 25_000 });
  const { data } = await db.from("attempts").select("status").eq("id", id).single();
  expect(["auto_submitted", "submitted"]).toContain(data!.status);
  expect((await saved(id))[0].selected_option).toBe("A");
});

test("the browser never receives the answers during a test, and other people's attempts stay closed", async () => {
  const a = await createAccount("peek", approved()), b = await createAccount("nosy", approved());
  const me = await signedIn(a), them = await signedIn(b);
  const id = must(await me.rpc("start_attempt", { p_test_id: ids().mock })) as string;
  const body = JSON.stringify(must(await me.rpc("get_attempt", { p_attempt_id: id })));
  expect(body).not.toMatch(/correct_option|explanation/);
  expect((await me.rpc("get_attempt_review", { p_attempt_id: id })).error?.message).toBe("ATTEMPT_OPEN");
  for (const fn of ["get_attempt", "get_attempt_review", "submit_attempt"]) expect((await them.rpc(fn, { p_attempt_id: id })).error?.message).toBe("ATTEMPT_NOT_FOUND");
  expect((await me.from("attempts").update({ score_total: 360 }).eq("id", id)).error?.code).toBe("42501");
  expect((await me.rpc("save_question", { p: {} })).error?.message).toBe("NOT_ADMIN");
  expect((await me.rpc("rescore_question", { p_question_id: ids().question })).error?.message).toBe("NOT_ADMIN");
  must(await db.from("attempts").update({ deadline_at: new Date(Date.now() - 60_000).toISOString() }).eq("id", id));
  const q = (must(await db.from("attempt_answers").select("question_id").eq("attempt_id", id).limit(1)) as { question_id: string }[])[0].question_id;
  expect((await me.rpc("save_answers", { p_attempt_id: id, p_answers: [{ question_id: q, selected: "A", marked: false, time_spent: 1 }] })).error?.message).toBe("TIME_UP");
});

test.describe("finished attempts", () => {
  test.use({ storageState: "e2e/.auth/student.json" });

  test("result links to review, filters work", async ({ page }) => {
    const watch = watchErrors(page);
    await page.goto(at("/app/attempt/:second/result"));
    await expect(page.getByText("Compared with attempt 1")).toBeVisible();
    await page.getByRole("link", { name: "Review answers" }).click();
    await expect(page).toHaveURL(/\/review$/);
    await page.getByRole("link", { name: /^Wrong/ }).click();
    await expect(page).toHaveURL(/filter=wrong/);
    await expect(page.locator("article")).toHaveCount(20); // 80 answered, 60 right
    await expect(page.locator("article").first().getByText("Your answer")).toBeVisible();
    watch.expectNone();
  });

  test("the PDF downloads", async ({ page }) => {
    await page.goto(at("/app/attempt/:second/result"));
    await page.getByRole("button", { name: "Export PDF" }).click();
    const dialog = page.getByRole("dialog", { name: "Export to PDF" });
    for (const l of ["Correct answers", "Marked for review"]) await dialog.getByLabel(l).check();
    const [file] = await Promise.all([page.waitForEvent("download", { timeout: 40_000 }), dialog.getByRole("button", { name: "Export PDF" }).click()]);
    expect(file.suggestedFilename()).toBe("shahkar-prep-mock-exam-1-attempt-2.pdf");
    await file.saveAs("e2e/.auth/export.pdf");
    const bytes = readFileSync("e2e/.auth/export.pdf");
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
    // The embedded fonts must contain letter shapes; empty ones make the text invisible.
    const letters = drawnLetters(bytes);
    expect(letters.length).toBeGreaterThanOrEqual(3);
    for (const n of letters) expect(n).toBeGreaterThan(20);
  });

  test("a PDF of someone else's attempt isn't available", async ({ page }) => {
    const other = await signedIn(await createAccount("pdf", approved()));
    const id = must(await other.rpc("start_attempt", { p_test_id: ids().drill })) as string;
    must(await other.rpc("submit_attempt", { p_attempt_id: id }));
    await page.goto("/app");
    expect((await page.request.get(`/app/pdf/${id}?include=skipped`)).status()).toBe(404);
  });
});

test("topic practice marks each answer, remembers it and can be reset; reports arrive", async ({ page }) => {
  test.setTimeout(90_000);
  const a = await asStudent(page, "practice");
  await page.goto(at("/app/topicals/:topic"));
  await page.getByRole("radio", { name: /Option C/ }).click();
  await expect(page.getByText(/^(Correct|Not quite\. The answer is [ABD]\.)$/)).toBeVisible();
  await expect(page.getByText(/^1 of \d+ answered/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/^1 of \d+ answered/)).toBeVisible();

  await page.getByRole("button", { name: "Report question" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Send report" }).click();
  await expect(dialog.getByText("Choose a reason.")).toBeVisible();
  await dialog.getByRole("combobox", { name: "Reason" }).click();
  await page.getByRole("option", { name: "Wrong answer key" }).click();
  await dialog.getByLabel("Comment").fill("Please check");
  await dialog.getByRole("button", { name: "Send report" }).click();
  await expect(page.getByText("Report sent")).toBeVisible();
  expect((await db.from("question_flags").select("reason, comment").eq("user_id", a.id)).data).toEqual([{ reason: "wrong_key", comment: "Please check" }]);

  await page.getByRole("button", { name: "Reset progress" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Reset progress" }).click();
  await expect(page.getByText(/^0 of \d+ answered/)).toBeVisible();
});

test("practice never uses a question that is in a mock or drill, even a draft one", async () => {
  const student = await signedIn(await createAccount("noleak", approved()));
  const admin = await signedIn(await createAccount("noleakadmin", { role: "admin", status: "approved" }));
  type Session = { questions: { id: string }[] };
  const session = async () => (must(await student.rpc("get_topic_session", { p_topic_id: ids().topic })) as Session).questions.map((q) => q.id);
  const total = async () => (must(await student.rpc("my_topic_stats")) as { topic_id: string; total: number }[]).find((t) => t.topic_id === ids().topic)!.total;
  const answer = (id: string) => student.rpc("answer_practice", { p_question_id: id, p_selected: "A", p_time_spent: 5 });

  const inTests = new Set(must(await db.from("test_questions").select("question_id"))!.map((q) => q.question_id as string));
  const before = await session();
  expect(before.length).toBeGreaterThan(0);
  expect(before.filter((id) => inTests.has(id))).toEqual([]);
  expect(await total()).toBe(before.length);
  expect((await answer([...inTests][0])).error?.message).toContain("QUESTION_NOT_AVAILABLE");

  // A question of its own, so the other practice spec keeps its questions.
  const own = must(await db.from("questions").select("*").eq("id", before[0]).single()) as Record<string, unknown>;
  const copy = Object.fromEntries(Object.entries(own).filter(([k]) => k !== "id" && k !== "number"));
  const id = must(await db.from("questions").insert({ ...copy, stem: "Moves into a test" }).select("id").single())!.id as string;
  let testId: string | null = null;
  const save = async (type: string) => {
    testId = must(await admin.rpc("save_test", { p: { id: testId, name: "Leak check", description: "", type, duration_seconds: 600, marks_correct: 4, marks_wrong: 0, marks_skipped: 0, status: "draft", visible_from: null }, p_questions: [id] })) as string;
  };
  try {
    expect(await session()).toContain(id);
    for (const [type, shown] of [["topical", true], ["mock", false], ["speed", false]] as const) {
      await save(type);
      expect((await session()).includes(id), type).toBe(shown);
      expect(await total(), type).toBe((await session()).length);
    }
    expect((await answer(id)).error?.message).toContain("QUESTION_NOT_AVAILABLE");
  } finally {
    if (testId) must(await db.from("tests").delete().eq("id", testId));
    must(await db.from("questions").delete().eq("id", id));
  }
});

test("a new student sees sensible empty screens and can send feedback", async ({ page }) => {
  test.setTimeout(90_000);
  const watch = watchErrors(page);
  const a = await asStudent(page, "fresh");
  for (const p of ["/app", "/app/progress", "/app/history", "/app/flags", "/app/mocks", "/app/drills", "/app/topicals"]) {
    await page.goto(p);
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(page.locator("main")).not.toContainText(/NaN|undefined|null|Invalid/);
  }
  await page.goto("/app/feedback");
  await page.getByRole("combobox", { name: "Category" }).click();
  await page.getByRole("option").first().click();
  await page.getByLabel("Message").fill("The timer covers the button.");
  await page.getByRole("button", { name: "Send feedback" }).click();
  await expect(page.getByText("Feedback sent")).toBeVisible();
  expect((await db.from("feedback").select("message").eq("user_id", a.id)).data).toEqual([{ message: "The timer covers the button." }]);
  watch.expectNone();
});
