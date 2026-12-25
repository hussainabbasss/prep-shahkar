"use client";

import { MailCheck } from "lucide-react";
import { useState } from "react";

import { Field } from "@/components/product/field";
import { InlineAlert } from "@/components/product/feedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requestPasswordReset } from "@/lib/auth/actions";
import { createClient } from "@/lib/supabase/client";
import { useHydrated } from "@/lib/use-hydrated";

export function ForgotForm({ linkFailed }: { linkFailed?: boolean }) {
  const hydrated = useHydrated();
  const [failed, setFailed] = useState(linkFailed ? "That reset link has expired or was opened in a different browser. Ask for a new one." : undefined);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  if (sent)
    return (
      <InlineAlert tone="success" title="Check your email">
        <span className="inline-flex items-center gap-2"><MailCheck className="size-4" aria-hidden /> If an account exists for that email, a reset link is on its way. It expires in 1 hour.</span>
      </InlineAlert>
    );
  return (
    <form method="post"
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const email = String(new FormData(e.currentTarget).get("email")).trim();
        setLoading(true);
        setFailed(undefined);
        const asked = await requestPasswordReset(email).catch(() => null);
        if (!asked?.ok) {
          setLoading(false);
          return setFailed(asked?.message ?? "We couldn't reach the server. Try again in a minute.");
        }
        if (asked.via === "email") return setSent(true);
        const { error } = await createClient().auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/auth/callback` });
        setLoading(false);
        if (error) return setFailed(error.status === 429 ? "Too many requests. Wait a few minutes and try again." : "We couldn't send the email. Try again in a minute.");
        setSent(true);
      }}
    >
      {failed && <InlineAlert tone="danger" title="No reset link sent">{failed}</InlineAlert>}
      <Field id="email" label="Email">
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Button type="submit" disabled={!hydrated} size="lg" loading={loading} className="w-full">Send reset link</Button>
    </form>
  );
}
