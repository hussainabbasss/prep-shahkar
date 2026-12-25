import type { QuestionInput } from "@/lib/actions/admin";
import { katexError } from "@/lib/katex-error";
import type { Difficulty, OptionKey, Topic } from "@/lib/types";
import { MAX_ROWS, REQUIRED } from "./columns";

/** Reads and checks a bulk upload in the browser. The server and database check every value again. */
export type Passage = { ref: string; title: string; text: string };
export type ParsedRow = {
  row: number; state: "valid" | "warning" | "error"; topic: string; stem: string; correct: string; messages: string[];
  image: string | null; explanationImage: string | null;
  data: (QuestionInput & { passageRef: string | null }) | null;
};
export type Parsed = { rows: ParsedRow[]; passages: Passage[]; images: Map<string, Uint8Array> };
type Table = string[][];

const cell = (v: unknown) => (v === null || v === undefined ? "" : v instanceof Date ? v.toISOString().slice(0, 10) : String(v)).replace(/\r\n?/g, "\n").trim();
const same = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const stemKey = (s: string) => s.toLowerCase().replace(/\s+/g, "");

/** Finds the header row's columns, ignoring case and spacing. */
function records(table: Table) {
  const head = (table[0] ?? []).map((h) => h.toLowerCase().trim().replace(/[\s-]+/g, "_"));
  return {
    head,
    rows: table.slice(1).map((r, i) => ({ row: i + 2, get: (name: string) => { const at = head.indexOf(name); return at < 0 ? "" : (r[at] ?? ""); } })).filter((r) => head.some((h) => r.get(h))),
  };
}

async function readSheets(file: File): Promise<Table[]> {
  if (/\.csv$/i.test(file.name)) {
    const { default: Papa } = await import("papaparse");
    return [Papa.parse<string[]>((await file.text()).replace(/^\uFEFF/, ""), { skipEmptyLines: false }).data.map((r) => r.map(cell))];
  }
  if (!/\.xlsx$/i.test(file.name)) throw new Error("Choose an .xlsx or .csv file.");
  const { default: readExcel } = await import("read-excel-file/browser");
  try {
    return (await readExcel(file)).map((s) => s.data.map((r) => r.map(cell)));
  } catch {
    throw new Error("We couldn't open that Excel file. Save it again as .xlsx, or use the CSV template.");
  }
}

async function readImages(zip: File | null) {
  const images = new Map<string, Uint8Array>();
  if (!zip) return images;
  if (zip.size > 200 * 1024 * 1024) throw new Error("That .zip is over 200 MB. Split your upload into smaller parts.");
  const { unzip } = await import("fflate");
  const bytes = new Uint8Array(await zip.arrayBuffer());
  const files = await new Promise<Record<string, Uint8Array>>((resolve, reject) =>
    unzip(bytes, { filter: (f) => /\.(png|jpe?g|webp)$/i.test(f.name) && !f.name.startsWith("__MACOSX") && f.originalSize < 20 * 1024 * 1024 }, (e, data) =>
      (e ? reject(new Error("We couldn't open that .zip file. Create it again and retry.")) : resolve(data))));
  for (const [name, data] of Object.entries(files)) images.set(name.split("/").pop()!.toLowerCase(), data);
  return images;
}

export async function parseImport(sheet: File, zip: File | null, topics: Topic[], existing: { code: string; stem: string }[]): Promise<Parsed> {
  const [sheets, images] = await Promise.all([readSheets(sheet), readImages(zip)]);
  const main = records(sheets[0] ?? []);
  const missing = REQUIRED.filter((c) => !main.head.includes(c));
  if (missing.length) throw new Error(`The first row needs these column names: ${missing.join(", ")}.`);
  if (!main.rows.length) throw new Error("The file has no questions under the header row.");
  if (main.rows.length > MAX_ROWS) throw new Error(`Import up to ${MAX_ROWS.toLocaleString("en-US")} questions at a time. This file has ${main.rows.length.toLocaleString("en-US")}.`);

  const passages: Passage[] = [];
  if (sheets[1]?.length) {
    const p = records(sheets[1]);
    for (const r of p.rows) {
      const one = { ref: r.get("passage_ref"), title: r.get("title"), text: r.get("text") };
      if (!one.ref || !one.title || !one.text) throw new Error(`Passages sheet, row ${r.row}: passage_ref, title and text are all needed.`);
      if (passages.some((x) => x.ref === one.ref)) throw new Error(`Passages sheet, row ${r.row}: “${one.ref}” is used twice.`);
      passages.push(one);
    }
  }

  const known = new Map(existing.map((q) => [stemKey(q.stem), q.code]));
  const rows = main.rows.map(({ row, get }): ParsedRow => {
    const errors: string[] = [], warnings: string[] = [];
    const subject = get("subject").toLowerCase(), topicName = get("topic");
    const matches = topics.filter((t) => same(t.name) === same(topicName) && (!subject || t.subject === subject));
    if (!topicName) errors.push("The topic is empty");
    else if (!matches.length) errors.push(topics.some((t) => same(t.name) === same(topicName)) ? `“${topicName}” isn't a ${subject} topic` : `Unknown topic “${topicName}”. Add it in Topics first`);
    const difficulty = (get("difficulty").toLowerCase() || "medium") as Difficulty;
    if (!["easy", "medium", "hard"].includes(difficulty)) errors.push("difficulty must be easy, medium or hard");
    const correct = get("correct_option").toUpperCase() as OptionKey;
    if (!["A", "B", "C", "D"].includes(correct)) errors.push("correct_option must be A, B, C or D");

    const stem = get("stem"), explanation = get("explanation");
    const options = (["option_a", "option_b", "option_c", "option_d"] as const).map(get);
    for (const [name, value] of [["stem", stem], ["explanation", explanation], ...options.map((o, i) => [`option_${"abcd"[i]}`, o])]) {
      if (!value) errors.push(`${name} is empty`);
      const bad = value && katexError(value);
      if (bad) errors.push(`Maths error in ${name}: ${bad}`);
    }
    if (options.every(Boolean) && new Set(options.map(stemKey)).size < 4) errors.push("Two options are the same");

    const time = get("est_time_seconds") || "90";
    if (!/^\d+$/.test(time) || Number(time) < 5 || Number(time) > 3600) errors.push("est_time_seconds must be a whole number from 5 to 3600");
    const passageRef = get("passage_ref") || null;
    if (passageRef && !passages.some((p) => p.ref === passageRef)) errors.push(`Passage “${passageRef}” isn't on the second sheet`);
    const image = get("image_filename") || null, explanationImage = get("explanation_image_filename") || null;
    for (const name of [image, explanationImage]) if (name && !images.has(name.toLowerCase())) errors.push(`Image “${name}” isn't in the .zip`);

    // Passage questions share stems such as "What is the main idea?", so only standalone ones are compared.
    const before = passageRef ? undefined : known.get(stemKey(stem));
    if (stem && before) warnings.push(`Same question as ${before}`);
    if (stem && !passageRef) known.set(stemKey(stem), before ?? `row ${row}`);

    return {
      row, topic: topicName, stem, correct, image, explanationImage, messages: [...errors, ...warnings],
      state: errors.length ? "error" : warnings.length ? "warning" : "valid",
      data: errors.length ? null : {
        topicId: matches[0].id, difficulty, stem, stemImagePath: null, options, correctOption: correct, explanation, explanationImagePath: null,
        methodTag: get("method_tag") || null, estTimeSeconds: Number(time), tags: get("tags").split(",").map((t) => t.trim()).filter(Boolean), passageRef,
      },
    };
  });
  return { rows, passages, images };
}
