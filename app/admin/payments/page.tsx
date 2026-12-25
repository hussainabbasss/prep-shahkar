import type { Metadata } from "next";

import { PaymentsQueue } from "@/components/admin/payments-queue";
import { PageHeader } from "@/components/product/page-header";
import { emailIsOn } from "@/lib/email";
import { getSettings, listPayments } from "@/lib/data";

export const metadata: Metadata = { title: "Payments" };

export default async function PaymentsPage() {
  const [rows, settings] = await Promise.all([listPayments(), getSettings()]);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Payments" description="Check each screenshot and transaction ID, then approve or reject. Every decision is logged." />
      <PaymentsQueue rows={rows} price={settings.price} months={settings.accessMonths} emailOn={emailIsOn()} />
    </div>
  );
}
