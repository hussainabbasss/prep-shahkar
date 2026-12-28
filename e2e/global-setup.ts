import { randomUUID } from "node:crypto";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";

import { chromium, type FullConfig } from "@playwright/test";

import { MAIL_PORT } from "./env";
import { INBOX_FILE, MAIL_FILE, readInbox } from "./mail";
import { seed } from "./seed";

/** Fills the local database, catches outgoing email, and signs in once per kind of account for the specs to reuse. */
export default async function setup(config: FullConfig) {
  mkdirSync("e2e/.auth", { recursive: true });
  writeFileSync(MAIL_FILE, "");
  writeFileSync(INBOX_FILE, "[]");
  const mail = createServer((req, res) => {
    let body = "";
    // Mail people sent us: specs write it to INBOX_FILE.
    if (req.method === "GET") {
      const inbox = readInbox(), [, , , id, , file] = req.url!.split("?")[0].split("/");
      const found = inbox.find((m) => m.id === id);
      const answer = !id ? { data: inbox, has_more: false } : file ? { download_url: `http://127.0.0.1:${MAIL_PORT}/file` } : found;
      res.writeHead(answer ? 200 : 404, { "content-type": "application/json" }).end(JSON.stringify(answer ?? {}));
      return;
    }
    req.on("data", (c) => (body += c)).on("end", () => {
      appendFileSync(MAIL_FILE, `${body}\n`);
      res.setHeader("content-type", "application/json").end(JSON.stringify({ id: randomUUID() }));
    });
  });
  await new Promise<void>((resolve, reject) => mail.once("error", reject).listen(MAIL_PORT, "127.0.0.1", resolve));

  const accounts = await seed();
  const { baseURL, channel } = config.projects[0].use;
  const browser = await chromium.launch({ channel });
  await Promise.all(Object.entries(accounts).map(async ([name, a]) => {
    const page = await browser.newPage({ baseURL });
    await page.goto("/login");
    await page.getByLabel("Email").fill(a.email);
    await page.getByLabel("Password", { exact: true }).fill(a.password);
    await page.getByRole("button", { name: "Log in" }).click();
    await page.waitForURL({ student: /\/app$/, admin: /\/admin$/, pending: /\/pending$/, unpaid: /\/pay$/ }[name]!);
    await page.context().storageState({ path: `e2e/.auth/${name}.json` });
  }));
  await browser.close();
  return () => new Promise<void>((resolve) => { mail.close(() => resolve()); mail.closeAllConnections(); });
}
