import { expect, test, type Page } from "@playwright/test";

import { approved, createAccount, db, inDays, newEmail, password, signedIn } from "./accounts";
import { watchErrors } from "./helpers";
import { mailTo } from "./mail";

const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
const receipt = { name: "receipt.png", mimeType: "image/png", buffer: png };
const txn = () => `E2E${Date.now()}${Math.floor(Math.random() * 1000)}`;

async function fillRegistration(page: Page, email: string) {
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Test Student");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Phone (WhatsApp)").fill("0300 1234567");
  await page.locator("#password").fill(password);
  await page.getByLabel("City").fill("Karachi");
  await page.getByLabel("School or college").fill("Test College");
  for (const [box, option] of [["Program", "BBA"], ["Test round", "Round 2"]]) {
    await page.getByRole("combobox", { name: box }).click();
    await page.getByRole("option", { name: option }).click();
  }
  for (const id of ["terms", "refunds", "affiliation"]) await page.locator(`#${id}`).click();
}
async function sendReceipt(page: Page, transactionId: string) {
  await page.getByLabel("Transaction ID").fill(transactionId);
  await page.locator("#screenshot").setInputFiles(receipt);
  await page.getByRole("button", { name: "Send payment" }).click();
}
test("visits are counted once per browser and tied to the account that registers", async ({ page, request }) => {
  test.setTimeout(90_000);
  const counted = () => page.waitForResponse((r) => r.url().endsWith("/visit"));
  await Promise.all([counted(), page.goto("/")]);
  const id = (await page.context().cookies()).find((c) => c.name === "sp_visitor")!.value;
  const views = async () => (await db.from("page_views").select("path").eq("visitor_id", id).order("id")).data!.map((v) => v.path);
  await Promise.all([counted(), page.reload()]);
  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  expect(await views()).toEqual(["/", "/"]);

  const admin = await signedIn(await createAccount("visits", { role: "admin", ...approved() }));
  const stats = async () => (await admin.rpc("site_stats", { p_days: 7 })).data as { visitors: number; registered: number; buyers: number };
  const email = newEmail("visitor");
  await fillRegistration(page, email);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/pay/);
  await sendReceipt(page, txn());
  await expect(page).toHaveURL(/\/pending$/, { timeout: 20_000 });
  const link = async () => (await db.from("site_visitors").select("user_id").eq("id", id).single()).data!.user_id as string;
  const student = await link();
  expect((await db.from("profiles").select("email").eq("id", student).single()).data!.email).toBe(email);
  expect((await stats()).registered).toBeGreaterThan(0);
  await db.from("payments").update({ status: "approved", reviewed_at: new Date().toISOString() }).eq("user_id", student);
  const after = await stats();
  expect(after.buyers).toBeGreaterThan(0);
  expect(after.visitors).toBeGreaterThanOrEqual(after.registered);

  // Students, bots and unknown pages are left out, and nobody but an admin can read the totals.
  const before = (await db.from("page_views").select("id", { count: "exact", head: true }).eq("visitor_id", id)).count;
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect((await db.from("page_views").select("id", { count: "exact", head: true }).eq("visitor_id", id)).count).toBe(before);
  const bot = await request.post("/visit", { data: "/", headers: { "user-agent": "Googlebot", "content-type": "text/plain" } });
  const odd = await request.post("/visit", { data: "/nope", headers: { "content-type": "text/plain" } });
  for (const r of [bot, odd]) expect([r.status(), r.headers()["set-cookie"]]).toEqual([204, undefined]);
  const plain = await signedIn(await createAccount("nosy", approved()));
  expect((await plain.rpc("site_stats", {})).error).not.toBeNull();
  expect((await plain.from("page_views").select("id")).error).not.toBeNull();
  expect((await plain.rpc("record_view", { p_visitor: id, p_path: "/" })).error).not.toBeNull();
});

async function logIn(page: Page, a: { email: string; password: string }) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(a.email);
  await page.getByLabel("Password", { exact: true }).fill(a.password);
  await page.getByRole("button", { name: "Log in" }).click();
}

test("empty registration lists every problem and focuses the first", async ({ page }) => {
  await page.goto("/register");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /Please fix \d+ fields below/ })).toBeVisible();
  for (const text of ["Enter your full name.", "Choose your test round.", "Please confirm you understand the refund policy."]) await expect(page.getByText(text)).toBeVisible();
  await expect(page.getByLabel("Full name")).toBeFocused();
});

