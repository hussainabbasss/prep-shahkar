import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";

import { approved, createAccount, db, inDays, must, password, signedIn } from "./accounts";
import { noHorizontalScroll, watchErrors } from "./helpers";
import { mailTo } from "./mail";
import { addPayment, ids } from "./seed";

const shots = process.env.SHOTS;
const snap = async (page: Page, name: string) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
const picture = () => sharp({ create: { width: 300, height: 500, channels: 3, background: { r: Math.floor(Math.random() * 255), g: 90, b: 120 } } }).png().toBuffer();
const tx = () => `BK${Date.now()}${Math.floor(Math.random() * 1000)}`;

async function logIn(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel(/Email/).fill(email);
  await page.getByLabel(/^Password/).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL(/\/app$/);
}
/** Approved long enough ago to be offered books on the home page. */
const settled = () => ({ ...approved(), approved_at: inDays(-2.01) });
const order = (user: { id: string }, more: Record<string, unknown> = {}) => ({
  user_id: user.id, full_name: "Order Person", phone: "0300 1234567", address: "House 1, Street 2, Clifton", city: "Karachi", price: 5000,
  method: "JazzCash", transaction_id: tx(), screenshot_path: "x/none.webp", screenshot_hash: tx(), ...more,
});

test("buy the book pack, then follow it to delivery", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const watch = watchErrors(page);
  const buyer = await createAccount("books", { ...settled(), full_name: "Book Buyer" });
  await logIn(page, buyer.email);
  const card = page.getByRole("region", { name: "The complete book pack" });
  await expect(card).toContainText("Rs 5,000");
  await expect(card).toContainText("Rs 6,500");
  await expect(card).toContainText("Save Rs 1,500");
  await expect(card).toContainText("Delivery included");
  await page.waitForLoadState("networkidle");
  const top = async (l: ReturnType<Page["locator"]>) => (await l.boundingBox())!.y;
  const standing = page.getByText("Predicted standing");
  expect(await top(card)).toBeLessThan(await top(page.getByRole("heading", { name: /Welcome back/ })));
  await snap(page, "home-big");
  await page.getByRole("button", { name: "Make the book pack card smaller" }).click();
  await expect(page.getByRole("button", { name: "Make the book pack card smaller" })).toHaveCount(0);
  await expect(card).toHaveCount(1);
  expect(await top(card)).toBeGreaterThan(await top(standing));
  await page.reload(); // stays closed
  expect(await top(card)).toBeGreaterThan(await top(standing));
  if (shots) await page.screenshot({ path: `${shots}/home.png`, fullPage: true });

  await card.getByRole("button", { name: "Buy now" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Continue to payment" }).click();
  await expect(dialog.getByText("Enter your full address: house, street and area.")).toBeVisible();
  await expect(dialog.getByLabel(/Delivery address/)).toBeFocused();
  await dialog.getByLabel(/Delivery address/).fill("House 12, Street 4, Gulshan-e-Iqbal");
  await expect(dialog.getByText("Enter your full address: house, street and area.")).toHaveCount(0);
  await snap(page, "step1");
  await dialog.getByRole("button", { name: "Continue to payment" }).click();
  await expect(dialog.getByRole("heading", { name: "Pay Rs 5,000" })).toBeVisible();
  await dialog.getByRole("button", { name: "Place order" }).click();
  await expect(dialog.getByText("Upload a screenshot of your payment.")).toBeVisible();
  await expect(dialog.getByText(/within 7 days of delivery/)).toBeVisible();
  const paid = tx();
  await dialog.getByLabel(/Transaction ID/).fill(paid);
  await dialog.locator('input[type="file"]').setInputFiles({ name: "paid.png", mimeType: "image/png", buffer: await picture() });
  await dialog.getByRole("button", { name: "Back" }).click();
  await expect(dialog.getByLabel(/Delivery address/)).toHaveValue("House 12, Street 4, Gulshan-e-Iqbal");
  await dialog.getByRole("button", { name: "Continue to payment" }).click();
  await snap(page, "step2");
  await dialog.getByRole("button", { name: "Place order" }).click();
  await page.waitForURL(/\/app\/books$/);
  const { data: saved } = await db.from("book_orders").select("*").eq("user_id", buyer.id).single();
  expect(saved).toMatchObject({ price: 5000, status: "placed", transaction_id: paid, method: "JazzCash" });
  const mine = page.getByRole("article", { name: `Order #${saved!.number}` });
  await expect(mine.getByText("Checking payment")).toBeVisible();
  await expect(page.getByText(/within 7 days of delivery/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Buy now" })).toHaveCount(0);
  expect(mailTo(buyer.email)[0].subject).toBe(`We got your book order #${saved!.number}`);

  // The admin confirms it, sends it, and the student sees both.
  const office = await browser.newContext({ storageState: "e2e/.auth/admin.json", viewport: { width: 1280, height: 800 } });
  const admin = await office.newPage();
  await admin.goto("/admin/orders");
  const update = async (status: string, more?: () => Promise<void>) => {
    await admin.getByRole("table").getByRole("button", { name: `#${saved!.number}` }).click();
    const sheet = admin.getByRole("dialog");
    await expect(sheet.getByRole("img", { name: /Payment screenshot/ })).toBeVisible();
    await sheet.getByRole("combobox", { name: "Status" }).click();
    await admin.getByRole("option", { name: status }).click();
    await more?.();
    await snap(admin, `admin-${status}`);
    await sheet.getByRole("button", { name: /Save update|Cancel order/ }).click();
  };
  await update("Payment confirmed");
  await expect(admin.getByText(`Order #${saved!.number}: Payment confirmed`)).toBeVisible();
  await update("On the way", async () => { await admin.getByLabel("Courier").fill("TCS"); await admin.getByLabel("Tracking number").fill("TCS-778899"); });
  await expect(admin.getByText(`Order #${saved!.number}: On the way`)).toBeVisible();
  await snap(admin, "admin-list");

  await page.goto("/app");
  await expect(page.getByText(`Order #${saved!.number}`)).toBeVisible();
  await expect(page.getByRole("region", { name: "The complete book pack" })).toHaveCount(0);
  if (shots) await page.screenshot({ path: `${shots}/home-after.png`, fullPage: true });
  await page.getByRole("link", { name: "Track your books" }).click();
  await expect(mine.getByText("TCS-778899")).toBeVisible();
  await expect(mine.getByText("On the way").first()).toBeVisible();
  await snap(page, "track");
  await page.setViewportSize({ width: 375, height: 812 });
  await noHorizontalScroll(page);
  await snap(page, "track-phone");
  const [shipped] = mailTo(buyer.email).filter((m) => /on the way/.test(m.subject));
  expect(shipped.text).toContain("Tracking number: TCS-778899");
  await office.close();
  watch.expectNone();
});

test("cancelling needs a reason, and the student can order again", async ({ page, browser }) => {
  const buyer = await createAccount("books-cancel", settled());
  const o = must(await db.from("book_orders").insert(order(buyer)).select("id, number").single())!;
  const office = await browser.newContext({ storageState: "e2e/.auth/admin.json", viewport: { width: 1280, height: 800 } });
  const admin = await office.newPage();
  await admin.goto("/admin/orders");
  await admin.getByRole("table").getByRole("button", { name: `#${o.number}` }).click();
  await admin.getByRole("combobox", { name: "Status" }).click();
  await admin.getByRole("option", { name: "Cancelled" }).click();
  await admin.getByRole("button", { name: "Cancel order" }).click();
  await expect(admin.getByText("Write a reason so the buyer knows why it was cancelled.")).toBeVisible();
  await admin.getByLabel(/Reason shown/).fill("We couldn't find this payment.");
  await admin.getByRole("button", { name: "Cancel order" }).click();
  await expect(admin.getByText(`Order #${o.number}: Cancelled`)).toBeVisible();
  await office.close();
  await page.setViewportSize({ width: 375, height: 812 });
  await logIn(page, buyer.email);
  await expect(page.getByRole("button", { name: "Buy now" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await noHorizontalScroll(page);
  await snap(page, "home-phone");
  await page.goto("/app/books");
  await expect(page.getByText("We couldn't find this payment.")).toBeVisible();
});

test("orders are private, and a payment works only once", async () => {
  const a = await createAccount("books-a", approved()), b = await createAccount("books-b", approved());
  const mine = must(await db.from("book_orders").insert(order(a)).select("id, transaction_id").single())!;
  const other = await signedIn(b), owner = await signedIn(a);
  expect((await other.from("book_orders").select("id")).data).toHaveLength(0);
  expect((await owner.from("book_orders").select("id")).data).toHaveLength(1);
  expect((await owner.from("book_orders").update({ status: "delivered" }).eq("id", mine.id)).error).not.toBeNull();
  expect((await owner.from("book_orders").insert(order(a))).error).not.toBeNull();
  expect((await owner.rpc("update_book_order", { p_id: mine.id, p_status: "delivered", p_courier: "", p_tracking: "", p_message: "" })).error?.message).toBe("NOT_ADMIN");
  const pay = { user_id: b.id, method: "JazzCash", amount: 1000, screenshot_path: "x", screenshot_hash: "x" };
  expect((await db.from("payments").insert({ ...pay, transaction_id: mine.transaction_id.toLowerCase() })).error?.code).toBe("23505");
  expect((await db.from("book_orders").insert(order(b, { transaction_id: mine.transaction_id }))).error?.code).toBe("23505");
  const p = await addPayment(b.id);
  const { data } = await db.from("payments").select("transaction_id").eq("id", p).single();
  expect((await db.from("book_orders").insert(order(b, { transaction_id: data!.transaction_id }))).error?.code).toBe("23505");
});

test("new students aren't offered books on the home page for two days, but can still order", async ({ page }) => {
  const fresh = await createAccount("books-new", { ...approved(), approved_at: inDays(-1.9) });
  await logIn(page, fresh.email);
  await expect(page.getByRole("heading", { name: /Welcome back/ })).toBeVisible();
  await expect(page.getByRole("region", { name: "The complete book pack" })).toHaveCount(0);
  await page.goto("/app/books");
  await expect(page.getByRole("button", { name: "Buy now" })).toBeEnabled();
  must(await db.from("profiles").update({ approved_at: inDays(-2.01) }).eq("id", fresh.id));
  await page.goto("/app");
  await expect(page.getByRole("region", { name: "The complete book pack" })).toBeVisible();
});

test("a mock result says how to improve, with the books once they're offered", async ({ page }) => {
  const person = await createAccount("books-mock", { ...approved(), approved_at: inDays(-1) });
  const me = await signedIn(person);
  const attempt = must(await me.rpc("start_attempt", { p_test_id: ids().mock })) as string;
  const { questions } = must(await me.rpc("get_attempt", { p_attempt_id: attempt })) as { questions: { id: string }[] };
  must(await me.rpc("save_answers", { p_attempt_id: attempt, p_answers: questions.slice(0, 6).map((q) => ({ question_id: q.id, selected: "A", marked: false, time_spent: 30 })) }));
  must(await me.rpc("submit_attempt", { p_attempt_id: attempt }));
  await logIn(page, person.email);
  await page.goto(`/app/attempt/${attempt}/result`);
  const box = page.getByRole("region", { name: /^You scored \d+\/360\. Here's how to improve it\.$/ });
  await expect(box.getByRole("link", { name: "See solutions" })).toBeVisible();
  await expect(box.getByRole("link", { name: "Start practising" })).toBeVisible();
  await expect(box.getByRole("button", { name: "Buy now" })).toHaveCount(0);
  must(await db.from("profiles").update({ approved_at: inDays(-3) }).eq("id", person.id));
  await page.reload();
  await box.getByRole("button", { name: "Buy now" }).click();
  await expect(page.getByRole("dialog", { name: "Where should we send your books?" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  if (shots) await box.screenshot({ path: `${shots}/improve.png` });
  await page.setViewportSize({ width: 375, height: 812 });
  await noHorizontalScroll(page);
  if (shots) await box.screenshot({ path: `${shots}/improve-phone.png` });
});

test("the dashboard counts book sales once the payment is confirmed", async ({ browser }) => {
  // Round 3 keeps other tests' students out of these numbers.
  const buyer = await createAccount("books-stats", { ...approved(), target_round: 3 });
  const office = await browser.newContext({ storageState: "e2e/.auth/admin.json", viewport: { width: 1280, height: 800 } });
  const admin = await office.newPage();
  const read = async (range: string) => {
    await admin.goto(`/admin?range=${range}&round=3`);
    await expect(admin.getByText("Book sets sold")).toBeVisible();
    const card = async (label: string) => (await admin.getByText(label, { exact: true }).first().locator("..").innerText()).replace(/,(?=\d)/g, "");
    const [revenue, sets] = [await card("Revenue"), await card("Book sets sold")];
    return { revenue: Number(/Rs (\d+)/.exec(revenue)![1]), books: Number(/(\d+) from books/.exec(revenue)![1]), sold: Number(/sold\s*(\d+)/i.exec(sets)![1]), check: Number(/(\d+) more/.exec(sets)?.[1] ?? 0) };
  };
  const [week, all] = [await read("7"), await read("all")];
  const at = (days: number) => [{ status: "confirmed", at: inDays(days) }];
  must(await db.from("book_orders").insert([
    order(buyer, { status: "placed", history: [] }), // still to check
    order(buyer, { status: "cancelled", history: at(-1) }),
    order(buyer, { status: "confirmed", history: at(0) }),
    order(buyer, { status: "delivered", history: at(-20) }),
  ]).select("id"));
  expect(await read("7")).toEqual({ revenue: week.revenue + 5000, books: week.books + 5000, sold: week.sold + 1, check: week.check + 1 });
  expect(await read("all")).toEqual({ revenue: all.revenue + 10000, books: all.books + 10000, sold: all.sold + 2, check: all.check + 1 });
  // An admin's own test order isn't a sale.
  must(await db.from("profiles").update({ role: "admin" }).eq("id", buyer.id).select("id"));
  expect(await read("all")).toEqual(all);
  await snap(admin, "dashboard");
  await admin.setViewportSize({ width: 375, height: 812 });
  await noHorizontalScroll(admin);
  await snap(admin, "dashboard-phone");
  await office.close();
});

test("anyone can buy one book without an account, then follow it by link", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const watch = watchErrors(page);
  await page.goto("/");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Study material" }).click();
  await expect(page).toHaveURL(/\/study-material$/);
  const pack = page.getByRole("region", { name: "The complete book pack" });
  await expect(pack).toContainText("Rs 5,000");
  await expect(pack).toContainText("Rs 6,000");
  await expect(pack).toContainText("Save Rs 1,000");
  for (const [name, price] of [["IBA Maths Textbook", "Rs 2,500"], ["IBA English Textbook", "Rs 2,500"], ["IBA Mock Test", "Rs 1,000"]]) {
    await expect(page.getByRole("article", { name })).toContainText(price);
  }
  if (shots) { await page.waitForLoadState("networkidle"); await page.screenshot({ path: `${shots}/shop.png`, fullPage: true }); }

  await page.getByRole("button", { name: "Buy now IBA Mock Test" }).click();
  const dialog = page.getByRole("dialog", { name: "Where should we send your order?" });
  await dialog.getByLabel(/Full name/).fill("Guest Buyer");
  await dialog.getByLabel(/Phone/).fill("0300 7654321");
  await dialog.getByLabel(/City/).fill("Lahore");
  await dialog.getByLabel(/Delivery address/).fill("House 9, Street 2, Model Town");
  await dialog.getByRole("button", { name: "Continue to payment" }).click();
  await expect(dialog.getByText("Enter a valid email address.")).toBeVisible();
  await expect(dialog.getByLabel(/Email/)).toBeFocused();
  await snap(page, "shop-step1");
  const email = `guest-${Date.now()}@example.com`, paid = tx();
  await dialog.getByLabel(/Email/).fill(email);
  await dialog.getByRole("button", { name: "Continue to payment" }).click();
  const pay = page.getByRole("dialog", { name: "Pay Rs 1,000" });
  await pay.getByLabel(/Transaction ID/).fill(paid);
  await pay.locator('input[type="file"]').setInputFiles({ name: "paid.png", mimeType: "image/png", buffer: await picture() });
  await pay.getByRole("button", { name: "Place order" }).click();
  await page.waitForURL(/\/order\/[0-9a-f-]{36}$/);
  const { data: saved } = await db.from("book_orders").select("*").eq("transaction_id", paid).single();
  expect(saved).toMatchObject({ user_id: null, email, items: ["mock"], price: 1000, status: "placed", city: "Lahore" });
  expect(page.url()).toContain(saved!.id);
  await expect(page.getByRole("heading", { name: `Order #${saved!.number}` })).toBeVisible();
  await expect(page.getByText("IBA Mock Test")).toBeVisible();
  await expect(page.getByText(/Model Town|7654321/)).toHaveCount(0); // links get forwarded
  await snap(page, "order-guest");
  const [first] = mailTo(email);
  expect(first.subject).toBe(`We got your book order #${saved!.number}`);
  expect(first.text).toContain("Books: IBA Mock Test\nTotal: Rs 1,000 (Delivery included)\nStatus: Checking payment");
  expect(first.html).toContain("/brand/email-logo.png");
  expect(first.text).toContain(`/order/${saved!.id}`);

  const office = await browser.newContext({ storageState: "e2e/.auth/admin.json", viewport: { width: 1280, height: 800 } });
  const admin = await office.newPage();
  await admin.goto("/admin/orders");
  await admin.getByRole("table").getByRole("button", { name: `#${saved!.number}` }).click();
  const sheet = admin.getByRole("dialog");
  await expect(sheet.getByText(`${email} (no account)`)).toBeVisible();
  await expect(sheet.getByRole("img", { name: /Payment screenshot/ })).toBeVisible();
  await snap(admin, "admin-guest");
  await sheet.getByRole("combobox", { name: "Status" }).click();
  await admin.getByRole("option", { name: "Payment confirmed" }).click();
  await sheet.getByRole("button", { name: "Save update" }).click();
  await expect(admin.getByText(`Order #${saved!.number}: Payment confirmed`)).toBeVisible();
  await snap(admin, "admin-orders-list");
  await office.close();
  await page.reload();
  await expect(page.getByText("We're getting your order ready.")).toBeVisible();
  expect(mailTo(email).map((m) => m.subject)).toContain(`Payment confirmed for order #${saved!.number}`);
  for (const path of ["/study-material", `/order/${saved!.id}`]) {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await noHorizontalScroll(page);
    if (shots) await page.screenshot({ path: `${shots}/phone${path.slice(0, 6).replace("/", "-")}.png`, fullPage: true });
  }
  watch.expectNone();
  expect((await page.goto(`/order/${crypto.randomUUID()}`))!.status()).toBe(404);
});

test("a student's order from the shop goes under My books, at the real price", async ({ page }) => {
  const buyer = await createAccount("books-shop", settled());
  await logIn(page, buyer.email);
  await page.goto("/study-material");
  await page.getByRole("button", { name: "Buy now IBA Maths Textbook" }).click();
  const dialog = page.getByRole("dialog");
  const fields = { "Full name": "Shop Student", Email: buyer.email, "Phone number": "0300 1112223", City: "Karachi", "Delivery address": "House 5, Street 1, PECHS" };
  for (const [label, value] of Object.entries(fields)) await dialog.getByLabel(new RegExp(label)).fill(value);
  await dialog.getByRole("button", { name: "Continue to payment" }).click();
  await dialog.getByLabel(/Transaction ID/).fill(tx());
  await dialog.locator('input[type="file"]').setInputFiles({ name: "paid.png", mimeType: "image/png", buffer: await picture() });
  // The admin raises the price while the dialog is open.
  const prices = (maths: number) => db.from("settings").upsert({ key: "book_prices", value: { maths, english: 2500, mock: 1000 }, is_public: true }).select("key");
  must(await prices(2600));
  await dialog.getByRole("button", { name: "Place order" }).click();
  await expect(dialog.getByText("The price changed while you were ordering. Refresh the page to see the new one.")).toBeVisible();
  must(await prices(2500));
  await dialog.getByRole("button", { name: "Place order" }).click();
  await page.waitForURL(/\/app\/books$/);
  await expect(page.getByText("IBA Maths Textbook")).toBeVisible();
  const { data } = await db.from("book_orders").select("items, price").eq("user_id", buyer.id).single();
  expect(data).toEqual({ items: ["maths"], price: 2500 });
});

test("visitors' orders are private, need a way to reach them, and count as sales", async ({ browser }) => {
  const guest = (more: Record<string, unknown> = {}) => ({ ...order({ id: "" }, more), user_id: null });
  expect((await db.from("book_orders").insert(guest())).error?.code).toBe("23514");
  expect((await db.from("book_orders").insert(guest({ email: "a@example.com", items: ["calculator"] }))).error?.code).toBe("23514");
  const office = await browser.newContext({ storageState: "e2e/.auth/admin.json" });
  const admin = await office.newPage();
  const singles = async () => { await admin.goto("/admin?range=all"); return Number(/(\d+) single book/.exec(await admin.getByText(/\d+ single book/).first().innerText())![1]); };
  const before = await singles();
  const saved = must(await db.from("book_orders").insert(guest({ email: "a@example.com", items: ["maths"], price: 2500, status: "confirmed" })).select("id").single())!;
  const someone = await signedIn(await createAccount("books-nosy", approved()));
  expect((await someone.from("book_orders").select("id").eq("id", saved.id)).data).toHaveLength(0);
  expect(await singles()).toBeGreaterThan(before);
  await office.close();
});

test("email students about the books: test copy, once a week, and an opt-out that works", async ({ browser }) => {
  test.setTimeout(90_000);
  const fan = await createAccount("offer-fan", { ...approved(), full_name: "Offer Fan" }), late = await createAccount("offer-late", { full_name: "Late Fan" });
  const buyer = await createAccount("offer-buyer", approved()), blocked = await createAccount("offer-blocked", { ...approved(), status: "suspended" });
  must(await db.from("book_orders").insert(order(buyer)));
  const offers = (a: { email: string }) => mailTo(a.email).filter((m) => m.subject === "Our IBA books are here");
  const office = await browser.newContext({ storageState: "e2e/.auth/admin.json", viewport: { width: 1280, height: 800 } }), admin = await office.newPage();
  const watch = watchErrors(admin);
  await admin.goto("/admin/orders");
  await admin.getByRole("button", { name: "Email students about books" }).click();
  const dialog = admin.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: /^Email \d+ students? about the books\?$/ })).toBeVisible();
  await expect(dialog.frameLocator("iframe").getByRole("heading", { name: "The test is on paper. Now your prep is too." })).toBeVisible();
  if (process.env.SHOTS) await admin.screenshot({ path: `${process.env.SHOTS}-offer.png` });

  await dialog.getByRole("button", { name: "Send me a test" }).click();
  await expect(admin.getByText(/^Test sent to /)).toBeVisible();
  expect(offers(fan)).toHaveLength(0);

  await dialog.getByRole("button", { name: /^Send to \d+ students?$/ }).click();
  await expect(admin.getByText(/^Books email sent to \d+ students?$/)).toBeVisible();
  expect([fan, late, buyer, blocked].map((a) => offers(a).length)).toEqual([1, 1, 0, 0]);
  const [mail] = offers(fan);
  expect(mail.text).toContain("Hi Offer,");
  expect(mail.text).toContain("All three books: Rs 5,000 (Delivery included)");
  expect(mail.html).toMatch(/href="[^"]+\/study-material"/);
  const pictures = [...mail.html.matchAll(/<img src="([^"]+)"/g)].map((m) => m[1]);
  expect(pictures).toHaveLength(5);
  for (const src of pictures) expect((await admin.request.get(src)).headers()["content-type"]).toMatch(/^image\/(png|jpeg)$/);

  // Opening the link changes nothing, because email apps open links by themselves. A changed link is refused.
  const link = mail.text.match(/http\S+\/unsubscribe\?\S+/)![0], visitor = await (await browser.newContext()).newPage();
  const optedOut = async () => (await db.from("audit_log").select("id").eq("action", "student.offers_off").eq("entity_id", fan.id)).data!.length;
  await visitor.goto(link.replace(fan.id, late.id));
  await expect(visitor.getByRole("heading", { name: "This link didn't work" })).toBeVisible();
  await visitor.goto(link);
  await expect(visitor.getByRole("button", { name: "Stop offers" })).toBeVisible();
  expect(await optedOut()).toBe(0);
  await visitor.getByRole("button", { name: "Stop offers" }).click();
  await expect(visitor.getByRole("heading", { name: "You won't get any more offers" })).toBeVisible();
  expect(await optedOut()).toBe(1);
  // The button in email apps does the same, and doing it twice is fine.
  expect((await visitor.request.post(mail.headers!["List-Unsubscribe"].slice(1, -1), { form: { "List-Unsubscribe": "One-Click" } })).status()).toBe(200);
  expect(await optedOut()).toBe(1);

  await admin.reload();
  await admin.getByRole("button", { name: "Email students about books" }).click();
  await expect(dialog.getByText(/emailed in the last 7 days.*opted out/)).toBeVisible();
  await admin.goto("/admin/audit-log");
  await expect(admin.getByText("Offer Fan stopped email offers").first()).toBeVisible();
  watch.expectNone();
  await office.close();
});
