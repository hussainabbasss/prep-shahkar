import "server-only";

import { site } from "@/lib/site";

/** The one design every email uses: logo, message, then a box with the details that matter. */
export type EmailContent = {
  /** Replies from the Mail page have no title, so they read like a normal message. */
  title?: string;
  body: string;
  button?: { label: string; path: string };
  info?: { title: string; rows: { label: string; value: string; note?: string; big?: boolean }[] };
  /** A small line under the box. */
  after?: string;
  /** For offers: the line shown in the inbox under the subject, a wide photo, and what's for sale. */
  preheader?: string;
  photo?: { src: string; alt: string };
  products?: { title: string; text: string; price: string; image: string }[];
  /** Where to stop getting offers. Emails about an account or order don't have it. */
  optOutPath?: string;
};

export const siteUrl = () => (process.env.SITE_URL ?? `https://${site.domain}`).replace(/\/$/, "");
/** The live site uses the support address. Any other copy (dev, local) uses its own, so tests never touch real mail. */
const isLive = () => !process.env.SITE_URL || new URL(process.env.SITE_URL).hostname === site.domain;
export const inboxAddress = () => (isLive() ? site.supportEmail : `dev-${site.supportEmail}`);

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const paragraphs = (text: string, style: string) =>
  text.trim().split(/\n{2,}/).map((p) => `<p style="margin:0 0 16px;${style}">${escape(p).replaceAll("\n", "<br>")}</p>`).join("");
const table = `<table role="presentation" cellpadding="0" cellspacing="0"`;

