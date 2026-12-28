"use client";

import { ArrowLeft, Inbox, Mail, Paperclip, Send } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { TimeAgo } from "@/components/product/time-ago";
import { EmptyState, InlineAlert } from "@/components/product/feedback";
import { Field } from "@/components/product/field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { mailAttachment, markMailRead, replyToMail } from "@/lib/actions/admin";
import { formatDateTime } from "@/lib/format";
import { useAction, useSynced } from "@/lib/hooks/use-action";
import type { MailThread, SupportMail } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FilterSelect, SearchInput, Toolbar } from "./toolbar";

const size = (bytes: number) => (bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`);
const unread = (t: MailThread) => t.messages.some((m) => !m.read);
const waiting = (t: MailThread) => t.messages.at(-1)!.direction === "in";

export function MailInbox({ threads }: { threads: MailThread[] }) {
  const router = useRouter();
  const [rows, setRows] = useSynced(threads);
  const [query, setQuery] = useState("");
  const [show, setShow] = useState("all");
  const [openEmail, setOpenEmail] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const reading = useAction(), sending = useAction();

  // Picks up new mail while the page stays open.
  useEffect(() => {
    const timer = setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, 60_000);
    return () => clearInterval(timer);
  }, [router]);

  const q = query.trim().toLowerCase();
  const visible = rows.filter((t) => (show === "all" || (show === "unread" ? unread(t) : waiting(t)))
    && (!q || [t.name, t.email, ...t.messages.flatMap((m) => [m.subject, m.body])].some((v) => v.toLowerCase().includes(q))));
  const open = rows.find((t) => t.email === openEmail);
  const draft = open ? drafts[open.email] ?? "" : "";
  const change = (email: string, messages: (m: SupportMail[]) => SupportMail[]) => setRows((rs) => rs.map((t) => (t.email === email ? { ...t, messages: messages(t.messages) } : t)));
  const allRead = (ms: SupportMail[]) => ms.map((m) => ({ ...m, read: true }));

  const choose = (t: MailThread) => {
    setOpenEmail(t.email);
    if (unread(t)) reading.run(() => markMailRead(t.email), () => change(t.email, allRead));
  };
  const reply = (t: MailThread) => sending.run(() => replyToMail(t.email, draft), ({ saved }) => {
    const last = t.messages.at(-1)!;
    change(t.email, (ms) => [...allRead(ms), { id: `new-${ms.length}`, direction: "out", subject: last.subject, body: draft.trim(), verified: true, attachments: [], sentBy: "You", read: true, createdAt: new Date().toISOString() }]);
    setDrafts((d) => ({ ...d, [t.email]: "" }));
    toast.success(`Reply sent to ${t.name}`, saved ? undefined : { description: "It was emailed, but we couldn't save a copy here." });
  });

  if (!rows.length) return <EmptyState icon={Inbox} title="No emails yet" description="Emails appear here within a minute of arriving." />;

  return (
    <div className="flex flex-col gap-4">
      <div className={cn(open && "max-lg:hidden")}>
        <Toolbar onClear={() => { setQuery(""); setShow("all"); }} active={!!q || show !== "all"}>
          <SearchInput value={query} onChange={setQuery} placeholder="Name, email or words" label="Search mail" />
          <FilterSelect label="Show" value={show} onChange={setShow} options={[{ value: "unread", label: "Unread" }, { value: "waiting", label: "Needs a reply" }]} />
        </Toolbar>
      </div>

      <div className="grid gap-4 lg:grid-cols-[380px_minmax(0,1fr)]">
        {visible.length === 0 ? <div className={cn(open && "max-lg:hidden")}><EmptyState icon={Inbox} title="No matching emails" /></div> : (
          <ul className={cn("flex flex-col divide-y self-start overflow-hidden rounded-lg border bg-card", open && "max-lg:hidden")} aria-label="Conversations">
            {visible.map((t) => {
              const last = t.messages.at(-1)!;
              return (
                <li key={t.email}>
                  <button
                    onClick={() => choose(t)}
                    aria-current={t.email === openEmail ? "true" : undefined}
                    className={cn("flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors", t.email === openEmail ? "bg-secondary" : "hover:bg-muted/60")}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className={cn("truncate text-body-sm", unread(t) ? "font-bold" : "font-semibold")}>{t.name}</span>
                      <span className="shrink-0 text-caption text-muted-foreground"><TimeAgo iso={last.createdAt} /></span>
                    </span>
                    <span className={cn("truncate text-body-sm", unread(t) && "font-semibold")}>{last.subject || "No subject"}</span>
                    <span className="line-clamp-1 text-body-sm break-all text-muted-foreground">{last.direction === "out" && "You: "}{last.body.slice(0, 200)}</span>
                    {(unread(t) || waiting(t) || t.student) && (
                      <span className="flex items-center gap-2">
                        {unread(t) ? <Badge tone="info" size="sm">New</Badge> : waiting(t) && <Badge tone="warning" size="sm">Needs a reply</Badge>}
                        {t.student && <Badge tone="outline" size="sm">Student</Badge>}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {open ? (
          <Card className="min-w-0 gap-5 self-start">
            <Button variant="ghost" size="sm" className="self-start lg:hidden" onClick={() => setOpenEmail(null)}><ArrowLeft /> All mail</Button>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col gap-1">
                <h2 className="text-h4 break-words">{open.name}</h2>
                <p className="text-body-sm break-all text-muted-foreground">{open.email}</p>
              </div>
              {open.student && <Button asChild variant="secondary" size="sm"><Link href={`/admin/students/${open.student.id}`}>View student</Link></Button>}
            </div>
            {open.messages.some((m) => m.direction === "in" && !m.verified) && (
              <InlineAlert tone="warning" title="Check who this is">We couldn&apos;t confirm that every email here really came from {open.email}. Don&apos;t share account details or act on a payment request without checking.</InlineAlert>
            )}
            <ol className="flex flex-col gap-4" aria-label={`Emails with ${open.name}`}>
              {open.messages.map((m) => <Message key={m.id} mail={m} name={open.name} />)}
            </ol>
            <div className="flex flex-col gap-3 border-t pt-5">
              <Field id="mail-reply" label="Reply" helper={`Goes to ${open.email}`}>
                <Textarea id="mail-reply" rows={6} maxLength={10_000} value={draft} onChange={(e) => setDrafts((d) => ({ ...d, [open.email]: e.target.value }))} />
              </Field>
              <Button className="self-end" disabled={!draft.trim()} loading={sending.pending} onClick={() => reply(open)}><Send /> Send reply</Button>
            </div>
          </Card>
        ) : (
          <div className="max-lg:hidden"><EmptyState icon={Mail} title="Choose an email" description="Pick one on the left to read and reply." /></div>
        )}
      </div>
    </div>
  );
}

function Message({ mail, name }: { mail: SupportMail; name: string }) {
  const { pending, run } = useAction();
  const mine = mail.direction === "out";
  // The tab opens on the click itself, or the browser would block it as a pop-up.
  const openFile = (id: string) => {
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;
    run(async () => {
      const result = await mailAttachment(mail.id, id).catch(() => null);
      if (!result?.ok) tab?.close();
      return result ?? { ok: false, message: "We couldn't open that file. Try again." };
    }, ({ url }) => { if (tab) tab.location.href = url; else window.location.assign(url); });
  };
  return (
    <li className={cn("flex flex-col gap-2 rounded-lg border p-4", mine ? "bg-secondary" : "bg-card")}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <p className="text-body-sm font-semibold">{mine ? mail.sentBy ?? "Shahkar Prep" : name}</p>
        <p className="text-caption text-muted-foreground">{formatDateTime(mail.createdAt)}</p>
      </div>
      <p className="text-body-sm font-semibold break-words">{mail.subject || "No subject"}</p>
      <p className="max-w-prose text-body break-words whitespace-pre-line">{mail.body || "This email has no text."}</p>
      {mail.attachments.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {mail.attachments.map((a) => (
            <Button key={a.id} variant="secondary" size="sm" className="max-w-full" loading={pending} onClick={() => openFile(a.id)}>
              <Paperclip /> <span className="truncate">{a.name}</span>{a.size !== null && ` (${size(a.size)})`}
            </Button>
          ))}
        </div>
      )}
    </li>
  );
}
