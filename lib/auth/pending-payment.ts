import "server-only";

import { createClient } from "@/lib/supabase/server";
import { isMock } from "./mock-flag";

/** Has this student sent a payment that's waiting to be checked? A pending account without one still has to pay. */
export async function hasPendingPayment(userId: string) {
  if (isMock) return userId !== "mock-unpaid";
  const { data, error } = await (await createClient()).from("payments").select("id").eq("user_id", userId).eq("status", "pending").limit(1);
  if (error) throw new Error(`Could not load the payment: ${error.message}`);
  return data.length > 0;
}
