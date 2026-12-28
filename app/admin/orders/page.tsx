import type { Metadata } from "next";

import { OrdersManager } from "@/components/admin/orders-manager";
import { PageHeader } from "@/components/product/page-header";
import { listBookOrders } from "@/lib/data";

export const metadata: Metadata = { title: "Book orders" };

export default async function OrdersPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Book orders" description="Check each payment, then update the order as it's packed, sent and delivered. The buyer is told about every change." />
      <OrdersManager orders={await listBookOrders()} />
    </div>
  );
}
