import { readFileSync, writeFileSync } from "node:fs";

export const MAIL_FILE = "e2e/.auth/mail.jsonl";
type Mail = { from: string; to: string; subject: string; html: string; text: string; reply_to?: string; headers?: Record<string, string> };
export const INBOX_FILE = "e2e/.auth/inbox.json";
export const readInbox = () => JSON.parse(readFileSync(INBOX_FILE, "utf8")) as { id: string }[];
/** Puts an email in the stand-in for Resend's inbox, newest first like the real one. */
export const receive = (mail: { id: string } & Record<string, unknown>) => writeFileSync(INBOX_FILE, JSON.stringify([mail, ...readInbox()]));
/** Emails the app has sent to this address, oldest first. */
export const mailTo = (to: string) => readFileSync(MAIL_FILE, "utf8").split("\n").filter(Boolean).flatMap((l) => JSON.parse(l) as Mail | Mail[]).filter((m) => m.to === to);
