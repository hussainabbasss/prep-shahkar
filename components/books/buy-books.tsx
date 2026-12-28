"use client";

import { ArrowLeft, ShoppingBag } from "lucide-react";
import { useRef, useState } from "react";

import { InlineAlert } from "@/components/product/feedback";
import { Field } from "@/components/product/field";
import { FileDropzone } from "@/components/product/file-dropzone";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { orderBooks } from "@/lib/actions/books";
import { BOOKS_REFUND, books, type ProductId } from "@/lib/books";
import { formatMoney } from "@/lib/format";
import { shrinkImage } from "@/lib/shrink-image";
import type { Settings } from "@/lib/types";
import { useHydrated } from "@/lib/use-hydrated";
import { cn } from "@/lib/utils";
import { deliverySchema, guestDeliverySchema, orderPaymentSchema } from "@/lib/validation/books";

/** Without a `person`, the buyer may not have an account, so the form also asks for an email. */
type Props = { product: ProductId; price: number; accounts: Settings["paymentAccounts"]; person?: { fullName: string; phone: string; city: string } };

export function BuyBooks({ compact, wide, ...props }: Props & { compact?: boolean; wide?: boolean }) {
  const hydrated = useHydrated();
  const [open, setOpen] = useState(false);
  if (!props.accounts.length) return <p className="text-body-sm text-muted-foreground">Orders open soon.</p>;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size={compact ? undefined : "lg"} disabled={!hydrated} className={cn("w-full", !wide && "sm:w-auto sm:self-start")}><ShoppingBag /> Buy now{props.product !== "pack" && <span className="sr-only">{books[props.product].title}</span>}</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-130"><OrderForm {...props} /></DialogContent>
    </Dialog>
  );
}

const DELIVERY_FIELDS = ["fullName", "email", "phone", "address", "city", "notes"];

/** Address, then payment. Both steps stay on the page, so going back never loses what was typed. */
function OrderForm({ product, price, accounts, person }: Props) {
  const delivery = person ? deliverySchema : guestDeliverySchema;
  const form = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState<1 | 2>(1);
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const a = (k: string) => ({ id: `order-${k}`, name: k, "aria-invalid": !!errors[k] || undefined, "aria-describedby": errors[k] ? `order-${k}-error` : undefined });

  const show = (found: Record<string, string>) => {
    setErrors(found);
    const first = Object.keys(found)[0];
    if (!first) return true;
    if (DELIVERY_FIELDS.includes(first)) setStep(1);
    requestAnimationFrame(() => document.getElementById(`order-${first}`)?.focus());
    return false;
  };
  const check = (schema: typeof deliverySchema | typeof guestDeliverySchema | typeof orderPaymentSchema, more: Record<string, string> = {}) => {
    const parsed = schema.safeParse(Object.fromEntries(new FormData(form.current!)));
    const found: Record<string, string> = {};
    if (!parsed.success) for (const i of parsed.error.issues) found[String(i.path[0])] ??= i.message;
    return show({ ...found, ...more });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (step === 1) { if (check(delivery)) setStep(2); return; }
    if (!check(orderPaymentSchema, file ? {} : { screenshot: "Upload a screenshot of your payment." })) return;
    setLoading(true);
    try {
      const data = new FormData(form.current!);
      data.set("screenshot", await shrinkImage(file!));
      data.set("price", String(price));
      data.set("product", product);
      const result = await orderBooks(data);
      if (result.ok) return window.location.assign(result.path); // a full load, so the order is there
      show({ [result.field ?? "form"]: result.message });
    } catch {
      setErrors({ form: "We couldn't reach the server. Check your connection and try again." });
    }
    setLoading(false);
  };

  return (
    <form ref={form} method="post" onSubmit={submit} onInput={(e) => { const k = (e.target as HTMLInputElement).name; if (errors[k]) setErrors({ ...errors, [k]: "" }); }} noValidate className="flex min-w-0 flex-col gap-5">
      <DialogHeader>
        <p className="text-overline text-muted-foreground uppercase">Step {step} of 2</p>
        <DialogTitle>{step === 1 ? `Where should we send your ${product === "pack" ? "books" : "order"}?` : `Pay ${formatMoney(price)}`}</DialogTitle>
        <DialogDescription>
          {step === 1 ? product === "pack" ? "Maths textbook, English textbook and the mock test." : `${books[product].title}, ${formatMoney(price)} with delivery.` : "Delivery is included. Send the money to one of these accounts, then upload your screenshot."}
        </DialogDescription>
      </DialogHeader>
      {errors.form && <InlineAlert tone="danger" title="Order not placed">{errors.form}</InlineAlert>}

      <div className={cn("flex flex-col gap-4", step !== 1 && "hidden")}>
        <Field id="order-fullName" label="Full name" required error={errors.fullName}>
          <Input {...a("fullName")} defaultValue={person?.fullName} autoComplete="name" />
        </Field>
        {!person && (
          <Field id="order-email" label="Email" required error={errors.email} helper="We'll send updates about your order here.">
            <Input {...a("email")} type="email" autoComplete="email" />
          </Field>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="order-phone" label="Phone number" required error={errors.phone}>
            <Input {...a("phone")} type="tel" defaultValue={person?.phone} autoComplete="tel" className="tabular" />
          </Field>
          <Field id="order-city" label="City" required error={errors.city}>
            <Input {...a("city")} defaultValue={person?.city} autoComplete="address-level2" />
          </Field>
        </div>
        <Field id="order-address" label="Delivery address" required error={errors.address}>
          <Textarea {...a("address")} rows={3} placeholder="House, street, area" autoComplete="street-address" />
        </Field>
        <Field id="order-notes" label="Note for the courier" error={errors.notes}>
          <Input {...a("notes")} placeholder="Optional, such as a landmark" />
        </Field>
        <Button type="submit" size="lg">Continue to payment</Button>
      </div>

      <div className={cn("flex flex-col gap-4", step !== 2 && "hidden")}>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-body-sm font-semibold">How are you paying?</legend>
          <RadioGroup name="method" defaultValue={accounts[0].method} className="gap-2">
            {accounts.map((x) => (
              <label key={x.method} className="flex cursor-pointer items-center gap-3 rounded-md border p-3 transition-colors hover:bg-muted has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-secondary">
                <RadioGroupItem value={x.method} />
                <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3 text-body-sm">
                  <span className="flex flex-col"><span className="font-semibold">{x.method}</span><span className="text-caption text-muted-foreground">{x.title}</span></span>
                  <span className="tabular font-semibold break-all select-all">{x.number}</span>
                </span>
              </label>
            ))}
          </RadioGroup>
        </fieldset>
        <Field id="order-transactionId" label="Transaction ID" required error={errors.transactionId}>
          <Input {...a("transactionId")} className="tabular uppercase" />
        </Field>
        <Field id="order-screenshot" label="Payment screenshot" required error={errors.screenshot}>
          <FileDropzone id="order-screenshot" invalid={!!errors.screenshot} onFileChange={setFile} />
        </Field>
        <p className="text-body-sm text-muted-foreground">{BOOKS_REFUND}</p>
        <div className="flex gap-3">
          <Button type="button" variant="secondary" size="lg" disabled={loading} onClick={() => setStep(1)}><ArrowLeft /> Back</Button>
          <Button type="submit" size="lg" loading={loading} className="flex-1">Place order</Button>
        </div>
      </div>
    </form>
  );
}
