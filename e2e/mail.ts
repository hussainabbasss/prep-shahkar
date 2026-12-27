import { readFileSync } from "node:fs";

export const MAIL_FILE = "e2e/.auth/mail.jsonl";
type Mail = { to: string; subject: string; html: string; text: string };
/** Emails the app has sent to this address, oldest first. */
export const mailTo = (to: string) => readFileSync(MAIL_FILE, "utf8").split("\n").filter(Boolean).flatMap((l) => JSON.parse(l) as Mail | Mail[]).filter((m) => m.to === to);
