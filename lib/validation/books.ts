import { z } from "zod";

import { detailsSchema, paymentSchema } from "./account";

/** Shared by the order dialog and the server action. */
export const deliverySchema = detailsSchema.pick({ fullName: true, phone: true, city: true }).extend({
  address: z.string().trim().min(10, "Enter your full address: house, street and area.").max(300, "Keep the address under 300 characters."),
  notes: z.string().trim().max(300, "Keep the note under 300 characters.").optional(),
});
export const orderPaymentSchema = paymentSchema.omit({ amount: true });
export const orderSchema = deliverySchema.extend(orderPaymentSchema.shape);
