import { expect, test, type Page } from "@playwright/test";
import { strToU8, zipSync } from "fflate";
import sharp from "sharp";

import { approved, createAccount, db, must, signedIn } from "./accounts";
import { watchErrors } from "./helpers";
import { mailTo } from "./mail";
import { addPayment, ids } from "./seed";

test.use({ storageState: "e2e/.auth/admin.json" });

const tag = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`.toUpperCase();
async function pick(page: Page, box: string, option: string | RegExp) {
  await page.getByRole("combobox", { name: box }).click();
  await page.getByRole("option", { name: option }).first().click();
}
const picture = () => sharp({ create: { width: 60, height: 40, channels: 3, background: "white" } }).png().toBuffer();

test("approve and reject payments, with emails", async ({ page }) => {
  const watch = watchErrors(page);
  const yes = await createAccount("payyes", { full_name: "Yes Person" }), no = await createAccount("payno", { full_name: "No Person" });
  await addPayment(yes.id);
  await addPayment(no.id);
  await page.goto("/admin/payments");
  await page.getByRole("table").getByRole("button", { name: new RegExp(yes.email) }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByRole("img", { name: "Payment screenshot from Yes Person" })).toBeVisible();
  await sheet.getByRole("button", { name: "Approve payment" }).click();
  await expect(page.getByText("Approved Yes Person")).toBeVisible();
  await expect(page.getByText("We've emailed them. Access runs for 6 months.")).toBeVisible();
  const { data: p } = await db.from("profiles").select("status, access_expires_at").eq("id", yes.id).single();
  expect(p!.status).toBe("approved");
  expect((new Date(p!.access_expires_at).getTime() - Date.now()) / 86_400_000).toBeGreaterThan(178);
  expect(mailTo(yes.email)[0].text).toContain("Hi Yes,");
  expect(mailTo(yes.email)[0].text).toMatch(/Access until: \d+ \w+ \d{4}/);
  await page.goto("/admin/payments");

  await page.getByRole("table").getByRole("button", { name: new RegExp(no.email) }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Reject" }).click();
  const reject = page.getByRole("dialog", { name: /Reject payment from/ });
  await reject.getByRole("button", { name: "Reject payment" }).click();
  await expect(reject.getByText("Write a reason so the student knows what to fix.")).toBeVisible();
  await reject.getByLabel("Reason shown to the student").fill("The screenshot is <unreadable>.");
  await reject.getByRole("button", { name: "Reject payment" }).click();
  await expect(page.getByText("Rejected No Person")).toBeVisible();
  expect(mailTo(no.email)[0].text).toContain("Reason: The screenshot is <unreadable>.");
  expect(mailTo(no.email)[0].html).not.toContain("<unreadable>");
  await page.goto("/admin/audit-log");
  await expect(page.getByText(/No Person/).filter({ visible: true }).first()).toBeVisible();
  watch.expectNone();
});

test("remind everyone who hasn't paid, once a day", async ({ page }) => {
  const watch = watchErrors(page);
  const due = await createAccount("remind", { full_name: "Remind Person" });
  const paid = await createAccount("reminded-paid"), active = await createAccount("reminded-active", approved());
  await addPayment(paid.id);
  await page.goto("/admin/students");
  await page.getByRole("button", { name: "Send reminder to all" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(/Remind \d+ students? to pay\?/)).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  expect(mailTo(due.email)).toHaveLength(0);
  await page.getByRole("button", { name: "Send reminder to all" }).click();
  await dialog.getByRole("button", { name: "Send reminder" }).click();
  await expect(page.getByText(/^Reminder sent to \d+ students?$/)).toBeVisible();
  const [mail] = mailTo(due.email);
  expect(mail.subject).toBe("Your Shahkar Prep account is waiting for you");
  expect(mail.text).toContain("Hi Remind,");
  expect(mail.html).toMatch(/href="[^"]+\/pay"/);
  expect(mailTo(paid.email)).toHaveLength(0);
  expect(mailTo(active.email)).toHaveLength(0);
  const late = await createAccount("remind-late");
  await page.reload();
  await page.getByRole("button", { name: "Send reminder to all" }).click();
  await dialog.getByRole("button", { name: "Send reminder" }).click();
  await expect(page.getByText(/skipped, already reminded in the last 24 hours/)).toBeVisible();
  expect(mailTo(due.email)).toHaveLength(1);
  expect(mailTo(late.email)).toHaveLength(1);
  await page.goto("/admin/audit-log");
  await expect(page.getByText("Sent a payment reminder to Remind Person").filter({ visible: true }).first()).toBeVisible();
  watch.expectNone();
});

test("suspend, unsuspend, extend and change a student", async ({ page }) => {
  const a = await createAccount("actions", { ...approved(), full_name: "Action Person" });
  const read = async () => (await db.from("profiles").select("*").eq("id", a.id).single()).data!;
  const before = await read();
  await page.goto(`/admin/students/${a.id}`);
  await page.getByRole("button", { name: /Extend/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: /Extend/ }).click();
  await expect(page.getByText(/Access extended by/)).toBeVisible();
  expect(new Date((await read()).access_expires_at).getTime()).toBeGreaterThan(new Date(before.access_expires_at).getTime() + 20 * 86_400_000);
  await page.getByRole("button", { name: /^Suspend/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: /^Suspend/ })).toBeDisabled();
  await dialog.getByLabel(/Reason/).fill("Sharing");
  await dialog.getByRole("button", { name: /^Suspend/ }).click();
  await expect(page.getByText("Action Person suspended", { exact: true })).toBeVisible();
  expect((await read()).status).toBe("suspended");
  await page.getByRole("button", { name: /^Unsuspend/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: /^Unsuspend/ }).click();
  await expect(page.getByText("Action Person can log in again")).toBeVisible();
  expect((await read()).status).toBe("approved");
});

test("create, use, switch off and delete referral codes", async ({ page }) => {
  const watch = watchErrors(page);
  const code = `R${tag()}`.slice(0, 18);
  await page.goto("/admin/settings");
  const create = page.getByRole("button", { name: "Create code" });
  await create.click();
  await expect(page.getByText("Enter the ambassador's name.")).toBeVisible();
  await page.getByLabel("Code", { exact: false }).first().fill(code.toLowerCase());
  await page.getByLabel("Ambassador name").fill("Sana Test");
  await page.getByLabel(/Commission per sale/).fill("150");
  await create.click();
  const row = page.getByRole("list", { name: "Referral codes" }).getByRole("listitem").filter({ hasText: code });
  await expect(row).toContainText("Rs 150 per sale");
  const { data: saved } = await db.from("referral_codes").select("*").eq("code", code).single();
  expect(saved).toMatchObject({ ambassador_name: "Sana Test", commission: 150, active: true });

  const user = await createAccount("referred", { ...approved(), referral_code_id: saved!.id });
  await page.reload();
  await expect(row).toContainText("1 registered");
  await row.getByRole("button", { name: `Delete ${code}` }).click();
  await expect(page.getByRole("dialog").getByText(/can't be deleted/)).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).first().click();
  await row.getByRole("switch").click();
  await expect(page.getByText(`${code} is off`)).toBeVisible();
  expect((await db.from("referral_codes").select("active").eq("code", code).single()).data!.active).toBe(false);

  must(await db.from("profiles").update({ referral_code_id: null }).eq("id", user.id));
  await page.reload();
  await row.getByRole("button", { name: `Delete ${code}` }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete code" }).click();
  await expect(page.getByText(`Deleted ${code}`)).toBeVisible();
  await expect(row).toHaveCount(0);
  expect((await db.from("referral_codes").select("id").eq("code", code)).data).toEqual([]);
  watch.expectNone();
});

test("settings save, and bad values are refused", async ({ page }) => {
  await page.goto("/admin/settings", { waitUntil: "networkidle" });
  const save = page.getByRole("button", { name: /Save/ }).first();
  await page.getByLabel(/Refund/).fill("");
  await save.click();
  await expect(page.getByText("Write the refund policy.")).toBeVisible();
  await page.getByLabel(/Refund/).fill("No refunds after approval.");
  await save.click();
  await expect(page.getByText("Settings saved")).toBeVisible();
  await page.goto("/");
  await expect(page.getByText("No refunds after approval.").first()).toBeAttached();
  await expect(page.getByText("Rs 1,000").first()).toBeAttached();
});

test("create a question with an image, then edit it", async ({ page }) => {
  test.setTimeout(90_000);
  const watch = watchErrors(page);
  const stem = `What is $2 + 2$? ${tag()}`;
  await page.goto("/admin/questions/new");
  await pick(page, "Topic", "Linear functions");
  const box = page.getByLabel("Stem", { exact: false }).first();
  await box.fill("Broken maths $\\frac{1$");
  await expect(page.getByText(/Maths error/).first()).toBeVisible();
  await box.fill(stem);
  await expect(page.getByText(/Maths error/)).toHaveCount(0);
  await page.locator("#q-image").setInputFiles({ name: "fig.png", mimeType: "image/png", buffer: await picture() });
  await expect(page.getByRole("button", { name: "Remove image" })).toBeVisible();
  for (const [k, v] of [["A", "3"], ["B", "4"], ["C", "5"], ["D", "6"]]) await page.locator(`#opt-${k}`).fill(v);
  await page.getByRole("radio", { name: "Option B is correct" }).click();
  await page.locator("#q-explanation").fill("Count on two from two.");
  await page.getByRole("button", { name: /^(Save|Create)/ }).first().click();
  await expect(page).toHaveURL(/\/admin\/questions\/[0-9a-f-]{36}$/);
  const id = page.url().split("/").pop()!;
  const { data: q } = await db.from("questions").select("*").eq("id", id).single();
  expect(q).toMatchObject({ stem, correct_option: "B", version: 1 });
  expect(q!.stem_image_path).toMatch(/^questions\/.+\.webp$/);
  await expect(page.getByRole("img", { name: "Figure for this question" })).toBeVisible();
  await page.locator("#q-explanation").fill("Two and two make four.");
  await page.getByRole("button", { name: /^Save/ }).first().click();
  await expect(page.getByText(/as version 2/)).toBeVisible();
  watch.expectNone();
});

