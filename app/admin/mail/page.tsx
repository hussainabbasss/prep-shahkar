import type { Metadata } from "next";

import { MailInbox } from "@/components/admin/mail-inbox";
import { InlineAlert } from "@/components/product/feedback";
import { PageHeader } from "@/components/product/page-header";
import { isMock } from "@/lib/auth/mock-flag";
import { listMail, MAIL_LIMIT } from "@/lib/data";
import { inboxAddress } from "@/lib/email-template";
import { syncMail } from "@/lib/support-mail";

export const metadata: Metadata = { title: "Mail" };

export default async function MailPage() {
  const synced = isMock || (await syncMail());
  const threads = await listMail();
  const total = threads.reduce((n, t) => n + t.messages.length, 0);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Mail" description={<>Emails sent to <strong className="font-semibold text-foreground">{inboxAddress()}</strong>. Your replies go out from the same address.</>} />
      {!synced && <InlineAlert tone="warning" title="We couldn't check for new mail">Some new emails may be missing. We&apos;ll keep trying while this page is open.</InlineAlert>}
      <MailInbox threads={threads} />
      {total >= MAIL_LIMIT && <p className="text-caption text-muted-foreground">Showing the latest {MAIL_LIMIT} emails.</p>}
    </div>
  );
}
