"use client";

import { Mail } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { remindUnpaid } from "@/lib/actions/admin";

const people = (n: number) => `${n} student${n === 1 ? "" : "s"}`;

/** Emails a payment reminder to every student who registered but hasn't paid. Asks first, because it can't be taken back. */
export function RemindUnpaid({ count }: { count: number }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  if (!count) return null;

  const send = () => start(async () => {
    const r = await remindUnpaid().catch(() => null);
    if (!r?.ok) { toast.error(r?.message ?? "We couldn't reach the server. Check the audit log before trying again."); return; }
    setOpen(false);
    const skipped = r.skipped ? `${people(r.skipped)} skipped, already reminded in the last 24 hours.` : undefined;
    if (r.failed) toast.warning(`Reminder sent to ${people(r.sent)}`, { description: `${people(r.failed)} couldn't be emailed. Try again in a minute.` });
    else if (r.sent) toast.success(`Reminder sent to ${people(r.sent)}`, { description: skipped });
    else toast("No reminders sent", { description: skipped });
  });

  return (
    <>
      <Button onClick={() => setOpen(true)}><Mail /> Send reminder to all</Button>
      <Dialog open={open} onOpenChange={(o) => !pending && setOpen(o)}>
        <DialogContent className="sm:max-w-120">
          <DialogHeader>
            <DialogTitle>Remind {people(count)} to pay?</DialogTitle>
            <DialogDescription>
              Everyone who registered but hasn&apos;t paid gets a friendly email with your payment accounts and a link to upload their screenshot. Anyone reminded in the last 24 hours is skipped.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" disabled={pending} onClick={() => setOpen(false)}>Cancel</Button>
            <Button loading={pending} onClick={send}>Send reminder</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