/** Always light (styling.md §12). Tables and inline styles because email apps ignore most CSS. */
export function renderEmail({ title, body, button, info, after, preheader, photo, products, optOutPath }: EmailContent) {
  const link = button && `${table} style="margin:8px 0 20px"><tr><td style="background:#F2A93B;border-radius:10px"><a href="${escape(siteUrl() + button.path)}" style="display:block;padding:15px 26px;font-size:16px;font-weight:700;color:#0E1A2B;text-decoration:none">${escape(button.label)}</a></td></tr></table>`;
  const linked = (html: string) => (button ? `<a href="${escape(siteUrl() + button.path)}" style="color:#0E1A2B;text-decoration:none">${html}</a>` : html);
  const shelf = products?.map((p, i) => `<tr><td width="104" style="padding:16px 0;vertical-align:top;${i ? "border-top:1px solid #E3E7ED;" : ""}">${linked(`<img src="${escape(siteUrl() + p.image)}" width="104" height="147" alt="${escape(p.title)}" style="display:block;border:0;border-radius:4px">`)}</td><td style="padding:16px 0 16px 18px;vertical-align:middle;${i ? "border-top:1px solid #E3E7ED;" : ""}"><p style="margin:0;font-size:18px;line-height:24px;font-weight:700">${linked(escape(p.title))}</p><p style="margin:4px 0 8px;font-size:15px;line-height:22px;color:#2B3A4E">${escape(p.text)}</p><p style="margin:0;font-size:16px;line-height:22px;font-weight:700;color:#13315C">${escape(p.price)}</p></td></tr>`).join("");
  const rows = info?.rows.map(({ label, value, note, big }, i) => {
    const cell = `padding:12px 0;vertical-align:top;${i ? "border-top:1px solid #DCE3EC;" : ""}`;
    return `<tr><td width="34%" style="${cell}font-size:14px;line-height:22px;color:#5A6778">${escape(label)}</td><td align="right" style="${cell}padding-left:12px;font-size:${big ? 20 : 15}px;line-height:22px;font-weight:700;color:#13315C;word-break:break-word">${escape(value).replaceAll("\n", "<br>")}${note ? `<br><span style="font-size:13px;font-weight:400;color:#5A6778">${escape(note)}</span>` : ""}</td></tr>`;
  }).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${escape(title ?? site.name)}</title></head>
<body style="margin:0;background:#EEF2F7;font-family:'Plus Jakarta Sans',-apple-system,'Segoe UI',Roboto,Arial,sans-serif">${preheader ? `<div style="display:none;max-height:0;overflow:hidden">${escape(preheader)}${"&#847;&zwnj;&nbsp;".repeat(60)}</div>` : ""}
${table} width="100%"><tr><td align="center" style="padding:28px 14px">
${table} width="100%" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td align="center" style="background:#13315C;padding:26px 24px;border-bottom:5px solid #F2A93B"><img src="${escape(siteUrl())}/brand/email-logo.png" width="224" height="46" alt="${site.name}" style="display:block;border:0;color:#ffffff;font-size:22px;font-weight:800"></td></tr>
${photo ? `<tr><td style="background:#13315C">${linked(`<img src="${escape(siteUrl() + photo.src)}" width="560" alt="${escape(photo.alt)}" style="display:block;border:0;width:100%;height:auto;color:#ffffff">`)}</td></tr>` : ""}
<tr><td style="padding:34px 32px 14px">${title ? `<h1 style="margin:0 0 16px;font-size:25px;line-height:32px;letter-spacing:-.4px;color:#0E1A2B">${escape(title)}</h1>` : ""}${paragraphs(body, "font-size:16px;line-height:26px;color:#2B3A4E")}${link ?? ""}</td></tr>
${shelf ? `<tr><td style="padding:0 32px 18px">${table} width="100%">${shelf}</table></td></tr>` : ""}
${info ? `<tr><td style="padding:0 32px 20px">${table} width="100%" style="background:#F4F7FB;border-radius:12px"><tr><td style="padding:18px 20px 8px"><p style="margin:0 0 4px;font-size:16px;line-height:22px;font-weight:700;color:#0E1A2B">${escape(info.title)}</p>${table} width="100%">${rows}</table></td></tr></table>${products && link ? `<div style="padding-top:14px">${link}</div>` : ""}</td></tr>` : ""}
${after ? `<tr><td style="padding:0 32px 6px">${paragraphs(after, "font-size:14px;line-height:22px;color:#5A6778")}</td></tr>` : ""}
<tr><td align="center" style="border-top:1px solid #E3E7ED;padding:22px 24px 26px"><p style="margin:0;font-size:14px;line-height:24px;color:#2B3A4E">Need help? Just reply, or write to <a href="mailto:${inboxAddress()}" style="color:#13315C;font-weight:700;white-space:nowrap">${inboxAddress()}</a></p>
<p style="margin:6px 0 0;font-size:14px;line-height:24px"><a href="${escape(siteUrl())}" style="color:#13315C;font-weight:700;text-decoration:none">${site.domain}</a> &nbsp;·&nbsp; <a href="${site.instagram}" style="color:#13315C;font-weight:700;text-decoration:none">@prep.shahkar</a></p>
<p style="margin:10px 0 0;font-size:12px;line-height:18px;color:#5A6778">Independent. Not affiliated with IBA Karachi.</p>${optOutPath ? `<p style="margin:8px 0 0;font-size:12px;line-height:18px;color:#5A6778">You got this because you have a Shahkar Prep account. <a href="${escape(siteUrl() + optOutPath)}" style="color:#13315C">Stop email offers</a></p>` : ""}</td></tr></table></td></tr></table></body></html>`;
}

/** The same email for apps that only show plain text. */
export const renderText = ({ body, button, info, after, products, optOutPath }: EmailContent) => [
  body.trim(),
  button && `${button.label}: ${siteUrl()}${button.path}`,
  products?.map((p) => `${p.title}: ${p.price}\n${p.text}`).join("\n\n"),
  info && [info.title, ...info.rows.map((r) => `${r.label}: ${r.value}${r.note ? ` (${r.note})` : ""}`)].join("\n"),
  after,
  optOutPath && `Stop email offers: ${siteUrl()}${optOutPath}`,
].filter(Boolean).join("\n\n");
