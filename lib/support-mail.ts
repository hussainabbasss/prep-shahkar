import "server-only";

import { site } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * The support inbox. Resend receives the mail; we copy it here because Resend only keeps it for 30 days.
 * The live site reads the support address. Any other copy (dev, local) reads its own, so tests never touch real mail.
 */
const isLive = () => !process.env.SITE_URL || new URL(process.env.SITE_URL).hostname === site.domain;
export const inboxAddress = () => (isLive() ? site.supportEmail : `dev-${site.supportEmail}`);

async function resend(path: string, init: RequestInit = {}) {
  const res = await fetch(`${process.env.RESEND_BASE_URL ?? "https://api.resend.com"}${path}`, {
    ...init, cache: "no-store", signal: AbortSignal.timeout(8000),
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error(`Resend answered ${res.status} for ${path.split("?")[0]}`);
  return res.json();
}

type Listed = { id: string; to: string[] | null; cc: string[] | null; bcc: string[] | null; created_at: string };
type Received = {
  id: string; from: string; subject: string | null; text: string | null; html: string | null; message_id: string | null; created_at: string;
  headers: Record<string, string> | null; authentication: { dmarc?: string } | null;
  attachments: { id: string; filename: string | null; size?: number }[] | null;
};

const clean = (s: string | null | undefined, max: number) => (s ?? "").replaceAll("\u0000", "").trim().slice(0, max);
/** "Ayesha Khan <a@b.com>" or "a@b.com" */
function address(from: string) {
  const open = from.lastIndexOf("<");
  if (open < 0) return { name: "", email: from.trim().toLowerCase() };
  return { name: from.slice(0, open).trim().replace(/^"|"$/g, ""), email: from.slice(open + 1).replace(">", "").trim().toLowerCase() };
}
const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " ", "#39": "'" };
/** Emails are only ever shown as plain text, so nothing inside one can run or load on the admin's screen. */
const htmlToText = (html: string) => html.slice(0, 500_000)
  .replace(/<(style|script|head)\b[\s\S]*?<\/\1>/gi, "").replace(/<br\s*\/?>|<\/(p|div|tr|li|h[1-6])>/gi, "\n").replace(/<[^<>]*>/g, "")
  .replace(/&(amp|lt|gt|quot|nbsp|#39);/g, (_, e: string) => entities[e]).replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n");

/** Copies new mail for our address into the database. Returns false if some of it couldn't be read; the next run tries again. */
export async function syncMail(): Promise<boolean> {
  if (!process.env.RESEND_API_KEY) return false;
  try {
    const db = createAdminClient(), inbox = inboxAddress();
    const last = await db.from("support_mail").select("created_at").eq("direction", "in").order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (last.error) throw new Error(last.error.message);
    const since = last.data ? new Date(last.data.created_at).getTime() - 86_400_000 : 0;

    // The Resend account also receives mail for other websites. Only ours is opened.
    const found: Listed[] = [];
    for (let page = 0, after = ""; page < 10; page++) {
      const list: { data: Listed[]; has_more: boolean } = await resend(`/emails/receiving?limit=100${after && `&after=${after}`}`);
      found.push(...list.data.filter((m) => [m.to, m.cc, m.bcc].flat().some((a) => a && address(a).email === inbox)));
      const oldest = list.data.at(-1);
      if (!oldest || !list.has_more || new Date(oldest.created_at).getTime() < since) break;
      after = oldest.id;
    }
    if (!found.length) return true;
    const known = await db.from("support_mail").select("resend_id").not("resend_id", "is", null).gte("created_at", found.at(-1)!.created_at);
    if (known.error) throw new Error(known.error.message);
    const have = new Set(known.data.map((r) => r.resend_id));

    let ok = true;
    for (const { id } of found.filter((m) => !have.has(m.id)).reverse()) {
      try {
        const m: Received = await resend(`/emails/receiving/${id}`);
        const from = address(m.headers?.from ?? m.from), sender = address(m.from).email;
        const { error } = await db.from("support_mail").upsert({
          resend_id: id, direction: "in", contact_email: clean(sender, 320), contact_name: clean(from.name, 200), subject: clean(m.subject, 500),
          body: clean(m.text?.trim() ? m.text : htmlToText(m.html ?? ""), 50_000), message_id: clean(m.message_id, 998) || null, verified: m.authentication?.dmarc === "pass",
          attachments: (m.attachments ?? []).map((a) => ({ id: a.id, name: clean(a.filename, 200) || "Attachment", size: a.size ?? null })), created_at: m.created_at,
        }, { onConflict: "resend_id", ignoreDuplicates: true });
        if (error) throw new Error(error.message);
      } catch (e) {
        ok = false;
        console.error("support email not copied:", id, e);
      }
    }
    return ok;
  } catch (e) {
    console.error("support inbox not checked:", e);
    return false;
  }
}

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Sends a reply from the support address, in the same thread. Returns Resend's id. */
export async function sendReply(to: string, subject: string, body: string, messageIds: string[]): Promise<string> {
  const { id } = await resend("/emails", {
    method: "POST",
    body: JSON.stringify({
      from: `${site.name} <${inboxAddress()}>`, to, subject, text: body,
      html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:24px;color:#0E1A2B">${escape(body).replaceAll("\n", "<br>")}</div>`,
      ...(messageIds.length && { headers: { "In-Reply-To": messageIds.at(-1), References: messageIds.join(" ") } }),
    }),
  });
  return id;
}

/** A fresh link to an attachment. It works for an hour. */
export async function attachmentUrl(emailId: string, attachmentId: string): Promise<string> {
  return (await resend(`/emails/receiving/${encodeURIComponent(emailId)}/attachments/${encodeURIComponent(attachmentId)}`)).download_url;
}
