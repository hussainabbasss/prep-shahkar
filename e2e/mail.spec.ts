import { randomUUID } from "node:crypto";

import { expect, test } from "@playwright/test";

import { approved, createAccount, db, signedIn } from "./accounts";
import { noHorizontalScroll, watchErrors } from "./helpers";
import { mailTo, receive } from "./mail";

test.use({ storageState: "e2e/.auth/admin.json" });

const inbox = "dev-support@prep.shahkar.store";
const tag = () => randomUUID().slice(0, 6);
const mail = (email: string, name: string, more: Record<string, unknown> = {}) => {
  const id = randomUUID();
  return {
    id, from: email, to: [inbox], cc: [], bcc: [], subject: "Payment help", text: "I paid but can't log in.", html: null, message_id: `<${id}@mail.example.com>`,
    created_at: new Date().toISOString(), headers: { from: `"${name}" <${email}>` }, authentication: { dmarc: "pass" }, attachments: [], ...more,
  };
};

test("an email to support shows up, and the reply goes back in the same thread", async ({ page }) => {
  const watch = watchErrors(page);
  const name = `Mail Person ${tag()}`;
  const student = await createAccount("mailer", { ...approved(), full_name: name });
  const first = mail(student.email, name, { attachments: [{ id: randomUUID(), filename: "receipt.png", size: 24_000 }] });
  receive(first);
  await page.goto("/admin/mail");
  await page.getByRole("list", { name: "Conversations" }).getByRole("button", { name: new RegExp(name) }).click();
  await expect(page.getByText("I paid but can't log in.").last()).toBeVisible();
  await expect(page.getByRole("link", { name: "View student", exact: true })).toHaveAttribute("href", `/admin/students/${student.id}`);
  await expect(page.getByRole("button", { name: /receipt\.png \(24 KB\)/ })).toBeVisible();
  await expect(page.getByText("Check who this is")).toHaveCount(0);
  await expect.poll(async () => (await db.from("support_mail").select("read_at").eq("resend_id", first.id).single()).data!.read_at).not.toBeNull();

  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/mail.png` });
  await page.getByLabel("Reply").fill("It's open now.\nTry <again>.");
  await page.getByRole("button", { name: "Send reply" }).click();
  await expect(page.getByText(`Reply sent to ${name}`)).toBeVisible();
  const [sent] = mailTo(student.email);
  expect(sent).toMatchObject({ from: `Shahkar Prep <${inbox}>`, subject: "Re: Payment help", text: "It's open now.\nTry <again>.", headers: { "In-Reply-To": first.message_id } });
  expect(sent.html).not.toContain("<again>");

  await page.reload();
  await page.getByRole("list", { name: "Conversations" }).getByRole("button", { name: new RegExp(name) }).click();
  await expect(page.getByRole("list", { name: `Emails with ${name}` }).getByRole("listitem")).toHaveCount(2); // saved, and nothing copied twice
  expect(watch.errors).toEqual([]);
});

test("mail for other addresses is ignored, HTML is shown as text, and unconfirmed senders are flagged", async ({ page }) => {
  const name = `Html Sender ${tag()}`;
  const other = mail("other@example.com", "Other Site", { to: ["noreply@another-site.example"] });
  const html = mail(`html-${tag()}@example.com`, name, { text: null, html: "<style>p{}</style><p>Hello <b>team</b></p><script>window.hacked=1</script><img src=x onerror='window.hacked=1'>", authentication: { dmarc: "fail" } });
  receive(other);
  receive(html);
  await page.goto("/admin/mail");
  await page.getByRole("button", { name: new RegExp(name) }).click();
  await expect(page.getByRole("list", { name: `Emails with ${name}` }).getByText("Hello team", { exact: true })).toBeVisible();
  await expect(page.getByText("Check who this is")).toBeVisible();
  expect(await page.evaluate(() => "hacked" in window)).toBe(false);
  await expect(page.getByText("Other Site")).toHaveCount(0);
  expect((await db.from("support_mail").select("id").eq("resend_id", other.id)).data).toEqual([]);
});

test("on a phone, an email opens over the list", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const name = `Phone Sender ${tag()}`;
  receive(mail(`phone-${tag()}@example.com`, name));
  await page.goto("/admin/mail");
  await page.getByRole("button", { name: new RegExp(name) }).click();
  await expect(page.getByRole("list", { name: "Conversations" })).toBeHidden();
  await noHorizontalScroll(page);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/mail-phone.png` });
  await page.getByRole("button", { name: "All mail" }).click();
  await expect(page.getByRole("list", { name: "Conversations" })).toBeVisible();
});

test("students can't read or change support mail", async () => {
  const client = await signedIn(await createAccount("nosy", approved()));
  expect((await client.from("support_mail").select("id")).data).toEqual([]);
  expect((await client.from("support_mail").insert({ direction: "in", contact_email: "a@b.co" })).error).not.toBeNull();
});
