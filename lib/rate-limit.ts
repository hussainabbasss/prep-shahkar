import "server-only";

import { headers } from "next/headers";

import { createAdminClient } from "@/lib/supabase/admin";

/** True while `key` is under `max` uses per window. If the check itself fails, people are let through. */
export async function allow(key: string, max: number, seconds: number) {
  const { data, error } = await createAdminClient().rpc("hit_rate_limit", { p_key: key, p_max: max, p_seconds: seconds });
  if (error) console.error("rate limit check failed:", error.message);
  return error ? true : (data as boolean);
}

export async function clientIp() {
  return (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}