test("bulk upload checks rows, imports the good ones and rolls back", async ({ page }) => {
  test.setTimeout(90_000);
  const t = tag();
  const csv = [
    "subject,topic,difficulty,passage_ref,stem,option_a,option_b,option_c,option_d,correct_option,explanation,image_filename,explanation_image_filename,method_tag,est_time_seconds,tags",
    `maths,Linear functions,easy,,"Import ${t} one, with a comma",1,2,3,4,A,Because.,fig.png,,,45,`,
    `maths,Linear functions,easy,,Import ${t} two $\\frac{1$,1,2,3,4,A,Because.,,,,45,`,
    `maths,No such topic,easy,,Import ${t} three,1,2,3,4,E,Because.,,,,45,`,
  ].join("\r\n");
  await page.goto("/admin/questions/import");
  await page.locator("#import-sheet").setInputFiles({ name: `up-${t}.csv`, mimeType: "text/csv", buffer: Buffer.from(csv) });
  await page.locator("#import-zip").setInputFiles({ name: "img.zip", mimeType: "application/zip", buffer: Buffer.from(zipSync({ "pics/fig.png": new Uint8Array(await picture()), "notes.txt": strToU8("x") })) });
  await page.getByRole("button", { name: "Check file" }).click();
  await expect(page.getByText("3 rows: 1 valid, 0 with warnings, 2 with errors")).toBeVisible();
  await expect(page.getByRole("table").getByText(/Unknown topic “No such topic”/)).toBeVisible();
  await page.getByRole("button", { name: "Import 1 as drafts" }).click();
  await expect(page.getByText("Imported 1 question as drafts")).toBeVisible();
  const read = async () => (await db.from("questions").select("stem, status, stem_image_path").like("stem", `Import ${t}%`)).data!;
  expect(await read()).toEqual([{ stem: `Import ${t} one, with a comma`, status: "draft", stem_image_path: expect.stringContaining("questions/") }]);
  const row = page.getByRole("row", { name: new RegExp(`up-${t}`) });
  await row.getByRole("button", { name: "Publish all" }).click();
  await expect(row.getByText("Published")).toBeVisible();
  await row.getByRole("button", { name: "Roll back" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Roll back batch" }).click();
  await expect(row.getByText("Rolled back")).toBeVisible();
  expect((await read())[0].status).toBe("archived");
});

test("the Excel template passes its own check", async ({ page }) => {
  await page.goto("/admin/questions/import");
  await page.locator("#import-sheet").setInputFiles("public/templates/shahkar-questions-template.xlsx");
  await page.getByRole("button", { name: "Check file" }).click();
  await expect(page.getByText("2 rows: 2 valid, 0 with warnings, 0 with errors")).toBeVisible();
});

test("build a test with auto-fill and publish it", async ({ page }) => {
  test.setTimeout(90_000);
  const name = `Built ${tag()}`;
  await page.goto("/admin/tests/new");
  await page.getByLabel("Name").first().fill(name);
  await page.getByRole("button", { name: /Auto-fill/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: /Fill|Use/ }).last().click();
  await expect(page.getByText(/^Added \d+ questions/)).toBeVisible();
  await pick(page, "Status", "Published");
  await page.getByRole("button", { name: /^Save/ }).first().click();
  await expect(page).toHaveURL(/\/admin\/tests\/[0-9a-f-]{36}$/);
  const { data } = await db.from("tests").select("status, test_questions(count)").eq("name", name).single();
  expect(data!.status).toBe("published");
  expect((data!.test_questions as unknown as { count: number }[])[0].count).toBeGreaterThan(10);
  must(await db.from("tests").update({ status: "draft" }).eq("name", name)); // keep it out of the other specs' way
});

test("topics, cut-offs and announcements save", async ({ page }) => {
  test.setTimeout(90_000);
  const t = tag();
  await page.goto("/admin/topics");
  await page.getByRole("button", { name: /(Add|New) topic/ }).click();
  await page.locator("#topic-area").fill("Algebra");
  await page.locator("#topic-name").fill(`Topic ${t}`);
  await page.getByRole("dialog").getByRole("button", { name: /Save|Add/ }).click();
  await expect(page.getByText(`Saved Topic ${t}`)).toBeVisible();
  must(await db.from("topics").delete().eq("name", `Topic ${t}`)); // other specs count topics

  await page.goto("/admin/cutoffs");
  await page.getByRole("button", { name: /Add cut-off/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("#co-year").fill("2020");
  for (const [id, v] of [["maths", "110"], ["english", "105"], ["total", "230"]]) await dialog.locator(`#co-${id}`).fill(v);
  await dialog.getByRole("button", { name: /Add|Save/ }).click();
  await expect(page.getByText(/^Added .* 2020/)).toBeVisible();
  expect((await db.from("cutoffs").select("total_cutoff").eq("year", 2020)).data).toEqual([{ total_cutoff: 230 }]);
  await page.getByRole("table").getByRole("button", { name: /^Delete .* 2020/ }).click();
  await expect(page.getByText(/^Deleted .* 2020/)).toBeVisible();

  await page.goto("/admin/announcements");
  await page.locator("#an-text").fill(`News ${t}`);
  await page.getByRole("button", { name: "Post announcement" }).click();
  await expect(page.getByText("Announcement is live")).toBeVisible();
  expect((await db.from("announcements").select("id").eq("text", `News ${t}`)).data).toHaveLength(1);
  must(await db.from("announcements").delete().eq("text", `News ${t}`));
});

test("fix a wrong key, re-score attempts and answer the report", async ({ page }) => {
  test.setTimeout(90_000);
  const admin = await signedIn(await createAccount("keyadmin", { role: "admin", status: "approved" }));
  const topic = ids().topic, stem = `Wrong key ${tag()}`;
  const q = must(await admin.rpc("save_question", { p: { id: null, topic_id: topic, passage_id: null, difficulty: "easy", stem, stem_image_path: null, options: ["A", "B", "C", "D"].map((key) => ({ key, text: `opt ${key}` })), correct_option: "A", explanation: "x", explanation_image_path: null, method_tag: null, est_time_seconds: 60, tags: [], status: "published" } })) as { id: string; code: string };
  const testId = must(await admin.rpc("save_test", { p: { id: null, name: stem, description: "", type: "speed", duration_seconds: 600, marks_correct: 4, marks_wrong: 0, marks_skipped: 0, status: "published", visible_from: null }, p_questions: [q.id] })) as string;
  const student = await createAccount("rescored", approved());
  const me = await signedIn(student);
  const attempt = must(await me.rpc("start_attempt", { p_test_id: testId })) as string;
  must(await me.rpc("save_answers", { p_attempt_id: attempt, p_answers: [{ question_id: q.id, selected: "B", marked: false, time_spent: 5 }] }));
  must(await me.rpc("submit_attempt", { p_attempt_id: attempt }));
  must(await me.rpc("report_question", { p_question_id: q.id, p_attempt_id: attempt, p_reason: "wrong_key", p_comment: "It is B", p_option: "B" }));
  const score = async () => (await db.from("attempts").select("score_total").eq("id", attempt).single()).data!.score_total;
  expect(await score()).toBe(0);

  await page.goto(`/admin/questions/${q.id}`);
  await page.getByRole("radio", { name: "Option B is correct" }).click();
  await page.getByRole("button", { name: /^Save/ }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Re-score attempts" }).click();
  await expect(page.getByText("1 attempt checked, 1 score changed.")).toBeVisible();
  expect(await score()).toBe(4);

  await page.goto("/admin/flags");
  const card = page.locator("article, li").filter({ hasText: q.code }).last();
  await card.getByRole("button", { name: /Reply|No change/ }).first().click();
  await page.getByRole("dialog").getByRole("textbox").fill("You were right, it is B.");
  await page.getByRole("dialog").getByRole("button", { name: /Send/ }).click();
  await expect(page.getByText("Replied to 1 student")).toBeVisible();
  const { data: notes } = await db.from("notifications").select("type").eq("user_id", student.id);
  expect(notes!.length).toBeGreaterThanOrEqual(2); // re-score and reply
  must(await db.from("tests").update({ status: "draft" }).eq("id", testId));
});

test("answer feedback; the student sees the reply", async ({ page, browser }) => {
  const a = await createAccount("feedback", approved());
  must(await (await signedIn(a)).rpc("send_feedback", { p_category: "bug", p_message: `Broken thing for ${a.email}`, p_screenshot_path: null }));
  await page.goto("/admin/feedback");
  await page.getByRole("list", { name: "Feedback" }).getByRole("button", { name: new RegExp(a.email) }).click();
  await page.locator("#fb-reply").fill("Fixed, thanks.");
  await page.getByRole("button", { name: /Send reply/ }).click();
  await expect(page.getByText(/^Reply sent to/)).toBeVisible();
  const other = await browser.newPage({ baseURL: test.info().project.use.baseURL, storageState: { cookies: [], origins: [] } });
  await other.goto("/login?next=/app/feedback");
  await other.getByLabel("Email").fill(a.email);
  await other.getByLabel("Password", { exact: true }).fill(a.password);
  await other.getByRole("button", { name: "Log in" }).click();
  await expect(other.getByText("Fixed, thanks.").first()).toBeVisible();
  await other.close();
});

test("dashboard filters change the address and the figures", async ({ page }) => {
  await page.goto("/admin");
  await page.getByRole("radio", { name: "7 days" }).click();
  await expect(page).toHaveURL(/range=7/);
  await expect(page.getByText(/from access, Rs [\d,]+ from books, last 7 days/)).toBeVisible();
  await expect(page.getByText("Public pages, last 7 days")).toBeVisible();
  await expect(page.getByText("Unique visitors").first()).toBeVisible();
});

test("design catalogue shows light and dark side by side", async ({ page }) => {
  await page.goto("/admin/design");
  await expect(page.locator(".light").first()).toBeVisible();
  await expect(page.locator(".dark").first()).toBeVisible();
});
