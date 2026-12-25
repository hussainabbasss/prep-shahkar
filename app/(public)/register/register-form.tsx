"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import type { z } from "zod";

import { InlineAlert } from "@/components/product/feedback";
import { Field } from "@/components/product/field";
import { FileDropzone } from "@/components/product/file-dropzone";
import { PasswordInput } from "@/components/public/password-input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { finishLogin, mockLogin, registerStudent } from "@/lib/auth/actions";
import { isMock } from "@/lib/auth/mock-flag";
import { MOCK_PASSWORD } from "@/lib/auth/mock";
import { shrinkImage } from "@/lib/shrink-image";
import { createClient } from "@/lib/supabase/client";
import { registrationSchema, screenshotSchema } from "@/lib/validation/account";
import { useHydrated } from "@/lib/use-hydrated";

const schema = registrationSchema.extend({ screenshot: screenshotSchema });
type Input_ = z.input<typeof schema>;
type Values = z.output<typeof schema>;

function Section({ step, title, description, children }: { step: number; title: string; description?: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-5 rounded-lg border bg-card p-4 md:p-6">
      <legend className="sr-only">Step {step}: {title}</legend>
      <div className="flex flex-col gap-1">
        <h2 className="flex items-center gap-3 text-h4" aria-hidden>
          <span className="tabular grid size-7 place-items-center rounded-full bg-secondary text-body-sm font-bold text-secondary-foreground">{step}</span>
          {title}
        </h2>
        {description && <p className="text-body-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </fieldset>
  );
}

type Account = { method: string; title: string; number: string };

export function RegisterForm({ programs, price, accounts }: { programs: string[]; price: number; accounts: Account[] }) {
  const hydrated = useHydrated();
  const methods = accounts.map((a) => a.method);
  const [loading, setLoading] = useState(false);
  const { register, control, handleSubmit, setError, formState: { errors } } = useForm<Input_, unknown, Values>({
    resolver: zodResolver(schema),
    defaultValues: { amount: String(price), referral: "" },
  });
  const a = (k: keyof Input_) => ({
    "aria-invalid": !!errors[k] || undefined,
    "aria-describedby": errors[k] ? `${k}-error` : undefined,
  });

  const onSubmit = async (v: Values) => {
    setLoading(true);
    try {
      const form = new FormData();
      for (const [k, value] of Object.entries(v)) if (k !== "screenshot" && value !== undefined) form.set(k, String(value));
      form.set("screenshot", await shrinkImage(v.screenshot));
      const result = await registerStudent(form);
      if (!result.ok) {
        setLoading(false);
        return setError((result.field ?? "root") as keyof Values | "root", { message: result.message }, { shouldFocus: true });
      }
      if (isMock) {
        await mockLogin("pending@example.com", MOCK_PASSWORD);
        return window.location.assign("/pending");
      }
      // Sign in on this device so the student can follow their status without logging in again.
      const { error } = await createClient().auth.signInWithPassword({ email: v.email, password: v.password });
      const login = error ? null : await finishLogin();
      // A full page load, so nothing cached from before the account change is reused.
      window.location.assign(login?.ok ? login.to : "/login?reason=registered");
    } catch {
      setLoading(false);
      setError("root", { message: "We couldn't reach the server. Check your connection and try again." });
    }
  };

  const errorCount = Object.keys(errors).filter((k) => k !== "root").length;

  return (
    <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
      {errorCount > 0 && (
        <div role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-body-sm font-semibold text-danger">
          Please fix {errorCount} {errorCount === 1 ? "field" : "fields"} below.
        </div>
      )}

      {errors.root && <InlineAlert tone="danger" title="Registration not sent">{errors.root.message}</InlineAlert>}

      <Section step={1} title="Your details">
        <div className="grid gap-5 md:grid-cols-2">
          <Field id="fullName" label="Full name" required error={errors.fullName?.message} className="md:col-span-2">
            <Input id="fullName" autoComplete="name" {...a("fullName")} {...register("fullName")} />
          </Field>
          <Field id="email" label="Email" required error={errors.email?.message} helper="We'll send your approval here.">
            <Input id="email" type="email" autoComplete="email" {...a("email")} {...register("email")} />
          </Field>
          <Field id="phone" label="Phone (WhatsApp)" required error={errors.phone?.message}>
            <Input id="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0300 1234567" {...a("phone")} {...register("phone")} />
          </Field>
          <Field id="password" label="Password" required error={errors.password?.message} helper="At least 8 characters." className="md:col-span-2">
            <PasswordInput id="password" autoComplete="new-password" {...a("password")} {...register("password")} />
          </Field>
          <Field id="city" label="City" required error={errors.city?.message}>
            <Input id="city" autoComplete="address-level2" {...a("city")} {...register("city")} />
          </Field>
          <Field id="institution" label="School or college" required error={errors.institution?.message}>
            <Input id="institution" {...a("institution")} {...register("institution")} />
          </Field>
        </div>
      </Section>

      <Section step={2} title="Your target" description="Used to compare your scores with the right cut-off. You can change it later.">
        <div className="grid gap-5 md:grid-cols-2">
          <Field id="program" label="Program" required error={errors.program?.message}>
            <Controller name="program" control={control} render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="program" className="w-full" {...a("program")}><SelectValue placeholder="Choose a program" /></SelectTrigger>
                <SelectContent>{programs.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
              </Select>
            )} />
          </Field>
          <Field id="round" label="Test round" required error={errors.round?.message}>
            <Controller name="round" control={control} render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="round" className="w-full" {...a("round")}><SelectValue placeholder="Choose a round" /></SelectTrigger>
                <SelectContent>{["1", "2", "3"].map((r) => <SelectItem key={r} value={r}>Round {r}</SelectItem>)}</SelectContent>
              </Select>
            )} />
          </Field>
        </div>
      </Section>

      <Section step={3} title="Payment" description={`Send Rs ${price.toLocaleString("en-US")} to any of these accounts, then enter the details exactly as they appear on your receipt.`}>
        <ul className="grid gap-3 sm:grid-cols-3" aria-label="Our payment accounts">
          {accounts.map((a) => (
            <li key={a.method} className="flex flex-col gap-0.5 rounded-md border bg-background p-3">
              <span className="text-overline uppercase text-muted-foreground">{a.method}</span>
              <span className="tabular text-body-sm font-semibold break-all">{a.number}</span>
              <span className="text-caption text-muted-foreground">{a.title}</span>
            </li>
          ))}
        </ul>
        <div className="grid gap-5 md:grid-cols-2">
          <Field id="method" label="Payment method" required error={errors.method?.message}>
            <Controller name="method" control={control} render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="method" className="w-full" {...a("method")}><SelectValue placeholder="How did you pay?" /></SelectTrigger>
                <SelectContent>{methods.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
              </Select>
            )} />
          </Field>
          <Field id="amount" label="Amount paid (Rs)" required error={errors.amount?.message}>
            <Input id="amount" inputMode="numeric" className="tabular" {...a("amount")} {...register("amount")} />
          </Field>
          <Field id="transactionId" label="Transaction ID / reference number" required error={errors.transactionId?.message} className="md:col-span-2">
            <Input id="transactionId" className="tabular uppercase" autoCapitalize="characters" {...a("transactionId")} {...register("transactionId")} />
          </Field>
          <Field id="screenshot" label="Payment screenshot" required error={errors.screenshot?.message} className="md:col-span-2">
            <Controller name="screenshot" control={control} render={({ field }) => (
              <FileDropzone id="screenshot" invalid={!!errors.screenshot} onFileChange={(f) => field.onChange(f ?? undefined)} />
            )} />
          </Field>
          <Field id="referral" label="Referral code" error={errors.referral?.message} helper="Optional. From a Shahkar Prep ambassador.">
            <Input id="referral" className="uppercase" {...register("referral")} />
          </Field>
        </div>
      </Section>

      <Section step={4} title="Before you submit">
        <div className="flex flex-col gap-4">
          {([
            ["terms", <>I agree to the <a href="/terms" target="_blank" className="font-semibold text-info hover:underline">terms of use</a> and <a href="/privacy" target="_blank" className="font-semibold text-info hover:underline">privacy policy</a>.</>],
            ["refunds", <>I understand that <strong>refunds are not applicable</strong> once my payment is approved.</>],
            ["affiliation", <>I understand that Shahkar Prep is <strong>not affiliated with IBA Karachi</strong>.</>],
          ] as const).map(([name, label]) => (
            <div key={name} className="flex flex-col gap-1">
              <label htmlFor={name} className="flex cursor-pointer items-start gap-3 text-body-sm">
                <Controller name={name} control={control} render={({ field }) => (
                  <Checkbox id={name} checked={field.value === true} onCheckedChange={(v) => field.onChange(v === true ? true : undefined)} className="mt-0.5" {...a(name)} />
                )} />
                <span>{label}</span>
              </label>
              {errors[name] && <p id={`${name}-error`} className="pl-8 text-caption text-danger">{errors[name]?.message}</p>}
            </div>
          ))}
        </div>
      </Section>

      <Button type="submit" disabled={!hydrated} size="lg" loading={loading} className="w-full md:w-auto md:self-end">Submit registration</Button>
    </form>
  );
}
