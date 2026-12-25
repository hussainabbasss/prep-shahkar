import "server-only";

import { createClient } from "@supabase/supabase-js";

import { supabaseEnv } from "./env";

/**
 * Bypasses Row Level Security. Only for jobs no signed-in user can do (e.g. storing a payment
 * proof during registration). Check permissions yourself before calling it.
 */
export function createAdminClient() {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw new Error("SUPABASE_SECRET_KEY is not set.");
  return createClient(supabaseEnv().url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
