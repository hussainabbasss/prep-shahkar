import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { OrderBadge } from "@/components/books/order-badge";
import { OrderTracker } from "@/components/books/order-tracker";
import { LateScripts } from "@/components/late-scripts";
import { InlineAlert } from "@/components/product/feedback";
import { ContactLink } from "@/components/public/legal-page";
import { Card } from "@/components/ui/card";
import { BOOKS_REFUND, orderName, orderUpdate } from "@/lib/books";
import { getOrderByLink } from "@/lib/data";
import { formatDate, formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Follows one order without logging in. Whoever has the link can open it, so it shows no address or phone number. */
export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) notFound();
  const o = await getOrderByLink(id);
  if (!o) notFound();
  return (
    <LateScripts>
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10 md:px-6 md:py-16">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="tabular text-h1-m md:text-h1">Order #{o.number}</h1>
          <p className="text-body-sm text-muted-foreground">Placed {formatDate(o.createdAt)}</p>
        </div>
        <OrderBadge status={o.status} />
      </header>
      {o.status === "placed" && (
        <InlineAlert tone="success" title="We've got your order">
          We&apos;re checking your payment now. Save this page: it&apos;s where you can follow your order.
        </InlineAlert>
      )}
      <Card className="gap-6">
        {o.status === "cancelled" ? (
          <InlineAlert tone="danger" title="This order was cancelled">{o.message}</InlineAlert>
        ) : (
          <>
            <OrderTracker order={o} />
            {o.status !== "placed" && <p className="text-body-sm text-muted-foreground">{orderUpdate({ number: o.number, status: o.status }).body}</p>}
            {o.message && <InlineAlert tone="info" title="Message from us">{o.message}</InlineAlert>}
          </>
        )}
        <dl className="grid gap-4 border-t pt-5 text-body-sm sm:grid-cols-2">
          <Detail label="Your order">{orderName(o.items)}</Detail>
          <Detail label="Paid">{formatMoney(o.price)} by {o.method}</Detail>
          <Detail label="Delivering to">{o.fullName}, {o.city}</Detail>
          <Detail label="Courier">{o.courier || o.trackingNumber ? <>{o.courier}{o.trackingNumber && <span className="tabular block select-all">{o.trackingNumber}</span>}</> : "Shown here once it's sent"}</Detail>
        </dl>
      </Card>
      <p className="text-body-sm text-muted-foreground [&_a]:font-semibold [&_a]:text-info [&_a]:underline [&_a]:underline-offset-4">{BOOKS_REFUND} Something wrong with your order? Email <ContactLink /> with your order number.</p>
    </div>
    </LateScripts>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex min-w-0 flex-col gap-0.5"><dt className="text-caption text-muted-foreground">{label}</dt><dd className="font-semibold break-words">{children}</dd></div>;
}
