"use client";

import { Copy, PackageOpen, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { TimeAgo } from "@/components/product/time-ago";
import { OrderBadge } from "@/components/books/order-badge";
import { EmptyState, InlineAlert } from "@/components/product/feedback";
import { Field } from "@/components/product/field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { orderScreenshot, updateOrder } from "@/lib/actions/admin";
import { books, orderName, orderStatuses } from "@/lib/books";
import { formatDateTime, formatMoney } from "@/lib/format";
import { useAction, useSynced } from "@/lib/hooks/use-action";
import type { BookOrder, OrderStatus } from "@/lib/types";
import { AdminTable, KV, MobileCard, MobileList, THead, Td, Th, Tr } from "./table";
import { FilterSelect, SearchInput, Toolbar } from "./toolbar";

type Row = BookOrder & { email: string; hasAccount: boolean; sameScreenshot: boolean };
type Change = { status: OrderStatus; courier: string; trackingNumber: string; message: string };

const names: Record<OrderStatus, string> = { placed: "Checking payment", confirmed: "Payment confirmed", packed: "Packed", shipped: "On the way", delivered: "Delivered", cancelled: "Cancelled" };
const EMAIL_NOTE = { sent: "We've emailed the buyer.", off: "They'll see it when they check their order.", failed: "The email didn't send, but they'll see it when they check their order." };

export function OrdersManager({ orders }: { orders: Row[] }) {
  const [rows, setRows] = useSynced(orders);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const { pending, run } = useAction();

  const q = query.trim().toLowerCase().replace(/^#/, "");
  const visible = rows.filter((o) => (status === "all" || o.status === status)
    && (!q || [String(o.number), o.fullName, o.email, o.phone, o.city, o.transactionId, o.trackingNumber ?? ""].some((v) => v.toLowerCase().includes(q))));
  const open = rows.find((o) => o.id === openId);

  const save = (o: Row, change: Change) => run(() => updateOrder(o.id, change), ({ email, changed }) => {
    if (!changed) return void toast("Nothing to save", { description: "This order is already up to date." });
    setRows((rs) => rs.map((r) => (r.id === o.id ? { ...r, ...change, courier: change.courier || null, trackingNumber: change.trackingNumber || null, message: change.message || null } : r)));
    setOpenId(null);
    toast.success(`Order #${o.number}: ${names[change.status]}`, { description: EMAIL_NOTE[email] });
  });

  return (
    <div className="flex flex-col gap-4">
      <Toolbar onClear={() => { setQuery(""); setStatus("all"); }} active={!!q || status !== "all"}>
        <SearchInput value={query} onChange={setQuery} placeholder="Order, name, phone or tracking" label="Search orders" />
        <FilterSelect label="Status" value={status} onChange={setStatus} options={orderStatuses.map((s) => ({ value: s, label: `${names[s]} (${rows.filter((r) => r.status === s).length})` }))} />
      </Toolbar>
      {visible.length === 0 ? (
        <EmptyState icon={PackageOpen} title={rows.length ? "No matching orders" : "No orders yet"} description={rows.length ? undefined : "Orders appear here as soon as someone buys a book."} />
      ) : (
        <>
          <AdminTable label="Book orders">
            <THead><tr><Th>Order</Th><Th>Books</Th><Th>Buyer</Th><Th>City</Th><Th numeric>Price</Th><Th>Tracking</Th><Th>Placed</Th><Th>Status</Th></tr></THead>
            <tbody>
              {visible.map((o) => (
                <Tr key={o.id} onClick={() => setOpenId(o.id)}>
                  <Td><button className="tabular font-semibold" onClick={(e) => { e.stopPropagation(); setOpenId(o.id); }}>#{o.number}</button></Td>
                  <Td>{orderName(o.items)}</Td>
                  <Td><span className="flex flex-col"><span className="font-semibold">{o.fullName}</span><span className="tabular text-caption text-muted-foreground">{o.phone}</span></span></Td>
                  <Td>{o.city}</Td>
                  <Td numeric>{formatMoney(o.price)}</Td>
                  <Td className="tabular">{o.trackingNumber ?? <span className="text-muted-foreground">—</span>}</Td>
                  <Td className="whitespace-nowrap text-muted-foreground"><TimeAgo iso={o.createdAt} /></Td>
                  <Td><span className="flex flex-wrap gap-2"><OrderBadge status={o.status} />{o.sameScreenshot && o.status === "placed" && <Badge tone="warning"><TriangleAlert aria-hidden /> Same screenshot</Badge>}</span></Td>
                </Tr>
              ))}
            </tbody>
          </AdminTable>
          <MobileList>
            {visible.map((o) => (
              <MobileCard key={o.id}>
                <div className="flex items-start justify-between gap-3">
                  <div><p className="tabular font-semibold">#{o.number} {o.fullName}</p><p className="text-body-sm">{orderName(o.items)}</p><p className="text-caption text-muted-foreground">{o.city} · <TimeAgo iso={o.createdAt} /></p></div>
                  <p className="tabular font-bold">{formatMoney(o.price)}</p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2"><OrderBadge status={o.status} /><Button variant="secondary" size="sm" onClick={() => setOpenId(o.id)}>Update<span className="sr-only"> order #{o.number}</span></Button></div>
              </MobileCard>
            ))}
          </MobileList>
        </>
      )}
      <Sheet open={!!open} onOpenChange={(v) => !v && setOpenId(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">{open && <OrderDetail key={open.id} order={open} busy={pending} onSave={(c) => save(open, c)} />}</SheetContent>
      </Sheet>
    </div>
  );
}

function OrderDetail({ order: o, busy, onSave }: { order: Row; busy: boolean; onSave: (c: Change) => void }) {
  const [c, setC] = useState<Change>({ status: o.status, courier: o.courier ?? "", trackingNumber: o.trackingNumber ?? "", message: o.message ?? "" });
  const [error, setError] = useState<string>();
  const [shot, setShot] = useState<{ url?: string; error?: string }>({});
  useEffect(() => {
    let open = true;
    orderScreenshot(o.id)
      .then((r) => open && setShot(r.ok ? { url: r.url } : { error: r.message }))
      .catch(() => open && setShot({ error: "We couldn't load the screenshot. Close this and try again." }));
    return () => { open = false; };
  }, [o.id]);
  const label = `${o.fullName}\n${o.phone}\n${o.address}\n${o.city}${o.notes ? `\nNote: ${o.notes}` : ""}`;

  return (
    <div className="flex flex-col gap-6 pb-6">
      <SheetHeader className="px-6 pt-6 pb-0">
        <div className="flex flex-wrap items-center gap-3"><SheetTitle className="tabular">Order #{o.number}</SheetTitle><OrderBadge status={o.status} /></div>
        <SheetDescription>Placed {formatDateTime(o.createdAt)} by {o.email}{o.hasAccount ? "" : " (no account)"}</SheetDescription>
      </SheetHeader>
      <form className="flex flex-col gap-4 px-6" onSubmit={(e) => {
        e.preventDefault();
        if (c.status === "cancelled" && !c.message.trim()) return setError("Write a reason so the buyer knows why it was cancelled.");
        setError(undefined);
        onSave({ status: c.status, courier: c.courier.trim(), trackingNumber: c.trackingNumber.trim(), message: c.message.trim() });
      }}>
        <Field id="o-status" label="Status">
          <Select value={c.status} onValueChange={(v) => setC({ ...c, status: v as OrderStatus })}>
            <SelectTrigger id="o-status" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>{orderStatuses.map((s) => <SelectItem key={s} value={s}>{names[s]}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="o-courier" label="Courier"><Input id="o-courier" value={c.courier} maxLength={80} placeholder="Such as TCS" onChange={(e) => setC({ ...c, courier: e.target.value })} /></Field>
          <Field id="o-tracking" label="Tracking number"><Input id="o-tracking" value={c.trackingNumber} maxLength={80} className="tabular" onChange={(e) => setC({ ...c, trackingNumber: e.target.value })} /></Field>
        </div>
        <Field id="o-message" label={c.status === "cancelled" ? "Reason shown to the buyer" : "Message to the buyer"} required={c.status === "cancelled"} error={error}>
          <Textarea id="o-message" rows={2} maxLength={500} value={c.message} aria-invalid={!!error || undefined} onChange={(e) => setC({ ...c, message: e.target.value })} />
        </Field>
        <Button type="submit" loading={busy} variant={c.status === "cancelled" && o.status !== "cancelled" ? "destructive" : "primary"}>{c.status === "cancelled" && o.status !== "cancelled" ? "Cancel order" : "Save update"}</Button>
      </form>

      <div className="flex flex-col gap-4 border-t px-6 pt-6">
        <h3 className="text-h4">Books to send</h3>
        <ul className="flex flex-col gap-1 rounded-md border p-4 text-body-sm font-semibold">{o.items.map((i) => <li key={i}>{books[i].title}</li>)}</ul>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-h4">Deliver to</h3>
          <Button variant="secondary" size="sm" onClick={() => navigator.clipboard.writeText(label).then(() => toast("Address copied"), () => toast.error("We couldn't copy that."))}><Copy /> Copy address</Button>
        </div>
        <p className="rounded-md border p-4 text-body-sm break-words whitespace-pre-line">{label}</p>
        <h3 className="text-h4">Payment</h3>
        {o.sameScreenshot && <InlineAlert tone="warning" title="Same screenshot used before">This image was also sent with another payment or order.</InlineAlert>}
        <dl className="grid grid-cols-2 gap-4 rounded-md border p-4">
          <KV label="Should have paid"><span className="tabular">{formatMoney(o.price)}</span></KV>
          <KV label="Method">{o.method}</KV>
          <KV label="Transaction ID"><span className="font-mono">{o.transactionId}</span></KV>
        </dl>
        <div className="flex justify-center rounded-md border bg-muted p-4">
          {shot.url ? (
            <a href={shot.url} target="_blank" rel="noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={shot.url} alt={`Payment screenshot for order #${o.number}`} className="max-h-120 rounded-sm bg-white" />
            </a>
          ) : <p role="status" className="grid h-48 place-items-center text-body-sm text-muted-foreground">{shot.error ?? "Loading screenshot…"}</p>}
        </div>
      </div>
    </div>
  );
}
