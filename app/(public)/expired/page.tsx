import { CalendarX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard, StatusIcon } from "@/components/public/auth-card";
import { LogOutButton } from "@/components/public/log-out-button";
import { Button } from "@/components/ui/button";
import { requireAccount } from "@/lib/auth/account";
import { getSettings } from "@/lib/data";
import { formatDate, formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "Access ended" };

export default async function ExpiredPage() {
  const [settings, { profile }] = await Promise.all([getSettings(), requireAccount()]);
  return (
    <AuthCard
      icon={<StatusIcon tone="neutral"><CalendarX /></StatusIcon>}
      title="Your access has ended"
      description={`${profile.accessExpiresAt ? `Your access finished on ${formatDate(profile.accessExpiresAt)}.` : "Your access has finished."} Your attempts and results are kept, so you can pick up where you left off.`}
    >
      <div className="flex items-baseline justify-between rounded-md bg-muted p-4">
        <span className="text-body-sm">Renew for {settings.accessMonths} months</span>
        <span className="tabular text-h4">{formatMoney(settings.price)}</span>
      </div>
      <Button asChild size="lg" className="w-full"><Link href="/resubmit">Renew access</Link></Button>
      <LogOutButton />
    </AuthCard>
  );
}
