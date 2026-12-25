import type { Metadata } from "next";
import Link from "next/link";

import { InlineAlert } from "@/components/product/feedback";
import { getPrograms, getSettings } from "@/lib/data";
import { formatMoney } from "@/lib/format";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Register" };

export default async function RegisterPage() {
  const [settings, programs] = await Promise.all([getSettings(), getPrograms()]);
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:px-6 md:py-14 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <p className="text-overline uppercase text-muted-foreground">Register · takes a few minutes</p>
          <h1 className="text-h1-m md:text-h1">Register</h1>
          <p className="max-w-prose text-body text-muted-foreground">
            Fill in your details, pay to one of the accounts in step 3, and add your receipt. We check your payment and email you when you can log in, usually within a few hours.
          </p>
        </div>
        {settings.paymentAccounts.length === 0 && <InlineAlert tone="warning" title="Registration isn't open yet">We&apos;re still setting up our payment accounts. Please check back soon, and don&apos;t send any money until they&apos;re listed here.</InlineAlert>}
        {settings.paymentAccounts.length > 0 && <RegisterForm programs={programs} price={settings.price} accounts={settings.paymentAccounts} />}
        <p className="text-body-sm text-muted-foreground">
          Already registered? <Link href="/login" className="font-semibold text-info hover:underline">Log in</Link>
        </p>
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-24">
        <div className="flex flex-col gap-4 rounded-lg border bg-card p-5">
          <div>
            <p className="text-overline uppercase text-muted-foreground">Course fee</p>
            <p className="tabular text-h2">{formatMoney(settings.price)}</p>
            <p className="text-body-sm text-muted-foreground">{settings.accessMonths} months of full access</p>
          </div>
          <p className="border-t pt-3 text-body-sm text-muted-foreground">Account details are in step 3 of the form.</p>
        </div>
        <InlineAlert tone="info" title="Not affiliated with IBA Karachi">
          Shahkar Prep is an independent practice platform. All questions are original.
        </InlineAlert>
      </aside>
    </div>
  );
}
