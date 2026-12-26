import { CircleX, RefreshCw } from "lucide-react";
import type { Metadata } from "next";

import { InlineAlert } from "@/components/product/feedback";
import { AuthCard, StatusIcon } from "@/components/public/auth-card";
import { LogOutButton } from "@/components/public/log-out-button";
import { PaymentForm } from "@/components/public/payment-form";
import { isMock } from "@/lib/auth/mock-flag";
import { requireAccount } from "@/lib/auth/account";
import { getSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Resubmit payment" };

export default async function ResubmitPage() {
  const [settings, { home }] = await Promise.all([getSettings(), requireAccount()]);
  const renewing = home === "/expired";
  const { data: last } = renewing
    ? { data: null }
    : isMock
    ? { data: { rejection_reason: "The transaction ID doesn't match the screenshot." } }
    : await (await createClient()).from("payments").select("rejection_reason").eq("status", "rejected").order("created_at", { ascending: false }).limit(1).maybeSingle();
  return (
    <AuthCard
      className="max-w-lg"
      icon={renewing ? <StatusIcon tone="info"><RefreshCw /></StatusIcon> : <StatusIcon tone="danger"><CircleX /></StatusIcon>}
      title={renewing ? "Renew your access" : "We couldn't verify your payment"}
      description={renewing ? "Send your new payment, then enter its details here. Your attempts and results are kept." : "Fix the issue below and send your payment details again. Your other registration details are saved."}
    >
      {last?.rejection_reason && <InlineAlert tone="danger" title="Reason from our team">{last.rejection_reason}</InlineAlert>}
      <PaymentForm accounts={settings.paymentAccounts} price={settings.price} />
      <LogOutButton />
    </AuthCard>
  );
}
