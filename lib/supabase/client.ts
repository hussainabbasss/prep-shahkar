import { createBrowserClient } from "@supabase/ssr";

import { supabaseEnv } from "./env";

/** Browser client. Acts as the signed-in user, so Row Level Security applies. */
export function createClient() {
  const { url, publishableKey } = supabaseEnv();
  return createBrowserClient(url, publishableKey);
}