test("register, pay later, get rejected, resubmit, get approved, log in", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const watch = watchErrors(page);
  const email = newEmail("cycle");
  const id = txn();
  await fillRegistration(page, email);
  await page.getByLabel(/Referral code/).fill("NOTREAL");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("We don't recognise that code.", { exact: false })).toBeVisible();
  await page.getByLabel(/Referral code/).fill("seeded");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/pay\?emailed=1$/, { timeout: 25_000 });
  await expect(page.getByText(`We've emailed a link to this page to ${email}.`, { exact: false })).toBeVisible();
  await expect(page.getByRole("list", { name: "Our payment accounts" }).getByText("0300 0000000")).toBeVisible();

  const { data: p } = await db.from("profiles").select("*").eq("email", email).single();
  expect(p).toMatchObject({ full_name: "Test Student", status: "pending", role: "student", target_program: "BBA", target_round: 2 });
  expect(p.referral_code_id).toBeTruthy();
  expect((await db.from("payments").select("id").eq("user_id", p.id)).data).toEqual([]);
  const [mail] = mailTo(email);
  expect(mail.subject).toBe("Finish your registration: pay to unlock your account");
  expect(mail.text).toContain("JazzCash: 0300 0000000");
  expect(mail.reply_to).toBe("dev-support@prep.shahkar.store");
  // The logo in the email has to exist, or everyone sees a broken picture.
  const logo = await page.request.get(mail.html.match(/<img src="([^"]+)"/)![1]);
  expect(logo.headers()["content-type"]).toBe("image/png");

  // The app stays closed, and an admin sees who hasn't paid.
  for (const path of ["/app", "/pending"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/pay$/);
  }
  const staff = await browser.newPage({ baseURL: test.info().project.use.baseURL, storageState: "e2e/.auth/admin.json" });
  await staff.goto("/admin/students");
  await staff.getByLabel("Search students").fill(email);
  await expect(staff.getByRole("row", { name: email }).getByText("Not paid")).toBeVisible();

  // Pay later: log out, open the link in the email, log in, and the upload form is there.
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto(mail.text.match(/http\S+\/pay/)![0]);
  await expect(page).toHaveURL(/\/login/);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/pay$/, { timeout: 20_000 });
  await page.getByRole("button", { name: "Send payment" }).click();
  await expect(page.getByText("Upload a screenshot of your payment.")).toBeVisible();
  await sendReceipt(page, id.toLowerCase());
  await expect(page).toHaveURL(/\/pending$/, { timeout: 20_000 });
  expect(mailTo(email).map((m) => m.subject)).toEqual([mail.subject, "We've got your payment"]);
  await page.goto("/pay");
  await expect(page).toHaveURL(/\/pending$/);
  await staff.reload();
  await staff.getByLabel("Search students").fill(email);
  await expect(staff.getByRole("row", { name: email }).getByText("Pending")).toBeVisible();
  await staff.close();
  const { data: pay } = await db.from("payments").select("*").eq("user_id", p.id).single();
  expect(pay).toMatchObject({ transaction_id: id, amount: 1000, status: "pending" });
  expect((await db.storage.from("payment-proofs").download(pay.screenshot_path)).data?.type).toContain("webp");
  await page.goto("/app");
  await expect(page).toHaveURL(/\/pending$/);

  const admin = await signedIn(await createAccount("reviewer", { role: "admin", status: "approved" }));
  expect((await admin.rpc("review_payment", { p_payment_id: pay.id, p_approve: false, p_reason: "The screenshot is blurry." })).error).toBeNull();
  await page.getByRole("link", { name: "Check again" }).click();
  await expect(page).toHaveURL(/\/resubmit$/);
  await expect(page.getByText("The screenshot is blurry.")).toBeVisible();
  await page.getByLabel("Transaction ID").fill(id);
  await page.locator("#screenshot").setInputFiles(receipt);
  await page.getByRole("button", { name: "Send payment" }).click();
  await expect(page).toHaveURL(/\/pending$/, { timeout: 20_000 });

  const { data: second } = await db.from("payments").select("id").eq("user_id", p.id).eq("status", "pending").single();
  expect((await admin.rpc("review_payment", { p_payment_id: second!.id, p_approve: true })).error).toBeNull();
  await page.getByRole("link", { name: "Check again" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole("heading", { name: /Test/ }).first()).toBeVisible();
  watch.expectNone();
});

test("a used email or transaction ID is refused", async ({ page }) => {
  const existing = await createAccount("taken");
  const used = txn();
  await db.from("payments").insert({ user_id: existing.id, method: "JazzCash", transaction_id: used, amount: 1000, screenshot_path: "x", screenshot_hash: "x" }).throwOnError();
  const email = newEmail("dup");
  await fillRegistration(page, existing.email);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("This email is already registered. Log in instead.")).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/pay/, { timeout: 25_000 });
  await sendReceipt(page, used);
  await expect(page.getByText("This transaction ID has already been used.", { exact: false })).toBeVisible();
  const { data: p } = await db.from("profiles").select("id").eq("email", email).single();
  expect((await db.from("payments").select("id").eq("user_id", p!.id)).data).toEqual([]);
});

test("forms can't leak a password into the URL before the page is ready", async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL: test.info().project.use.baseURL });
  for (const [path, name] of [["/login", "Log in"], ["/register", "Create account"], ["/reset-password", "Save new password"]]) {
    await page.goto(path);
    await expect(page.locator("form").getByRole("button", { name })).toBeDisabled();
  }
  await page.close();
});

test("a fake image is refused", async ({ page }) => {
  await logIn(page, await createAccount("fake"));
  await expect(page).toHaveURL(/\/pay$/);
  await page.getByLabel("Transaction ID").fill(txn());
  await page.locator("#screenshot").setInputFiles({ ...receipt, buffer: Buffer.from("not an image") });
  await page.getByRole("button", { name: "Send payment" }).click();
  await expect(page.getByText("We couldn't read that image.", { exact: false })).toBeVisible();
});

