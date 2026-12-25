import "server-only";

import path from "node:path";

import PDFDocument from "pdfkit";
import sharp from "sharp";
import SVGtoPDF from "svg-to-pdfkit";

import { formatDateTime } from "@/lib/format";
import type { AttemptAnswer, Passage, Question } from "@/lib/types";
import { mathBox, type MathBox } from "./math";

/** Print colours, matching the tokens in styling.md §2 (a PDF can't read CSS variables). */
const ink = "#0E1A2B", grey = "#55627A", navy = "#13315C", line = "#D5DAE3", green = "#1B7F4B", red = "#C2342B";
const PAGE = { w: 595.28, h: 841.89, x: 48, top: 64, bottom: 60 };
const WIDTH = PAGE.w - PAGE.x * 2;
const MATH = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;

type Item = { question: Question; answer: AttemptAnswer; index: number };
type Doc = InstanceType<typeof PDFDocument>;
type Style = { size: number; font?: "body" | "semi" | "bold"; color?: string; x?: number; width?: number; gap?: number };
type Piece = { text?: string; math?: MathBox; w: number; space: number; font: string };

/** Plain .ttf copies: pdfkit embeds .woff2 fonts with empty letters, so the text comes out invisible. */
const fontFile = (set: string, weight: number) => path.join(process.cwd(), "lib/pdf/fonts", `${set}-${weight}.ttf`);

class Writer {
  y = PAGE.top;
  constructor(readonly doc: Doc) {}

  /** Starts a new page if `h` won't fit on this one. */
  room(h: number) {
    if (this.y + h <= PAGE.h - PAGE.bottom) return;
    this.doc.addPage();
    this.y = PAGE.top;
  }

  /** Splits text into lines of words and maths. */
  private pieces(text: string, s: Style): Piece[][] {
    const font = s.font ?? "body";
    const lines: Piece[][] = [[]];
    const space = this.doc.font(font).fontSize(s.size).widthOfString(" ");
    let gap = 0;
    const add = (p: Omit<Piece, "space">) => { lines.at(-1)!.push({ ...p, space: gap }); gap = 0; };
    for (const part of text.split(MATH)) {
      const display = part.startsWith("$$") && part.length > 4;
      const tex = display ? part.slice(2, -2) : part.startsWith("$") && part.endsWith("$") && part.length > 2 ? part.slice(1, -1) : null;
      const math = tex === null ? null : mathBox(tex, display);
      if (math) {
        if (display) lines.push([]);
        add({ math, w: math.width * s.size, font });
        if (display) lines.push([]);
        continue;
      }
      for (const chunk of (tex ?? part).split(/(\n|[ \t]+)/)) {
        if (!chunk) continue;
        if (chunk === "\n") { lines.push([]); gap = 0; }
        else if (/^[ \t]+$/.test(chunk)) gap = space;
        else for (const run of this.runs(chunk, font, s)) add(run);
      }
    }
    return lines;
  }

  /** Splits a word where a character isn't in the main font, and draws those as maths symbols. */
  private runs(word: string, font: string, s: Style): Omit<Piece, "space">[] {
    const out: Omit<Piece, "space">[] = [];
    let plain = "";
    const flush = () => { if (plain) out.push({ text: plain, w: this.doc.font(font).fontSize(s.size).widthOfString(plain), font }); plain = ""; };
    for (const ch of word) {
      if (hasGlyph(this.doc, font, ch)) { plain += ch; continue; }
      const ext = `${font}-ext`;
      flush();
      if (hasGlyph(this.doc, ext, ch)) { out.push({ text: ch, w: this.doc.font(ext).fontSize(s.size).widthOfString(ch), font: ext }); continue; }
      const math = mathBox(ch, false);
      if (math) out.push({ math, w: math.width * s.size, font });
      else plain += "?";
    }
    flush();
    return out;
  }

  /** Writes wrapped text with inline maths. */
  text(text: string, s: Style) {
    const x0 = s.x ?? PAGE.x, width = s.width ?? WIDTH, color = s.color ?? ink;
    for (const source of this.pieces(text, s)) {
      let row: Piece[] = [], w = 0;
      const rows: Piece[][] = [];
      for (const p of source) {
        const add = (row.length ? p.space : 0) + p.w;
        // Break only where there was a space, so "$x$," keeps its comma.
        if (row.length && p.space && w + add > width) { rows.push(row); row = [{ ...p, space: 0 }]; w = p.w; }
        else { row.push(row.length ? p : { ...p, space: 0 }); w += add; }
      }
      if (row.length || !source.length) rows.push(row);
      for (const r of rows) this.row(r, x0, width, s.size, color);
    }
    this.y += s.gap ?? 0;
  }

  private row(row: Piece[], x0: number, width: number, size: number, color: string) {
    if (!row.length) { this.y += size * 0.35; return; }
    // Maths wider than the column shrinks to fit.
    const total = row.reduce((n, p) => n + p.space + p.w, 0);
    const fit = Math.min(1, width / total), em = size * fit;
    const up = Math.max(size * 1.0, ...row.map((p) => (p.math ? p.math.height * em + 1.5 : 0)));
    const down = Math.max(size * 0.45, ...row.map((p) => (p.math ? p.math.depth * em + 1.5 : 0)));
    this.room(up + down);
    const base = this.y + up;
    let x = x0;
    for (const p of row) {
      x += p.space * fit;
      if (p.math) {
        SVGtoPDF(this.doc, p.math.svg.replaceAll("currentColor", color), x, base - p.math.height * em, {
          width: p.w * fit, height: (p.math.height + p.math.depth) * em, assumePt: true, preserveAspectRatio: "xMinYMin meet",
        });
      } else {
        this.doc.font(p.font).fontSize(em).fillColor(color).text(p.text!, x, base, { lineBreak: false, baseline: "alphabetic" });
      }
      x += p.w * fit;
    }
    this.y = base + down;
  }

