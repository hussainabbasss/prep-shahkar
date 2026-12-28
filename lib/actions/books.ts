"use server";

import { randomUUID } from "node:crypto";

import type { Result } from "@/lib/actions/result";
import { getAccount } from "@/lib/auth/account";
import { isMock } from "@/lib/auth/mock-flag";
import { fail, readImage, saveWithScreenshot, transactionUsed } from "@/lib/auth/payment";
import { itemsOf, orderName, priceOf } from "@/lib/books";
import { getSettings } from "@/lib/data";
import { sendOrderUpdate } from "@/lib/email";
import { formatMoney } from "@/lib/format";
import { allow, clientIp } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { screenshotSchema } from "@/lib/validation/account";
import { orderSchema } from "@/lib/validation/books";

/**
 * Places a book order with proof of payment. An admin checks the payment, as with registration. Anyone can order: a
 * signed-in student's order goes under My books, everyone else follows theirs at the returned `path`.
 */
export async function orderBooks(form: FormData): Promise<Result<{ path: string }>> {
  const account = await getAccount();
  const student = account && (account.home === "/app" || account.home === "/admin") ? account.profile : null;
  const parsed = orderSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(parsed.error.issues[0].message, String(parsed.error.issues[0].path[0] ?? "") || undefined);
  const v = parsed.data;
  if (!student && !v.email) return fail("You've been logged out. Refresh the page and log in again.");
  const file = screenshotSchema.safeParse(form.get("screenshot"));
  if (!file.success) return fail(file.error.issues[0].message, "screenshot");
  const settings = await getSettings();
  if (!settings.bookPack.open || !settings.paymentAccounts.some((a) => a.method === v.method)) return fail("Book orders aren't open right now. Please check back soon.");
  const price = priceOf(v.product, settings), items = itemsOf(v.product);
  // The price they were shown is the price they paid.
  if (Number(form.get("price")) !== price) return fail("The price changed while you were ordering. Refresh the page to see the new one.");
  const id = randomUUID(), path = student ? "/app/books" : `/order/${id}`;
  if (isMock) return { ok: true, path };
  // Schools and homes share one address, so visitors get more room than a single student.
  if (!(await (student ? allow(`books:${student.id}`, 10, 3600) : allow(`shop:${await clientIp()}`, 30, 3600)))) return fail("Too many tries. Wait an hour, or contact us.");

  const admin = createAdminClient();
  const used = await transactionUsed(admin, v.transactionId);
  if (used) return used;
  const shot = await readImage(file.data);
  if (!shot.ok) return shot;
  const saved = await saveWithScreenshot(admin, "book_orders", student?.id ?? null, {
    id, items, email: v.email ?? null, full_name: v.fullName, phone: v.phone, address: v.address, city: v.city, notes: v.notes ?? "", price, method: v.method, transaction_id: v.transactionId.toUpperCase(),
  }, shot);
  if (!saved.ok) return saved;
  const { data } = await admin.from("book_orders").select("number").eq("id", id).single();
  if (data) await sendOrderUpdate(v.email ?? student!.email, v.fullName, { number: data.number, status: "placed", summary: `${orderName(items)}: ${formatMoney(price)}, delivery included.` }, path);
  return { ok: true, path };
}
