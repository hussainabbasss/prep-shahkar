"use client";

import { CircleCheck, CircleX, Copy, TriangleAlert, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { TimeAgo } from "@/components/product/time-ago";
import { StatusBadge } from "@/components/product/badges";
import { EmptyState, InlineAlert } from "@/components/product/feedback";
import { Field } from "@/components/product/field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { paymentScreenshot, reviewPayments } from "@/lib/actions/admin";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { useAction, useSynced } from "@/lib/hooks/use-action";
import type { Payment, PaymentStatus, Profile } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AdminTable, KV, MobileCard, MobileList, THead, Td, Th, Tr } from "./table";
import { BulkBar, SearchInput, Toolbar } from "./toolbar";

type Row = { payment: Payment; student: Profile };

const EMAIL_NOTE = { sent: "We've emailed them.", off: "No email was sent, because email isn't set up yet.", failed: "The email didn't send, so message them yourself." };

const REJECT_PRESETS = [
  "The transaction ID doesn't match the screenshot.",
  "The amount paid is less than the course price.",
  "The screenshot is unclear. Please upload a clearer one.",
  "We couldn't find this payment in our account.",
];

export function PaymentsQueue({ rows: initial, price, months, emailOn }: { rows: Row[]; price: number; months: number; emailOn: boolean }) {
  const [rows, setRows] = useSynced(initial);
  const { pending, run } = useAction();
  const [tab, setTab] = useState<PaymentStatus>("pending");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [openId, setOpenId] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      pending: rows.filter((r) => r.payment.status === "pending").length,
      approved: rows.filter((r) => r.payment.status === "approved").length,
      rejected: rows.filter((r) => r.payment.status === "rejected").length,
    }),
    [rows],
  );

  const visible = rows.filter((r) => {
    if (r.payment.status !== tab) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return [r.student.fullName, r.student.email, r.student.phone, r.payment.transactionId].some((v) => v.toLowerCase().includes(q));
  });

  const setStatus = (ids: string[], status: PaymentStatus, reason?: string) => {
    setRows((rs) =>
      rs.map((r) =>
        ids.includes(r.payment.id)
          ? { ...r, payment: { ...r.payment, status, rejectionReason: reason ?? null, reviewedAt: new Date().toISOString(), reviewedBy: "Shahkar Admin" } }
          : r,
      ),
    );
    setSelected(new Set());
  };

  const approve = (ids: string[]) => run(() => reviewPayments(ids, true), ({ done, problems, email }) => {
    const names = rows.filter((r) => done.includes(r.payment.id)).map((r) => r.student.fullName);
    setStatus(done, "approved");
    setOpenId(null);
    toast.success(done.length === 1 ? `Approved ${names[0]}` : `Approved ${done.length} payments`, {
      description: `${EMAIL_NOTE[email]} Access runs for ${months} month${months === 1 ? "" : "s"}.`,
    });
    problems.forEach((p) => toast.error(p));
  });

  const open = rows.find((r) => r.payment.id === openId) ?? null;
  const rejecting = rows.find((r) => r.payment.id === rejectId) ?? null;
  const allChecked = visible.length > 0 && visible.every((r) => selected.has(r.payment.id));

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div className="flex flex-col gap-4">
      <Tabs value={tab} onValueChange={(v) => { setTab(v as PaymentStatus); setSelected(new Set()); }} className="gap-4">
        <TabsList className="h-11">
          {(["pending", "approved", "rejected"] as const).map((s) => (
            <TabsTrigger key={s} value={s} className="h-9 px-4 capitalize">
              {s} <span className="tabular ml-1 rounded-full bg-muted px-1.5 text-caption">{counts[s]}</span>
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={tab} className="flex flex-col gap-4">
      <Toolbar>
        <SearchInput value={query} onChange={setQuery} placeholder="Name, email, phone or transaction ID" label="Search payments" />
      </Toolbar>

      {visible.length === 0 ? (
        <EmptyState
          icon={CircleCheck}
          title={tab === "pending" ? "All caught up" : `No ${tab} payments`}
          description={query ? "Nothing matches your search." : tab === "pending" ? "New registrations will appear here." : undefined}
        />
      ) : (
        <>
          <AdminTable label={`${tab} payments`}>
            <THead>
              <tr>
                {tab === "pending" && (
                  <Th className="w-10">
                    <Checkbox
                      aria-label="Select all"
                      checked={allChecked}
                      onCheckedChange={(c) => setSelected(c ? new Set(visible.map((r) => r.payment.id)) : new Set())}
                    />
                  </Th>
                )}
                <Th>Student</Th>
                <Th className="hidden 2xl:table-cell">Phone</Th>
                <Th>Method</Th>
                <Th>Transaction ID</Th>
                <Th numeric>Amount</Th>
                <Th className="hidden 2xl:table-cell">Referral</Th>
                <Th>Submitted</Th>
                <Th>{tab === "pending" ? "Checks" : "Status"}</Th>
              </tr>
            </THead>
            <tbody>
              {visible.map(({ payment: p, student: s }) => (
                <Tr key={p.id} selected={selected.has(p.id)} onClick={() => setOpenId(p.id)}>
                  {tab === "pending" && (
                    <Td>
                      <span onClick={(e) => e.stopPropagation()}>
                        <Checkbox aria-label={`Select ${s.fullName}`} checked={selected.has(p.id)} onCheckedChange={() => toggle(p.id)} />
                      </span>
                    </Td>
                  )}
                  <Td>
                    <button className="flex flex-col text-left" onClick={(e) => { e.stopPropagation(); setOpenId(p.id); }}>
                      <span className="font-semibold">{s.fullName}</span>
                      <span className="text-caption text-muted-foreground">{s.email}</span>
                    </button>
                  </Td>
                  <Td className="tabular hidden whitespace-nowrap 2xl:table-cell">{s.phone}</Td>
                  <Td>{p.method}</Td>
                  <Td className="font-mono text-caption">{p.transactionId}</Td>
                  <Td numeric className={cn(p.amount < price && "font-bold text-danger")}>{formatMoney(p.amount)}</Td>
                  <Td className="hidden 2xl:table-cell">{s.referralCode ?? <span className="text-muted-foreground">—</span>}</Td>
                  <Td className="whitespace-nowrap text-muted-foreground"><TimeAgo iso={p.createdAt} /></Td>
                  <Td>
                    {tab === "pending" ? (
                      p.duplicateWarning || p.amount < price ? (
                        <Badge tone="warning" size="sm"><TriangleAlert aria-hidden /> {p.duplicateWarning ? "Possible duplicate" : "Amount short"}</Badge>
                      ) : (
                        <Badge tone="success" size="sm"><CircleCheck aria-hidden /> No issues</Badge>
                      )
                    ) : (
                      <StatusBadge status={p.status} />
                    )}
                  </Td>
                </Tr>
              ))}
            </tbody>
          </AdminTable>

          <MobileList>
            {visible.map(({ payment: p, student: s }) => (
              <MobileCard key={p.id}>
                <div className="flex items-start gap-3">
                  {tab === "pending" && <Checkbox aria-label={`Select ${s.fullName}`} checked={selected.has(p.id)} onCheckedChange={() => toggle(p.id)} className="mt-1" />}
                  <div className="flex flex-1 flex-col">
                    <p className="font-semibold">{s.fullName}</p>
                    <p className="text-caption text-muted-foreground">{s.email}</p>
                  </div>
                  <p className="tabular font-bold">{formatMoney(p.amount)}</p>
                </div>
                <p className="text-body-sm text-muted-foreground">
                  {p.method} · <span className="font-mono">{p.transactionId}</span> · <TimeAgo iso={p.createdAt} />
                </p>
                {p.duplicateWarning && (
                  <Badge tone="warning" size="sm" className="self-start"><TriangleAlert aria-hidden /> Possible duplicate</Badge>
                )}
                <Button variant="secondary" size="sm" onClick={() => setOpenId(p.id)}>Review payment</Button>
              </MobileCard>
            ))}
          </MobileList>
        </>
      )}
        </TabsContent>
      </Tabs>

      <BulkBar count={selected.size} onClear={() => setSelected(new Set())}>
        <Button size="sm" loading={pending} onClick={() => approve([...selected])}>
          <CircleCheck /> Approve {selected.size}
        </Button>
      </BulkBar>

      <Sheet open={!!open} onOpenChange={(o) => !o && setOpenId(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          {open && <PaymentDetail key={open.payment.id} row={open} price={price} busy={pending} onApprove={() => approve([open.payment.id])} onReject={() => setRejectId(open.payment.id)} />}
        </SheetContent>
      </Sheet>

      <RejectDialog
        row={rejecting}
        busy={pending}
        emailOn={emailOn}
        onClose={() => setRejectId(null)}
        onConfirm={(reason) => {
          if (!rejecting) return;
          run(() => reviewPayments([rejecting.payment.id], false, reason), ({ email }) => {
            setStatus([rejecting.payment.id], "rejected", reason);
            setRejectId(null);
            setOpenId(null);
            toast(`Rejected ${rejecting.student.fullName}`, { description: `${EMAIL_NOTE[email]} They'll see your reason when they log in.` });
          });
        }}
      />
    </div>
  );
}

function PaymentDetail({ row, price, busy, onApprove, onReject }: { row: Row; price: number; busy: boolean; onApprove: () => void; onReject: () => void }) {
  const { payment: p, student: s } = row;
  const [zoom, setZoom] = useState(false);
  const [shot, setShot] = useState<{ url?: string; error?: string }>({});
  useEffect(() => {
    let open = true;
    paymentScreenshot(p.id)
      .then((r) => open && setShot(r.ok ? { url: r.url } : { error: r.message }))
      .catch(() => open && setShot({ error: "We couldn't load the screenshot. Close this and try again." }));
    return () => { open = false; };
  }, [p.id]);
  return (
    <div className="flex flex-col gap-6 pb-6">
      <SheetHeader className="px-6 pt-6 pb-0">
        <div className="flex items-center gap-3">
          <SheetTitle>{s.fullName}</SheetTitle>
          <StatusBadge status={p.status} />
        </div>
        <SheetDescription>Submitted {formatDateTime(p.createdAt)}</SheetDescription>
      </SheetHeader>

      <div className="flex flex-col gap-4 px-6">
        {p.duplicateWarning && <InlineAlert tone="warning" title="Possible duplicate">{p.duplicateWarning}</InlineAlert>}
        {p.amount < price && (
          <InlineAlert tone="danger" title="Amount is less than the price">
            Paid {formatMoney(p.amount)}, price is {formatMoney(price)}.
          </InlineAlert>
        )}
        {p.status === "rejected" && p.rejectionReason && <InlineAlert tone="danger" title="Rejected">{p.rejectionReason}</InlineAlert>}

        <div className="relative overflow-hidden rounded-md border bg-muted">
          <div className={cn("flex justify-center overflow-auto p-4", zoom ? "max-h-160" : "max-h-90")}>
            {shot.url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={shot.url}
                alt={`Payment screenshot from ${s.fullName}`}
                className={cn("rounded-sm bg-white transition-[width] duration-200", zoom ? "w-135 max-w-none" : "w-48")}
              />
            ) : (
              <p role="status" className="grid h-48 place-items-center text-body-sm text-muted-foreground">{shot.error ?? "Loading screenshot…"}</p>
            )}
          </div>
          <Button variant="secondary" size="sm" className="absolute top-3 right-3" onClick={() => setZoom((z) => !z)}>
            {zoom ? <ZoomOut /> : <ZoomIn />} {zoom ? "Zoom out" : "Zoom in"}
          </Button>
        </div>

        <dl className="grid grid-cols-2 gap-4 rounded-md border p-4">
          <KV label="Method">{p.method}</KV>
          <KV label="Amount"><span className="tabular">{formatMoney(p.amount)}</span></KV>
          <KV label="Transaction ID">
            <span className="flex items-center gap-1 font-mono">
              {p.transactionId}
              <button
                aria-label="Copy transaction ID"
                className="rounded-xs p-1 text-muted-foreground hover:bg-muted"
                onClick={() => { navigator.clipboard?.writeText(p.transactionId); toast("Transaction ID copied"); }}
              >
                <Copy className="size-3.5" />
              </button>
            </span>
          </KV>
          <KV label="Referral code">{s.referralCode ?? "None"}</KV>
          <KV label="Email">{s.email}</KV>
          <KV label="Phone (WhatsApp)">{s.phone}</KV>
          <KV label="City">{s.city}</KV>
          <KV label="School / college">{s.institution}</KV>
          <KV label="Target program">{s.targetProgram}</KV>
          <KV label="Target round">Round {s.targetRound}</KV>
          {p.reviewedAt && <KV label="Reviewed">{formatDate(p.reviewedAt)} by {p.reviewedBy}</KV>}
        </dl>
      </div>

      {p.status === "pending" && (
        <div className="sticky bottom-0 flex flex-col-reverse gap-3 border-t bg-card px-6 py-4 sm:flex-row sm:justify-end">
          <Button variant="destructive" disabled={busy} onClick={onReject}><CircleX /> Reject</Button>
          <Button loading={busy} onClick={onApprove}><CircleCheck /> Approve payment</Button>
        </div>
      )}
    </div>
  );
}

function RejectDialog({ row, busy, emailOn, onClose, onConfirm }: { row: Row | null; busy: boolean; emailOn: boolean; onClose: () => void; onConfirm: (reason: string) => void }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [seen, setSeen] = useState(row?.payment.id);
  if (seen !== row?.payment.id) { // a fresh form for each payment
    setSeen(row?.payment.id);
    setReason("");
    setError(null);
  }
  return (
    <Dialog open={!!row} onOpenChange={(o) => { if (!o) { onClose(); setReason(""); setError(null); } }}>
      <DialogContent className="sm:max-w-120">
        <DialogHeader>
          <DialogTitle>Reject payment from {row?.student.fullName}?</DialogTitle>
          <DialogDescription>{emailOn ? "They'll get an email with your reason and a link to resubmit." : "They'll see your reason and can resubmit when they log in."}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap gap-2">
          {REJECT_PRESETS.map((p) => (
            <button key={p} type="button" onClick={() => { setReason(p); setError(null); }} className="rounded-full border px-3 py-1 text-left text-caption hover:bg-muted">
              {p}
            </button>
          ))}
        </div>
        <Field id="reject-reason" label="Reason shown to the student" required error={error ?? undefined}>
          <Textarea id="reject-reason" value={reason} onChange={(e) => setReason(e.target.value)} aria-invalid={!!error || undefined} rows={3} />
        </Field>
        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            variant="destructive"
            loading={busy}
            onClick={() => {
              if (!reason.trim()) return setError("Write a reason so the student knows what to fix.");
              onConfirm(reason.trim());
            }}
          >
            Reject payment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