  async image(url?: string) {
    if (!url) return;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
      if (!res.ok) throw new Error(String(res.status));
      const { data, info } = await sharp(Buffer.from(await res.arrayBuffer())).flatten({ background: "white" }).resize({ width: 1200, withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer({ resolveWithObject: true });
      const scale = Math.min(1, 320 / info.width, 220 / info.height);
      const h = info.height * scale;
      this.room(h + 8);
      this.doc.image(data, PAGE.x, this.y, { width: info.width * scale, height: h });
      this.y += h + 8;
    } catch (e) {
      console.error("PDF image failed:", e instanceof Error ? e.message : e);
      this.text("(The figure for this question couldn't be loaded. Open the review page to see it.)", { size: 9, color: grey, gap: 4 });
    }
  }
}

const known = new WeakMap<Doc, Map<string, boolean>>();
function hasGlyph(doc: Doc, font: string, ch: string) {
  const seen = known.get(doc) ?? new Map<string, boolean>();
  known.set(doc, seen);
  const key = font + ch;
  if (!seen.has(key)) {
    doc.font(font);
    const inner = (doc as unknown as { _font: { font: { hasGlyphForCodePoint(c: number): boolean } } })._font.font;
    seen.set(key, inner.hasGlyphForCodePoint(ch.codePointAt(0)!));
  }
  return seen.get(key)!;
}

/** Builds the revision PDF (overview §5.7). Every page carries the student's name and email. */
export async function attemptPdf(input: {
  title: string; subtitle: string; student: { name: string; email: string }; items: Item[]; passages: Passage[]; topicName: (id: string) => string;
}): Promise<Buffer> {
  const doc = new PDFDocument({ size: "A4", margin: 0, bufferPages: true, info: { Title: input.title, Author: "Shahkar Prep" } });
  const chunks: Buffer[] = [];
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
  for (const [name, weight] of [["body", 400], ["semi", 600], ["bold", 700]] as const) {
    doc.registerFont(name, fontFile("latin", weight));
    doc.registerFont(`${name}-ext`, fontFile("latin-ext", weight));
  }

  const w = new Writer(doc);
  w.text(input.title, { size: 20, font: "bold", color: navy, gap: 2 });
  w.text(input.subtitle, { size: 10, color: grey, gap: 14 });

  let passage: string | null = null;
  for (const { question: q, answer: a, index } of input.items) {
    if (q.passageId && q.passageId !== passage) {
      const p = input.passages.find((x) => x.id === q.passageId);
      if (p) {
        w.room(90);
        w.text(`Passage: ${p.title}`, { size: 12, font: "bold", color: navy, gap: 4 });
        for (const para of p.text.split("\n\n")) w.text(para, { size: 10, gap: 6 });
        w.y += 6;
      }
    }
    passage = q.passageId;

    w.room(110); // keep the heading with the start of the question
    doc.moveTo(PAGE.x, w.y).lineTo(PAGE.x + WIDTH, w.y).lineWidth(0.75).strokeColor(line).stroke();
    w.y += 10;
    const status = a.selected === null ? "Skipped" : a.selected === q.correctOption ? "Correct" : "Wrong";
    w.text(`Question ${index + 1}  ·  ${input.topicName(q.topicId)}  ·  ${status}${a.marked ? "  ·  Marked" : ""}`, {
      size: 9, font: "bold", color: status === "Correct" ? green : status === "Wrong" ? red : grey, gap: 4,
    });
    w.text(q.stem, { size: 11.5, gap: 6 });
    await w.image(q.stemImage);
    for (const o of q.options) {
      const right = o.key === q.correctOption, chosen = o.key === a.selected;
      const note = right && chosen ? "  (your answer, correct)" : right ? "  (correct answer)" : chosen ? "  (your answer)" : "";
      w.text(`${o.key}.  ${o.text}${note}`, { size: 10.5, x: PAGE.x + 12, width: WIDTH - 12, font: right || chosen ? "semi" : "body", color: right ? green : chosen ? red : ink, gap: 2 });
    }
    w.y += 4;
    w.text("Explanation", { size: 9, font: "bold", color: grey, gap: 1 });
    w.text(q.explanation, { size: 10.5, gap: 6 });
    await w.image(q.explanationImage);
    w.y += 8;
  }

  // Name and email on every page, once the page count is known.
  const { start, count } = doc.bufferedPageRange();
  for (let i = start; i < start + count; i++) {
    doc.switchToPage(i);
    const f = new Writer(doc);
    f.y = 28;
    f.text(`Shahkar Prep  ·  For ${input.student.name} (${input.student.email})`, { size: 8.5, font: "semi", color: grey });
    f.y = PAGE.h - 40;
    f.text(`Page ${i - start + 1} of ${count}  ·  ${input.student.email}  ·  ${formatDateTime(new Date().toISOString())}  ·  For personal revision only`, { size: 8, color: grey });
  }
  doc.end();
  return done;
}