for (const [name, profile, url] of [
  ["expired", { status: "approved", access_expires_at: inDays(-1) }, /\/expired$/],
  ["suspended", { status: "suspended", access_expires_at: inDays(30) }, /\/suspended$/],
] as const) {
  test(`${name} accounts are kept out of the app`, async ({ page }) => {
    await logIn(page, await createAccount(name, profile));
    await expect(page).toHaveURL(url);
    for (const path of ["/app", "/app/attempt/x", "/admin"]) {
      await page.goto(path);
      await expect(page).toHaveURL(url);
    }
    if (name === "expired") {
      await page.getByRole("link", { name: "Renew access" }).click();
      await expect(page.getByRole("heading", { name: "Renew your access" })).toBeVisible();
    }
  });
}

test("visitors must log in, students can't open admin, next is honoured", async ({ page }) => {
  await page.goto("/admin/payments");
  await expect(page).toHaveURL(/\/login\?next=%2Fadmin%2Fpayments$/);
  await page.goto("/login?next=/app/mocks");
  const a = await createAccount("gate", approved());
  await page.getByLabel("Email").fill(a.email);
  await page.getByLabel("Password", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("That email and password don't match.", { exact: false })).toBeVisible();
  await page.getByLabel("Password", { exact: true }).fill(a.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/3100\/app\/mocks$/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/app$/);
  await page.getByRole("button", { name: /account menu/ }).click();
  await page.getByRole("menuitem", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/app");
  await expect(page).toHaveURL(/\/login/);
});

test("a third device signs out the oldest one", async ({ browser }) => {
  test.setTimeout(90_000);
  const a = await createAccount("devices", approved());
  const pages: Page[] = [];
  for (let i = 0; i < 3; i++) {
    const page = await browser.newPage({ baseURL: test.info().project.use.baseURL });
    await logIn(page, a);
    await expect(page).toHaveURL(/\/app$/);
    pages.push(page);
  }
  await pages[0].goto("/app/mocks");
  await expect(pages[0].getByText("Your account was used on another device.", { exact: false })).toBeVisible();
  await pages[2].goto("/app/profile");
  await expect(pages[2].getByText("2 of 2")).toBeVisible();
  await pages[2].getByRole("button", { name: "Sign out this device" }).click();
  await pages[2].getByRole("button", { name: "Sign out device" }).click();
  await expect(pages[2].getByText("1 of 2")).toBeVisible();
  await pages[1].goto("/app");
  await expect(pages[1]).toHaveURL(/\/login\?reason=device$/);
  for (const p of pages) await p.close();
});

test("profile details and password really change", async ({ page }) => {
  const a = await createAccount("profile", approved());
  await logIn(page, a);
  await expect(page).toHaveURL(/\/app$/);
  await page.goto("/app/profile");
  await page.getByLabel("City").fill("Lahore");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Profile saved")).toBeVisible();
  expect((await db.from("profiles").select("city").eq("id", a.id).single()).data?.city).toBe("Lahore");
  await page.getByLabel("Current password").fill("nope");
  await page.getByLabel("New password", { exact: true }).fill(`${a.password}-new`);
  await page.getByLabel("Confirm new password").fill(`${a.password}-new`);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("That isn't your current password.")).toBeVisible();
  await page.getByLabel("Current password").fill(a.password);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Password changed")).toBeVisible();
  await signedIn({ email: a.email, password: `${a.password}-new` });
});

test("the live database refuses students directly", async () => {
  const a = await createAccount("rls", approved());
  const me = await signedIn(a);
  expect((await me.from("profiles").select("id")).data).toEqual([{ id: a.id }]);
  expect((await me.from("questions").select("id")).data).toEqual([]);
  expect((await me.from("topics").select("id")).data).toHaveLength(25);
  expect((await me.from("profiles").update({ role: "admin" }).eq("id", a.id)).error?.code).toBe("42501");
  expect((await me.rpc("review_payment", { p_payment_id: a.id, p_approve: true })).error?.message).toBe("NOT_ADMIN");
  expect((await me.storage.from("payment-proofs").list()).data).toEqual([]);
});

test("login form checks its fields; dead reset links explain themselves", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("not-an-email");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await expect(page.getByText("Enter your password.")).toBeVisible();
  await page.goto("/auth/callback?code=bad");
  await expect(page.getByText("That reset link has expired", { exact: false })).toBeVisible();
});

test("reset a forgotten password from the email", async ({ page }) => {
  const a = await createAccount("forgot", approved());
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(a.email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();
  const link = mailTo(a.email)[0].text.match(/http\S+/)![0];
  await page.goto(link);
  const next = `${a.password}-reset`;
  for (const box of await page.locator("input[type=password]").all()) await box.fill(next);
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page).not.toHaveURL(/reset-password/);
  await signedIn({ email: a.email, password: next });
  // Asking about an unknown address looks the same, so nobody can check who has an account.
  await page.context().clearCookies();
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill("nobody-here@example.com");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();
});
