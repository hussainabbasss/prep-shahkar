import { z } from "zod";

/** Shared by the forms (instant feedback) and the server actions (the check that counts). */
export const paymentMethods = ["JazzCash", "Easypaisa", "Bank transfer"] as const;

export const passwordSchema = z.string().min(8, "Use at least 8 characters.").max(72, "Use 72 characters or fewer.");

export const detailsSchema = z.object({
  fullName: z.string().trim().min(3, "Enter your full name.").max(120, "That name is too long."),
  phone: z.string().trim().regex(/^03\d{2}[\s-]?\d{7}$/, "Enter a Pakistani mobile number, like 0300 1234567."),
  city: z.string().trim().min(2, "Enter your city.").max(80, "That city name is too long."),
  program: z.string().min(1, "Choose the program you're aiming for.").max(80),
  round: z.string({ error: "Choose your test round." }).regex(/^[123]$/, "Choose your test round."),
});

export const paymentSchema = z.object({
  method: z.enum(paymentMethods, { error: "Choose how you paid." }),
  transactionId: z.string().trim().min(6, "Enter the transaction ID from your receipt.").max(80, "That transaction ID is too long."),
  amount: z.string().trim().regex(/^[1-9]\d{0,6}$/, "Enter the amount in rupees, numbers only."),
});

export const registrationSchema = detailsSchema.extend(paymentSchema.shape).extend({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: passwordSchema,
  institution: z.string().trim().min(2, "Enter your school or college.").max(160, "That name is too long."),
  referral: z.string().trim().max(40, "That code is too long.").optional(),
  terms: z.literal(true, { error: "You need to agree to the terms." }),
  refunds: z.literal(true, { error: "Please confirm you understand the refund policy." }),
  affiliation: z.literal(true, { error: "Please confirm you've read this notice." }),
});

export const screenshotSchema = z.custom<File>((v) => typeof File !== "undefined" && v instanceof File && v.size > 0, {
  error: "Upload a screenshot of your payment.",
});

/** What every account action returns: success, or a message and (optionally) the field it belongs to. */
export type ActionResult = { ok: true } | { ok: false; message: string; field?: string };
