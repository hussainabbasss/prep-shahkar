"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Field } from "@/components/product/field";
import { InlineAlert } from "@/components/product/feedback";
import { PasswordInput } from "@/components/public/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { finishLogin, mockLogin } from "@/lib/auth/actions";
import { isMock } from "@/lib/auth/mock-flag";
import { createClient } from "@/lib/supabase/client";
import { useHydrated } from "@/lib/use-hydrated";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

const notices = {
  device: { title: "You were logged out", body: "Your account was used on another device. You can be logged in on up to 2 devices." },
  registered: { title: "Your account is ready", body: "Log in to pay and upload your payment screenshot." },
  reset: { title: "Password changed", body: "Log in with your new password." },
} as const;

export function LoginForm({ reason, next }: { reason?: string; next?: string }) {
  const hydrated = useHydrated();
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState<string>();
  const notice = reason && reason in notices ? notices[reason as keyof typeof notices] : null;
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  const onSubmit = async (v: z.infer<typeof schema>) => {
    setLoading(true);
    setFailed(undefined);
    try {
      // Signing in from the browser keeps Supabase's login rate limit per person, not per server.
      const { error } = isMock ? { error: null } : await createClient().auth.signInWithPassword(v);
      const result = isMock
        ? await mockLogin(v.email, v.password, next)
        : error
        ? { ok: false as const, message: error.code === "invalid_credentials" ? "That email and password don't match. Try again or reset your password." : error.status === 429 ? "Too many attempts. Wait a few minutes and try again." : "We couldn't log you in. Try again in a minute." }
        : await finishLogin(next);
      // A full page load, so nothing cached from before the account change is reused.
      if (result.ok) return window.location.assign(result.to);
      setFailed(result.message);
    } catch {
      setFailed("We couldn't reach the server. Check your connection and try again.");
    }
    setLoading(false);
  };

  return (
    <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      {notice && !failed && <InlineAlert tone={reason === "device" ? "warning" : "success"} title={notice.title}>{notice.body}</InlineAlert>}
      {failed && <InlineAlert tone="danger" title="Not logged in">{failed}</InlineAlert>}
      <Field id="email" label="Email" error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email || undefined} aria-describedby={errors.email ? "email-error" : undefined} {...register("email")} />
      </Field>
      <Field id="password" label="Password" error={errors.password?.message}>
        <PasswordInput id="password" autoComplete="current-password" aria-invalid={!!errors.password || undefined} aria-describedby={errors.password ? "password-error" : undefined} {...register("password")} />
      </Field>
      <Link href="/forgot-password" className="self-start text-body-sm font-semibold text-info hover:underline">Forgot password?</Link>
      <Button type="submit" disabled={!hydrated} size="lg" loading={loading} className="mt-2 w-full">Log in</Button>
    </form>
  );
}
