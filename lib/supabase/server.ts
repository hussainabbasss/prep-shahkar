import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { supabaseEnv } from "./env";

/** Server client. Acts as the signed-in user (from cookies), so Row Level Security applies. */
export async function createClient() {
  const { url, publishableKey } = supabaseEnv();
  const store = await cookies();
  return createServerClient(url, publishableKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Server Components can't write cookies; middleware refreshes the session instead.
        }
      },
    },
  });
}
