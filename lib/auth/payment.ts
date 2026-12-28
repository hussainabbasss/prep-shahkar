import "server-only";

import { createHash, randomUUID } from "node:crypto";
import sharp from "sharp";
import type { z } from "zod";

import type { createAdminClient } from "@/lib/supabase/admin";
import type { ActionResult, paymentSchema } from "@/lib/validation/account";

type Admin = ReturnType<typeof createAdminClient>;
type Fail = Extract<ActionResult, { ok: false }>;
export const fail = (message: string, field?: string): Fail => ({ ok: false, message, field });

const DUPLICATE = "This transaction ID has already been used. Check it against your receipt.";

export async function transactionUsed(admin: Admin, transactionId: string) {
  const { data, error } = await admin.from("payments").select("id").eq("transaction_id", transactionId.toUpperCase()).neq("status", "rejected").limit(1);
  if (error) throw new Error(error.message);
  return data.length ? fail(DUPLICATE, "transactionId") : null;
}

/** Re-encodes the upload, which proves it is a real image and strips metadata such as location. */
export async function readImage(file: File, field = "screenshot") {
  if (file.size > 5 * 1024 * 1024) return fail("That image is over 5 MB. Try a smaller one.", field);
  const original = Buffer.from(await file.arrayBuffer());
  try {
    const image = await sharp(original, { limitInputPixels: 50_000_000 }).rotate()
      .resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
    return { ok: true as const, image, hash: createHash("sha256").update(original).digest("hex") };
  } catch {
    return fail("We couldn't read that image. Upload a JPG, PNG or WebP image.", field);
  }
}

type Row = Record<string, string | number | string[] | null>;
/** Uploads the screenshot and saves the payment (or book order) it belongs to. A failed save removes the upload. `userId` is null for a buyer without an account. */
export async function saveWithScreenshot(admin: Admin, table: "payments" | "book_orders", userId: string | null, row: Row, shot: { image: Buffer; hash: string }): Promise<ActionResult> {
  const path = `${userId ?? "shop"}/${randomUUID()}.webp`;
  const bucket = admin.storage.from("payment-proofs");
  const { error: uploadError } = await bucket.upload(path, shot.image, { contentType: "image/webp" });
  if (uploadError) {
    console.error("payment screenshot upload failed:", uploadError.message);
    return fail("We couldn't upload your screenshot. Try again.", "screenshot");
  }
  const { error } = await admin.from(table).insert({ ...row, user_id: userId, screenshot_path: path, screenshot_hash: shot.hash });
  if (!error) return { ok: true };
  await bucket.remove([path]);
  if (error.code === "23505") return fail(DUPLICATE, "transactionId");
  console.error(`saving to ${table} failed:`, error.message);
  return fail("We couldn't save your payment details. Try again.");
}

export const savePayment = (admin: Admin, userId: string, payment: z.infer<typeof paymentSchema>, shot: { image: Buffer; hash: string }) =>
  saveWithScreenshot(admin, "payments", userId, { method: payment.method, transaction_id: payment.transactionId.toUpperCase(), amount: Number(payment.amount) }, shot);
