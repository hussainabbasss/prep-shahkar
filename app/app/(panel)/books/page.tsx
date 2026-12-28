import { BookOpen } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { BooksCard } from "@/components/books/books-card";
import { OrderBadge } from "@/components/books/order-badge";
import { OrderTracker } from "@/components/books/order-tracker";
import { EmptyState, InlineAlert } from "@/components/product/feedback";
import { PageHeader } from "@/components/product/page-header";
import { Card } from "@/components/ui/card";
import { requireAccount } from "@/lib/auth/account";
import { BOOKS_REFUND, isActive, orderName, orderUpdate } from "@/lib/books";
import { getSettings, listMyOrders } from "@/lib/data";
import { formatDate, formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "My books" };

export default async function BooksPage() {
  const [{ profile }, orders, settings] = await Promise.all([requireAccount("app"), listMyOrders(), getSettings()]);
  const canBuy = settings.bookPack.open && !!orders && !orders.some(isActive);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="My books" description="Order the printed books and follow them to your door." />
      {!orders && <InlineAlert tone="danger" title="We couldn't load your orders">Refresh the page to try again.</InlineAlert>}
      {orders?.map((o) => (
        <Card key={o.id} role="article" aria-label={`Order #${o.number}`} className="gap-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="tabular text-h4">Order #{o.number}</h2>
              <p className="text-body-sm text-muted-foreground">Placed {formatDate(o.createdAt)}</p>
            </div>
            <OrderBadge status={o.status} />
          </div>
          {o.status === "cancelled" ? (
            <InlineAlert tone="danger" title="This order was cancelled">{o.message}</InlineAlert>
          ) : (
            <>
              <OrderTracker order={o} />
              {o.status === "placed" && <p className="text-body-sm text-muted-foreground">{orderUpdate(o).body}</p>}
              {o.message && <InlineAlert tone="info" title="Message from us">{o.message}</InlineAlert>}
            </>
          )}
          <dl className="grid gap-4 border-t pt-5 text-body-sm sm:grid-cols-2 lg:grid-cols-4">
            <Detail label="Your order">{orderName(o.items)}</Detail>
            <Detail label="Paid">{formatMoney(o.price)} by {o.method}</Detail>
            <Detail label="Delivering to">{o.fullName}, {o.address}, {o.city}</Detail>
            <Detail label="Courier">{o.courier || o.trackingNumber ? <>{o.courier}{o.trackingNumber && <span className="tabular block select-all">{o.trackingNumber}</span>}</> : "Shown here once it's sent"}</Detail>
          </dl>
        </Card>
      ))}
      {!!orders?.length && <p className="text-body-sm text-muted-foreground">{BOOKS_REFUND} You can reach us on the <Link href="/app/feedback" className="font-semibold text-info underline underline-offset-4">Feedback</Link> page.</p>}
      {canBuy && <BooksCard pack={settings.bookPack} accounts={settings.paymentAccounts} profile={profile} />}
      {settings.bookPack.open && <p className="text-body-sm text-muted-foreground">Want just one book? <Link href="/study-material" className="font-semibold text-info underline underline-offset-4">See them all in Study material</Link>.</p>}
      {orders?.length === 0 && !canBuy && <EmptyState icon={BookOpen} title="No orders yet" description="Book orders are closed right now. Check back soon." />}
    </div>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex min-w-0 flex-col gap-0.5"><dt className="text-caption text-muted-foreground">{label}</dt><dd className="font-semibold break-words">{children}</dd></div>;
}
