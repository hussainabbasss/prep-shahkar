"use client";

import { useState } from "react";

import { InlineAlert } from "@/components/product/feedback";
import { Field } from "@/components/product/field";
import { FileDropzone } from "@/components/product/file-dropzone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { sendPayment } from "@/lib/auth/actions";
import { shrinkImage } from "@/lib/shrink-image";
import { paymentSchema } from "@/lib/validation/account";
import { useHydrated } from "@/lib/use-hydrated";

type Account = { method: string; title: string; number: string };

/** Our accounts, then the student's payment details and screenshot. Used for first payments, corrections and renewals. */
export function PaymentForm({ accounts, price }: { accounts: Account[]; price: number }) {
  const hydrated = useHydrated();
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const a = (k: string) => ({ "aria-invalid": !!errors[k] || undefined, "aria-describedby": errors[k] ? `${k}-error` : undefined });

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const parsed = paymentSchema.safeParse(Object.fromEntries(form));
    const found: Record<string, string> = {};
    if (!parsed.success) for (const i of parsed.error.issues) found[String(i.path[0])] ??= i.message;
    if (!file) found.screenshot = "Upload a screenshot of your payment.";
    setErrors(found);
    if (!file || Object.keys(found).length) return;
    setLoading(true);
    try {
      form.set("screenshot", await shrinkImage(file));
      const result = await sendPayment(form);
      // A full page load, so nothing cached from before the account change is reused.
      if (result.ok) return window.location.assign("/pending");
      setErrors({ [result.field ?? "form"]: result.message });
    } catch {
      setErrors({ form: "We couldn't reach the server. Check your connection and try again." });
    }
    setLoading(false);
  };

  return (
    <form method="post" className="flex flex-col gap-4" onSubmit={submit} noValidate>
      {errors.form && <InlineAlert tone="danger" title="Payment not sent">{errors.form}</InlineAlert>}
      <ul className="flex flex-col divide-y rounded-md border" aria-label="Our payment accounts">
        {accounts.map((x) => (
          <li key={x.method} className="flex flex-wrap items-baseline justify-between gap-x-3 px-3 py-2 text-body-sm">
            <span className="flex flex-col">
              <span>{x.method}</span>
              <span className="text-caption text-muted-foreground">{x.title}</span>
            </span>
            <span className="tabular font-semibold break-all">{x.number}</span>
          </li>
        ))}
      </ul>
      <Field id="method" label="Payment method" required error={errors.method}>
        <Select name="method" defaultValue={accounts[0]?.method}>
          <SelectTrigger id="method" className="w-full" {...a("method")}><SelectValue /></SelectTrigger>
          <SelectContent>{accounts.map((x) => <SelectItem key={x.method} value={x.method}>{x.method}</SelectItem>)}</SelectContent>
        </Select>
      </Field>
      <Field id="transactionId" label="Transaction ID" required error={errors.transactionId}>
        <Input id="transactionId" name="transactionId" className="tabular uppercase" {...a("transactionId")} />
      </Field>
      <Field id="amount" label="Amount paid (Rs)" required error={errors.amount}>
        <Input id="amount" name="amount" inputMode="numeric" defaultValue={price} className="tabular" {...a("amount")} />
      </Field>
      <Field id="screenshot" label="Payment screenshot" required error={errors.screenshot}>
        <FileDropzone id="screenshot" invalid={!!errors.screenshot} onFileChange={setFile} />
      </Field>
      <Button type="submit" disabled={!hydrated} size="lg" loading={loading} className="w-full">Send payment</Button>
    </form>
  );
}
