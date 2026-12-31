import "server-only";

import { bookIds, books, orderName, orderUpdate, stepLabels } from "@/lib/books";
import { optOutQuery } from "@/lib/books-offer";
import { getSettings } from "@/lib/data";
import { inboxAddress, renderEmail, renderText, siteUrl, type EmailContent } from "@/lib/email-template";
import { formatDate, formatMoney } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import type { BookId, OrderStatus, Settings } from "@/lib/types";

/**
 * Emails through Resend. Off until RESEND_API_KEY and EMAIL_FROM are set; callers get "off" back so the
 * screens never claim an email went out when it didn't.
 */
export type EmailResult = "sent" | "off" | "failed";
export const emailIsOn = () => !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

type Mail = EmailContent & { to: string; subject: string };
/** Replies go to the support inbox, so they show up on the Mail page. */
const toMessage = ({ to, subject, ...content }: Mail) => ({
  from: process.env.EMAIL_FROM, reply_to: inboxAddress(), to, subject,
  html: renderEmail({ title: subject, ...content }), text: renderText(content),
  // Gives email apps their own Unsubscribe button.
  ...(content.optOutPath && { headers: { "List-Unsubscribe": `<${siteUrl()}${content.optOutPath.replace("?", "/confirm?")}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } }),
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
  // Wording saved in Settings may already include these, so they aren't said twice.
  const told = (key: string) => (t.subject + t.body).includes(`{${key}}`);
  const content = v.approved
    ? { button: { label: "Log in", path: "/login" }, info: { title: "Your access", rows: [{ label: "Email", value: to }, ...(told("expiry") ? [] : [{ label: "Access until", value: values.expiry }])] } }
    : { button: { label: "Send payment again", path: "/resubmit" }, ...(!told("reason") && { info: { title: "What went wrong", rows: [{ label: "Reason", value: values.reason }] } }) };
  return send({ to, subject: fill(t.subject, values), body: fill(t.body, values), ...content });
}

type Accounts = { method: string; title: string; number: string }[];
type Fee = { price: number; months: number; accounts: Accounts };
const howToPay = ({ price, months, accounts }: Fee) => ({
  button: { label: "Upload payment screenshot", path: "/pay" },
  info: {
    title: "Payment details",
    rows: [{ label: "Amount", value: formatMoney(price), big: true }, ...accounts.map((a) => ({ label: a.method, value: a.number, note: a.title })), { label: "Access", value: `${months} months` }],
  },
});
const anyAccount = (accounts: Accounts) => (accounts.length > 1 ? "any account below" : "the account below");

/** A friendly nudge for students who registered but haven't paid. At most 100 at a time. */
export const sendPayReminders = (people: { email: string; name: string }[], fee: Fee) => send(people.map((p) => ({
  to: p.email, subject: "Your Shahkar Prep account is waiting for you",
  body: `Hi ${firstName(p.name)},\n\nThank you for registering with Shahkar Prep. We're really glad you're here. Your account is ready, and there's just one step left before you can start practising.\n\nSend the fee to ${anyAccount(fee.accounts)}, then upload a screenshot of your payment with the transaction ID. We'll check it and open your account, usually within a few hours.\n\nWe're rooting for you!\n\nThe Shahkar Prep team`,
  ...howToPay(fee), after: "Already paid? Just upload your screenshot and we'll take it from there.",
})));

/** Sent when someone registers, so they can pay later. */
export const sendPayLink = (to: string, name: string, fee: Fee) => send({
  to, subject: "Finish your registration: pay to unlock your account", title: "One step left to unlock your account",
  body: `Hi ${firstName(name)},\n\nYour Shahkar Prep account is ready. Send the fee to ${anyAccount(fee.accounts)}, then upload a screenshot of your payment with the transaction ID. You may need to log in first.\n\nWe check every payment by hand, usually within a few hours.`,
  ...howToPay(fee), after: "Already paid? Just upload your screenshot and we'll take it from there.",
});

export const sendReceived = (to: string, name: string, price: number) => send({
  to, subject: "We've got your payment",
  body: `Hi ${firstName(name)},\n\nThanks for sending your payment. We're checking it now, usually within a few hours. We'll email you as soon as it's approved.`,
  button: { label: "Check your status", path: "/pending" },
  info: { title: "Your payment", rows: [{ label: "Amount", value: formatMoney(price), big: true }, { label: "Status", value: "Being checked" }] },
});

type Order = { number: number; status: OrderStatus; items: BookId[]; price: number; courier?: string | null; tracking?: string | null; message?: string | null };
/** `path` is where they follow it: My books, or the order's own page for buyers without an account. */
export const sendOrderUpdate = (to: string, name: string, order: Order, path: string) => {
  // The books, price and courier go in the box, so the message leaves them out.
  const { title, body } = orderUpdate({ number: order.number, status: order.status, message: order.message });
  return send({
    to, subject: title, body: `Hi ${firstName(name)},\n\n${body}`, button: { label: "Track your order", path },
    info: {
      title: `Order #${order.number}`,
      rows: [
        { label: "Books", value: orderName(order.items) },
        { label: "Total", value: formatMoney(order.price), note: "Delivery included", big: true },
        { label: "Status", value: order.status === "placed" ? "Checking payment" : stepLabels[order.status] },
        ...(order.courier ? [{ label: "Courier", value: order.courier }] : []),
        ...(order.tracking ? [{ label: "Tracking number", value: order.tracking }] : []),
      ],
    },
  });
};

type Prices = Pick<Settings, "bookPack" | "bookPrices">;
/** The email that introduces the books to students. Prices always come from Settings. */
export function booksOffer(person: { id: string; name: string }, { bookPack, bookPrices }: Prices) {
  const separate = bookIds.reduce((sum, b) => sum + bookPrices[b], 0), saving = separate - bookPack.price;
  return {
    subject: "Our IBA books are here", title: "The test is on paper. Now your prep is too.",
    preheader: `Two textbooks and a full mock test, delivered for ${formatMoney(bookPack.price)}.`,
    photo: { src: "/books/email/books.jpg", alt: "The IBA Maths Textbook, IBA English Textbook and IBA Mock Test, with pages from inside" },
    body: `Hi ${firstName(person.name)},\n\nThe IBA test gives you a pencil, a paper and no calculator. So we put our prep into print: two textbooks that work everything out by hand, and a full mock test to sit at home.\n\nGet all three for ${formatMoney(bookPack.price)}, delivered to your door.${saving > 0 ? ` That's ${formatMoney(saving)} less than buying them separately.` : ""}`,
    button: { label: "Order your books", path: "/study-material" },
    products: bookIds.map((b) => ({ title: books[b].title, text: books[b].points.slice(0, 3).join(" · "), price: formatMoney(bookPrices[b]), image: `/books/email/${b}.jpg` })),
    info: { title: "The complete book pack", rows: [...(saving > 0 ? [{ label: "Separately", value: formatMoney(separate) }, { label: "You save", value: formatMoney(saving) }] : []), { label: "All three books", value: formatMoney(bookPack.price), note: "Delivery included", big: true }] },
    optOutPath: `/unsubscribe?${optOutQuery(person.id)}`,
  };
}
/** At most 100 at a time. */
export const sendBooksOffer = (people: { id: string; email: string; name: string }[], prices: Prices) => send(people.map((p) => ({ to: p.email, ...booksOffer(p, prices) })));

export async function sendPasswordReset(to: string): Promise<EmailResult> {
  if (!emailIsOn()) return "off";
  const { data, error } = await createAdminClient().auth.admin.generateLink({ type: "recovery", email: to });
  if (error) return "failed";
  return send({
    to, subject: "Reset your password",
    body: "Someone asked to reset the password for your Shahkar Prep account. Use the button below to choose a new one.\n\nIf this wasn't you, ignore this email. Your password stays the same.",
    button: { label: "Choose a new password", path: `/reset-password?token=${data.properties.hashed_token}` },
    info: { title: "About this link", rows: [{ label: "Account", value: to }, { label: "Works for", value: "1 hour" }] },
  });
}
