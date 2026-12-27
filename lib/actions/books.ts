"use server";

import { requireAccount } from "@/lib/auth/account";
import { isMock } from "@/lib/auth/mock-flag";
import { fail, readImage, saveWithScreenshot, transactionUsed } from "@/lib/auth/payment";
import { getSettings } from "@/lib/data";
import { sendOrderUpdate } from "@/lib/email";
import { allow } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { screenshotSchema, type ActionResult } from "@/lib/validation/account";
import { orderSchema } from "@/lib/validation/books";

/** Places a book order with proof of payment. An admin checks the payment, as with registration. */
export async function orderBooks(form: FormData): Promise<ActionResult> {
  const { profile } = await requireAccount("app");
  const parsed = orderSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(parsed.error.issues[0].message, String(parsed.error.issues[0].path[0] ?? "") || undefined);
  const v = parsed.data;
  const file = screenshotSchema.safeParse(form.get("screenshot"));
  if (!file.success) return fail(file.error.issues[0].message, "screenshot");
  const { bookPack, paymentAccounts } = await getSettings();
  if (!bookPack.open || !paymentAccounts.some((a) => a.method === v.method)) return fail("Book orders aren't open right now. Please check back soon.");
  // The price they were shown is the price they paid.
  if (Number(form.get("price")) !== bookPack.price) return fail("The price changed while you were ordering. Refresh the page to see the new one.");
  if (isMock) return { ok: true };
  if (!(await allow(`books:${profile.id}`, 10, 3600))) return fail("Too many tries. Wait an hour, or contact us.");

  const admin = createAdminClient();
  const used = await transactionUsed(admin, v.transactionId);
  if (used) return used;
  const shot = await readImage(file.data);
  if (!shot.ok) return shot;
  const saved = await saveWithScreenshot(admin, "book_orders", profile.id, {
    full_name: v.fullName, phone: v.phone, address: v.address, city: v.city, notes: v.notes ?? "", price: bookPack.price, method: v.method, transaction_id: v.transactionId.toUpperCase(),
  }, shot);
  if (!saved.ok) return saved;
  const { data } = await admin.from("book_orders").select("number").eq("user_id", profile.id).order("created_at", { ascending: false }).limit(1).single();
  if (data) await sendOrderUpdate(profile.email, v.fullName, { number: data.number, status: "placed" });
  return { ok: true };
}
