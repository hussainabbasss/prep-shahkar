import { Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { InlineAlert } from "@/components/product/feedback";
import { AuthCard, StatusIcon } from "@/components/public/auth-card";
import { LogOutButton } from "@/components/public/log-out-button";
import { PaymentForm } from "@/components/public/payment-form";
import { requireAccount } from "@/lib/auth/account";
import { hasPendingPayment } from "@/lib/auth/pending-payment";
import { getSettings } from "@/lib/data";
import { formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "Pay and upload your screenshot" };

/** For students who have registered but haven't sent a payment yet. */
export default async function PayPage({ searchParams }: { searchParams: Promise<{ emailed?: string }> }) {
  const { home, profile } = await requireAccount();
  if (home !== "/pending") redirect(home);
  const [settings, waiting, { emailed }] = await Promise.all([getSettings(), hasPendingPayment(profile.id), searchParams]);
  if (waiting) redirect("/pending");
  return (
    <AuthCard
      className="max-w-lg"
      icon={<StatusIcon tone="info"><Wallet /></StatusIcon>}
      title="You're registered. Now pay to get started"
      description={`Send ${formatMoney(settings.price)} to any of these accounts, then add your payment details and screenshot. You get ${settings.accessMonths} months of full access once we've checked it.`}
      footer={<>Trouble paying? <Link href="/contact" className="font-semibold text-info hover:underline">Contact us</Link></>}
    >
      <InlineAlert tone="info" title="Not ready to pay yet?">
        {emailed === "1" ? `We've emailed a link to this page to ${profile.email}. ` : ""}Your account is saved. Log in any time to come back here.
      </InlineAlert>
      <PaymentForm accounts={settings.paymentAccounts} price={settings.price} />
      <LogOutButton />
    </AuthCard>
  );
}
