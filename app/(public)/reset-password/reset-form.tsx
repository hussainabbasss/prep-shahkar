"use client";

import { useState } from "react";

import { Field } from "@/components/product/field";
import { PasswordInput } from "@/components/public/password-input";
import { Button } from "@/components/ui/button";
import { logOutEverywhere } from "@/lib/auth/actions";
import { isMock } from "@/lib/auth/mock-flag";
import { createClient } from "@/lib/supabase/client";
import { passwordSchema } from "@/lib/validation/account";
import { useHydrated } from "@/lib/use-hydrated";

export function ResetForm({ token }: { token?: string }) {
  const hydrated = useHydrated();
  const [error, setError] = useState<string>();
  const [verified, setVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  return (
    <form method="post"
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const p = String(f.get("password"));
        const check = passwordSchema.safeParse(p);
        if (!check.success) return setError(check.error.issues[0].message);
        if (p !== f.get("confirm")) return setError("The passwords don't match.");
        setError(undefined);
        setLoading(true);
        const auth = isMock ? null! : createClient().auth;
        if (token && !verified && !isMock) {
          // Checked on submit, not on open, so email scanners that open links can't use it up.
          const { error: expired } = await auth.verifyOtp({ type: "recovery", token_hash: token });
          if (expired) {
            setLoading(false);
            return setError("Your reset link has expired. Ask for a new one from the login page.");
          }
          setVerified(true);
        }
        const { error: failed } = isMock ? { error: null } : await auth.updateUser({ password: p });
        if (failed) {
          setLoading(false);
          return setError(
            failed.code === "same_password" ? "Choose a password you haven't used here before."
              : failed.code === "weak_password" ? "That password is too easy to guess. Try a longer one."
                : "Your reset link has expired. Ask for a new one from the login page.",
          );
        }
        await logOutEverywhere();
        // A full page load, so nothing cached from before the account change is reused.
        window.location.assign("/login?reason=reset");
      }}
    >
      <Field id="password" label="New password">
        <PasswordInput id="password" name="password" autoComplete="new-password" />
      </Field>
      <Field id="confirm" label="Confirm new password" error={error}>
        <PasswordInput id="confirm" name="confirm" autoComplete="new-password" aria-invalid={!!error || undefined} />
      </Field>
      <Button type="submit" disabled={!hydrated} size="lg" loading={loading} className="w-full">Save new password</Button>
    </form>
  );
}
