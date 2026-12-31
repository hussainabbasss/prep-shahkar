"use client";

import { Mail } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { emailBooks, emailBooksTest } from "@/lib/actions/admin";

const people = (n: number) => `${n} student${n === 1 ? "" : "s"}`;
const LOST = "We couldn't reach the server. Check the audit log before trying again.";

/** Emails students about the books. Shows the real email first, because it can't be taken back. */
export function EmailBooks({ due, ordered, recent, optedOut, preview }: { due: number; ordered: number; recent: number; optedOut: number; preview: string }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [testing, startTest] = useTransition();
  const skipped = [ordered && `${ordered} already ordered`, recent && `${recent} emailed in the last 7 days`, optedOut && `${optedOut} opted out`].filter(Boolean).join(", ");

  const send = () => start(async () => {
    const r = await emailBooks().catch(() => null);
    if (!r?.ok) { toast.error(r?.message ?? LOST); return; }
    setOpen(false);
    if (r.failed) toast.warning(`Books email sent to ${people(r.sent)}`, { description: `${people(r.failed)} couldn't be emailed. Try again in a minute.` });
    else toast.success(`Books email sent to ${people(r.sent)}`);
  });
  const test = () => startTest(async () => {
    const r = await emailBooksTest().catch(() => null);
    if (r?.ok) toast.success(`Test sent to ${r.to}`);
    else toast.error(r?.message ?? LOST);
  });

  return (
    <>
      <Button onClick={() => setOpen(true)}><Mail /> Email students about books</Button>
      <Dialog open={open} onOpenChange={(o) => !pending && setOpen(o)}>
        <DialogContent className="sm:max-w-160">
          <DialogHeader>
            <DialogTitle>{due ? `Email ${people(due)} about the books?` : "Nobody to email right now"}</DialogTitle>
            <DialogDescription>{skipped ? `Skipped: ${skipped}. ` : ""}Suspended students are never emailed. This is what they&apos;ll get:</DialogDescription>
          </DialogHeader>
          <iframe title="Preview of the email" srcDoc={preview} sandbox="" className="h-96 w-full rounded-md border border-border" />
          <DialogFooter>
            <Button variant="secondary" loading={testing} disabled={pending} onClick={test}>Send me a test</Button>
            <Button loading={pending} disabled={!due || testing} onClick={send}>{due ? `Send to ${people(due)}` : "Send"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
