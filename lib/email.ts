import "server-only";

import { orderUpdate } from "@/lib/books";
import { getSettings } from "@/lib/data";
import { formatDate, formatMoney } from "@/lib/format";
import { site } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Emails through Resend. Off until RESEND_API_KEY and EMAIL_FROM are set; callers get "off" back so the
 * screens never claim an email went out when it didn't.
 */
export type EmailResult = "sent" | "off" | "failed";
export const emailIsOn = () => !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
const siteUrl = () => (process.env.SITE_URL ?? `https://${site.domain}`).replace(/\/$/, "");
const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

type Mail = { to: string; subject: string; body: string; button?: { label: string; path: string } };

/** Always light (styling.md §12). Tables and inline styles because email apps ignore most CSS. */
export function renderEmail({ subject, body, button }: Omit<Mail, "to">) {
  const paragraphs = body.trim().split(/\n{2,}/).map((p) => `<p style="margin:0 0 16px;font-size:16px;line-height:26px;color:#2B3A4E">${escape(p).replaceAll("\n", "<br>")}</p>`).join("");
  const link = button && `<a href="${escape(siteUrl() + button.path)}" style="display:inline-block;background:#13315C;color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;padding:13px 22px;border-radius:10px">${escape(button.label)}</a>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${escape(subject)}</title></head>
<body style="margin:0;background:#F7F8FA;font-family:'Plus Jakarta Sans',-apple-system,'Segoe UI',Roboto,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #E3E7ED;border-radius:14px">
<tr><td style="padding:22px 28px;border-bottom:1px solid #E3E7ED;font-size:19px;font-weight:800;color:#13315C">Shahkar <span style="font-weight:500">Prep</span></td></tr>
<tr><td style="padding:28px"><h1 style="margin:0 0 18px;font-size:22px;line-height:30px;color:#0E1A2B">${escape(subject)}</h1>${paragraphs}${link ?? ""}</td></tr></table>
<p style="font-size:13px;line-height:20px;color:#5A6778;margin:18px 0 0">Shahkar Prep · Not affiliated with IBA Karachi</p></td></tr></table></body></html>`;
}

const toMessage = (mail: Mail) => ({
  from: process.env.EMAIL_FROM, to: mail.to, subject: mail.subject, html: renderEmail(mail),
  text: mail.body + (mail.button ? `\n\n${mail.button.label}: ${siteUrl()}${mail.button.path}` : ""),
});

/** One email, or up to 100 different ones in a single request (all of them go out, or none). */
async function send(mail: Mail | Mail[]): Promise<EmailResult> {
  if (!emailIsOn()) return "off";
  const many = Array.isArray(mail);
  try {
    const res = await fetch(`${process.env.RESEND_BASE_URL ?? "https://api.resend.com"}/emails${many ? "/batch" : ""}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(many ? mail.map(toMessage) : toMessage(mail)),
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) return "sent";
    console.error("email not sent:", res.status, await res.text());
  } catch (e) {
    console.error("email not sent:", e);
  }
  return "failed";
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] || "there";
/** Fills {name}, {expiry} and {reason}. Uses a function so "$" in a value is never treated specially. */
const fill = (text: string, values: Record<string, string>) => text.replace(/\{(name|expiry|reason)\}/g, (_, k: string) => values[k] ?? "");

export async function sendDecision(to: string, v: { name: string; approved: boolean; expiry?: string | null; reason?: string }) {
  if (!emailIsOn()) return "off";
  const t = (await getSettings()).emailTemplates[v.approved ? "approval" : "rejection"];
  const values = { name: firstName(v.name), expiry: formatDate(v.expiry), reason: v.reason ?? "" };
  return send({
    to, subject: fill(t.subject, values), body: fill(t.body, values),
    button: v.approved ? { label: "Log in", path: "/login" } : { label: "Resubmit payment", path: "/resubmit" },
  });
}

type Accounts = { method: string; title: string; number: string }[];
const accountLines = (accounts: Accounts) => accounts.map((a) => `${a.method}: ${a.number} (${a.title})`).join("\n");

/** A friendly nudge for students who registered but haven't paid. At most 100 at a time. */
export const sendPayReminders = (people: { email: string; name: string }[], price: number, months: number, accounts: Accounts) => send(people.map((p) => ({
  to: p.email, subject: "Your Shahkar Prep account is waiting for you",
  body: `Hi ${firstName(p.name)},\n\nThank you for registering with Shahkar Prep. We're really glad you're here. Your account is ready, and there's just one step left before you can start practising.\n\nSend ${formatMoney(price)} to any of these accounts. It covers everything for ${months} months:\n\n${accountLines(accounts)}\n\nThen use the button below to upload a screenshot of your payment with the transaction ID. You may need to log in first. We'll check it and open your account, usually within a few hours.\n\nAlready paid? Just upload your screenshot and we'll take it from there.\n\nWe're rooting for you. All the best with your preparation!\n\nThe Shahkar Prep team`,
  button: { label: "Upload your payment screenshot", path: "/pay" },
})));

/** Sent when someone registers, so they can pay later. */
export const sendPayLink = (to: string, name: string, price: number, accounts: Accounts) => send({
  to, subject: "Finish your registration: pay to unlock your account",
  body: `Hi ${firstName(name)},\n\nYour Shahkar Prep account is ready. To unlock it, send ${formatMoney(price)} to any of these accounts:\n\n${accountLines(accounts)}\n\nThen use the button below to add your transaction ID and a screenshot of your payment. You may need to log in first. We check every payment by hand, usually within a few hours.`,
  button: { label: "Upload your payment screenshot", path: "/pay" },
});

export const sendReceived = (to: string, name: string) => send({
  to, subject: "We've got your payment",
  body: `Hi ${firstName(name)},\n\nThanks for sending your payment. We're checking it now, usually within a few hours. We'll email you as soon as it's approved.`,
  button: { label: "Check your status", path: "/pending" },
});

/** `path` is where they follow it: My books, or the order's own page for buyers without an account. */
export const sendOrderUpdate = (to: string, name: string, order: Parameters<typeof orderUpdate>[0], path: string) => {
  const { title, body } = orderUpdate(order);
  return send({ to, subject: title, body: `Hi ${firstName(name)},\n\n${body}`, button: { label: "Track your order", path } });
};

export async function sendPasswordReset(to: string): Promise<EmailResult> {
  if (!emailIsOn()) return "off";
  const { data, error } = await createAdminClient().auth.admin.generateLink({ type: "recovery", email: to });
  if (error) return "failed";
  return send({
    to, subject: "Reset your password",
    body: "Someone asked to reset the password for your Shahkar Prep account. Use the button below to choose a new one. The link works for 1 hour.\n\nIf this wasn't you, ignore this email. Your password stays the same.",
    button: { label: "Choose a new password", path: `/reset-password?token=${data.properties.hashed_token}` },
  });
}
