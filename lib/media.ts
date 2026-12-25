import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

/** Short-lived links for private files. Six hours, so images outlast a full mock. Only pass paths the caller may already see. */
export async function mediaUrls(paths: (string | null | undefined)[], bucket: "question-media" | "feedback-media" | "payment-proofs" = "question-media") {
  const wanted = [...new Set(paths.filter((p): p is string => !!p))];
  const urls = new Map<string, string>();
  if (!wanted.length) return urls;
  const { data, error } = await createAdminClient().storage.from(bucket).createSignedUrls(wanted, 6 * 3600);
  if (error) {
    console.error("signing media links failed:", error.message);
    return urls;
  }
  data.forEach((d) => d.path && d.signedUrl && urls.set(d.path, d.signedUrl));
  return urls;
}
