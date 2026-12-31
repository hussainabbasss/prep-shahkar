import type { Metadata } from "next";

import { EmailBooks } from "@/components/admin/email-books";
import { OrdersManager } from "@/components/admin/orders-manager";
import { PageHeader } from "@/components/product/page-header";
import { offerAudience } from "@/lib/books-offer";
import { getSettings, listBookOrders } from "@/lib/data";
import { booksOffer } from "@/lib/email";
import { renderEmail } from "@/lib/email-template";

export const metadata: Metadata = { title: "Book orders" };

export default async function OrdersPage() {
  const [orders, settings, { due, ...skipped }] = await Promise.all([listBookOrders(), getSettings(), offerAudience()]);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Book orders" description="Check each payment, then update the order as it's packed, sent and delivered. The buyer is told about every change."
        actions={settings.bookPack.open && <EmailBooks due={due.length} {...skipped} preview={renderEmail(booksOffer({ id: "", name: due[0]?.fullName ?? "Ayesha" }, settings))} />} />
      <OrdersManager orders={orders} />
    </div>
  );
}
