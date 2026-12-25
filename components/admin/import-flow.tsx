"use client";

import { CircleAlert, CircleCheck, Download, FileSpreadsheet, FileArchive, RotateCcw, TriangleAlert, Upload, Eye } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { InlineAlert } from "@/components/product/feedback";
import { MathText } from "@/components/product/math-text";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { importQuestions, setBatchStatus, uploadQuestionImage } from "@/lib/actions/admin";
import { formatDateTime } from "@/lib/format";
import { useAction, useSynced } from "@/lib/hooks/use-action";
import { COLUMNS, EXAMPLE } from "@/lib/import/columns";
import { parseImport, type Parsed, type ParsedRow } from "@/lib/import/parse";
import { shrinkImage } from "@/lib/shrink-image";
import type { ImportBatch, Topic } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AdminTable, MobileCard, MobileList, THead, Td, Th, Tr } from "./table";

type RowState = ParsedRow["state"];
const PREVIEW = 100;

const stateBadge = (s: RowState) =>
  s === "valid" ? (
    <Badge tone="success" size="sm"><CircleCheck aria-hidden /> Valid</Badge>
  ) : s === "warning" ? (
    <Badge tone="warning" size="sm"><TriangleAlert aria-hidden /> Warning</Badge>
  ) : (
    <Badge tone="danger" size="sm"><CircleAlert aria-hidden /> Error</Badge>
  );

function download(name: string, content: Blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(content);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}
const csvCell = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
const downloadCsv = () =>
  download("shahkar-questions-template.csv", new Blob(["\uFEFF" + [[...COLUMNS], EXAMPLE[0]].map((r) => r.map(csvCell).join(",")).join("\r\n")], { type: "text/csv" }));

function Step({ n, title, done, active }: { n: number; title: string; done?: boolean; active?: boolean }) {
  return (
    <li className="flex items-center gap-2" aria-current={active ? "step" : undefined}>
      <span
        className={cn(
          "tabular grid size-7 place-items-center rounded-full text-caption font-bold",
          done ? "bg-success text-white dark:text-neutral-900" : active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
        )}
      >
        {done ? <CircleCheck className="size-4" aria-label="Done" /> : n}
      </span>
      <span className={cn("text-body-sm font-semibold", !active && !done && "text-muted-foreground")}>{title}</span>
    </li>
  );
}

function FilePick({ id, label, accept, icon: Icon, file, onPick, hint }: { id: string; label: string; accept: string; icon: typeof FileSpreadsheet; file: File | null; onPick: (f: File | null) => void; hint: string }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-col gap-2">
      <p className="text-body-sm font-semibold">{label}</p>
      <input ref={ref} id={id} type="file" accept={accept} className="sr-only" onChange={(e) => onPick(e.target.files?.[0] ?? null)} />
      <label htmlFor={id} className={cn("flex min-h-24 cursor-pointer items-center gap-4 rounded-md border-2 border-dashed bg-card px-4 py-4 transition-colors hover:bg-muted", file ? "border-success" : "border-input")}>
        <Icon className={cn("size-7 shrink-0", file ? "text-success" : "text-muted-foreground")} aria-hidden />
        <span className="flex flex-col">
          <span className="text-body-sm font-semibold">{file ? file.name : <span className="text-info">Choose a file</span>}</span>
          <span className="text-caption text-muted-foreground">{file ? `${(file.size / 1024).toFixed(0)} KB · click to replace` : hint}</span>
        </span>
      </label>
    </div>
  );
}

export function ImportFlow({ batches: initialBatches, topics, existing }: { batches: ImportBatch[]; topics: Topic[]; existing: { code: string; stem: string }[] }) {
  const [sheet, setSheet] = useState<File | null>(null);
  const [zip, setZip] = useState<File | null>(null);
  const [parsed, setParsed] = useState<Parsed | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const { pending, run } = useAction();
  const validated = !!parsed;
  const all = parsed?.rows ?? [];
  const [publish, setPublish] = useState(false);
  const [filter, setFilter] = useState<"all" | RowState>("all");
  const [batches, setBatches] = useSynced(initialBatches);
  const [rollback, setRollback] = useState<ImportBatch | null>(null);

  const counts = {
    valid: all.filter((r) => r.state === "valid").length,
    warning: all.filter((r) => r.state === "warning").length,
    error: all.filter((r) => r.state === "error").length,
  };
  const importable = counts.valid + counts.warning;
  const rows = all.filter((r) => filter === "all" || r.state === filter);

  const check = async () => {
    if (!sheet) return;
    setChecking(true);
    setProblem(null);
    setFilter("all");
    try {
      setParsed(await parseImport(sheet, zip, topics, existing));
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "We couldn't read that file.");
    }
    setChecking(false);
  };

  const doImport = () => {
    if (!parsed || !sheet) return;
    const good = parsed.rows.filter((r) => r.data);
    run(async () => {
      // Pictures go first; if one fails, nothing is imported.
      const names = [...new Set(good.flatMap((r) => [r.image, r.explanationImage]).filter((n): n is string => !!n).map((n) => n.toLowerCase()))];
      const paths = new Map<string, string>();
      for (const [i, name] of names.entries()) {
        setProgress(`Uploading image ${i + 1} of ${names.length}…`);
        const type = name.endsWith("png") ? "image/png" : name.endsWith("webp") ? "image/webp" : "image/jpeg";
        const form = new FormData();
        form.set("image", await shrinkImage(new File([new Uint8Array(parsed.images.get(name)!)], name, { type })));
        const saved = await uploadQuestionImage(form);
        if (!saved.ok) return { ok: false as const, message: `${name}: ${saved.message}` };
        paths.set(name, saved.path);
      }
      setProgress("Saving questions…");
      const used = new Set(good.map((r) => r.data!.passageRef));
      return importQuestions({
        fileName: sheet.name, total: parsed.rows.length, errors: counts.error, publish, passages: parsed.passages.filter((p) => used.has(p.ref)),
        rows: good.map((r) => ({ ...r.data!, stemImagePath: r.image ? paths.get(r.image.toLowerCase())! : null, explanationImagePath: r.explanationImage ? paths.get(r.explanationImage.toLowerCase())! : null })),
      });
    }, () => {
      setBatches((b) => [{ id: `new-${Date.now()}`, fileName: sheet.name, uploadedBy: "You", totalRows: parsed.rows.length, importedRows: good.length, errorRows: counts.error, status: publish ? "published" : "draft", createdAt: new Date().toISOString() }, ...b]);
      setSheet(null);
      setZip(null);
      setParsed(null);
      toast.success(`Imported ${good.length} question${good.length === 1 ? "" : "s"} ${publish ? "and published them" : "as drafts"}`, { description: counts.error ? `${counts.error} row${counts.error === 1 ? "" : "s"} with errors were skipped.` : undefined });
    });
  };

  return (
    <div className="flex flex-col gap-8">
      <ol className="flex flex-wrap items-center gap-x-6 gap-y-3" aria-label="Import steps">
        <Step n={1} title="Download a template" done={!!sheet} />
        <Step n={2} title="Upload your file" active={!validated} done={validated} />
        <Step n={3} title="Check and import" active={validated} />
      </ol>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Card className="gap-4">
          <div>
            <h2 className="text-h4">1. Download a template</h2>
            <p className="text-body-sm text-muted-foreground">One row per question. Write maths in KaTeX inside cells. Reading passages need the Excel file: put them on the second sheet, with <code className="rounded-xs bg-muted px-1">passage_ref, title, text</code>.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="secondary"><a href="/templates/shahkar-questions-template.xlsx" download><Download /> Excel template (.xlsx)</a></Button>
            <Button variant="ghost" onClick={downloadCsv}><Download /> CSV template</Button>
          </div>
          <details className="rounded-md bg-muted p-3 text-caption">
            <summary className="cursor-pointer font-semibold">Column reference</summary>
            <p className="mt-2 font-mono break-words text-muted-foreground">{COLUMNS.join(", ")}</p>
            <p className="mt-2 text-muted-foreground"><span className="font-semibold text-foreground">correct_option</span> is A, B, C or D. Image filenames must match files in the .zip. Topic names must match the ones in Topics. Delete the example rows before you upload.</p>
          </details>
        </Card>

        <Card className="gap-4">
          <h2 className="text-h4">2. Upload your file</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <FilePick id="import-sheet" label="Questions file (required)" accept=".xlsx,.csv" icon={FileSpreadsheet} file={sheet} onPick={(f) => { setSheet(f); setParsed(null); setProblem(null); }} hint=".xlsx or .csv" />
            <FilePick id="import-zip" label="Images (optional)" accept=".zip" icon={FileArchive} file={zip} onPick={(f) => { setZip(f); setParsed(null); }} hint=".zip of images named as in the sheet" />
          </div>
          <Button className="self-start" disabled={!sheet} loading={checking} onClick={check}><Upload /> Check file</Button>
          {problem && <InlineAlert tone="danger" title="We couldn't check this file">{problem}</InlineAlert>}
          {!sheet && <p className="text-caption text-muted-foreground">Choose a questions file to continue.</p>}
        </Card>
      </div>

      {validated && (
        <section aria-labelledby="preview-title" className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 id="preview-title" className="text-h3-m md:text-h3">3. Check and import</h2>
              <p className="tabular text-body-sm text-muted-foreground">
                {all.length} rows: {counts.valid} valid, {counts.warning} with warnings, {counts.error} with errors
              </p>
            </div>
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter rows">
              {(["all", "valid", "warning", "error"] as const).map((f) => (
                <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)} className={cn("h-8 rounded-full px-3 text-caption font-semibold capitalize", filter === f ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-accent")}>
                  {f}{f !== "all" && ` (${counts[f]})`}
                </button>
              ))}
            </div>
          </div>

          {counts.error > 0 && (
            <InlineAlert tone="danger" title={`${counts.error} rows can't be imported`}>
              Fix them in your file and upload it again, or import only the valid rows now.
            </InlineAlert>
          )}

          <AdminTable label="Validation preview">
            <THead>
              <tr>
                <Th numeric>Row</Th>
                <Th>Result</Th>
                <Th>Topic</Th>
                <Th className="min-w-96">Preview</Th>
                <Th>Key</Th>
                <Th>Problems</Th>
              </tr>
            </THead>
            <tbody>
              {rows.slice(0, PREVIEW).map((r) => (
                <Tr key={r.row} className={cn(r.state === "error" && "bg-danger-soft/40")}>
                  <Td numeric>{r.row}</Td>
                  <Td>{stateBadge(r.state)}</Td>
                  <Td className="whitespace-nowrap">{r.topic}</Td>
                  <Td><MathText className="text-body-sm">{r.stem}</MathText></Td>
                  <Td className="font-bold">{r.correct}</Td>
                  <Td>
                    {r.messages.length ? (
                      <ul className="flex flex-col gap-0.5 text-caption">
                        {r.messages.map((m) => <li key={m} className={r.state === "error" ? "text-danger" : "text-warning"}>{m}</li>)}
                      </ul>
                    ) : (
                      <span className="text-caption text-muted-foreground">None</span>
                    )}
                  </Td>
                </Tr>
              ))}
            </tbody>
          </AdminTable>
          <MobileList>
            {rows.slice(0, PREVIEW).map((r) => (
              <MobileCard key={r.row}>
                <div className="flex items-center justify-between"><span className="tabular text-caption font-bold text-muted-foreground">Row {r.row} · {r.topic}</span>{stateBadge(r.state)}</div>
                <MathText className="text-body-sm">{r.stem}</MathText>
                {r.messages.map((m) => <p key={m} className={cn("text-caption", r.state === "error" ? "text-danger" : "text-warning")}>{m}</p>)}
              </MobileCard>
            ))}
          </MobileList>
          {rows.length > PREVIEW && <p className="text-body-sm text-muted-foreground">Showing the first {PREVIEW} of {rows.length} rows. All of them were checked.</p>}

          <div className="flex flex-col gap-4 rounded-lg border bg-card p-4 md:flex-row md:items-center md:justify-between">
            <label className="flex items-center gap-3 text-body-sm">
              <Switch checked={publish} onCheckedChange={setPublish} />
              <span>
                <span className="font-semibold">Publish immediately</span>
                <span className="block text-caption text-muted-foreground">Off: import as drafts so you can review them first (recommended).</span>
              </span>
            </label>
            <Button loading={pending} disabled={!importable} onClick={doImport}>{pending && progress ? progress : <>Import {importable} {publish ? "and publish" : "as drafts"}</>}</Button>
          </div>
        </section>
      )}

      <section aria-labelledby="batches" className="flex flex-col gap-3">
        <h2 id="batches" className="text-h3-m md:text-h3">Import batches</h2>
        {batches.length === 0 && <p className="text-body-sm text-muted-foreground">Nothing imported yet.</p>}
        <AdminTable label="Import batches" className={batches.length ? "block" : "md:hidden"}>
          <THead>
            <tr>
              <Th>File</Th>
              <Th>Uploaded</Th>
              <Th numeric>Rows</Th>
              <Th numeric>Imported</Th>
              <Th numeric>Errors</Th>
              <Th>Status</Th>
              <Th><span className="sr-only">Actions</span></Th>
            </tr>
          </THead>
          <tbody>
            {batches.map((b) => (
              <Tr key={b.id}>
                <Td className="font-semibold">{b.fileName}</Td>
                <Td className="whitespace-nowrap text-muted-foreground">{formatDateTime(b.createdAt)} · {b.uploadedBy}</Td>
                <Td numeric>{b.totalRows}</Td>
                <Td numeric>{b.importedRows}</Td>
                <Td numeric className={cn(b.errorRows > 0 && "text-danger")}>{b.errorRows}</Td>
                <Td>
                  {b.status === "published" ? <Badge tone="success" size="sm"><Eye aria-hidden /> Published</Badge> : b.status === "draft" ? <Badge tone="neutral" size="sm">Draft</Badge> : <Badge tone="outline" size="sm"><RotateCcw aria-hidden /> Rolled back</Badge>}
                </Td>
                <Td className="text-right whitespace-nowrap">
                  {b.status === "draft" && (
                    <Button variant="ghost" size="sm" disabled={pending || b.id.startsWith("new-")} onClick={() => run(() => setBatchStatus(b.id, "published"), () => { setBatches((bs) => bs.map((x) => (x.id === b.id ? { ...x, status: "published" } : x))); toast.success(`Published ${b.importedRows} questions from ${b.fileName}`); })}>
                      Publish all
                    </Button>
                  )}
                  {b.status !== "rolled_back" && (
                    <Button variant="ghost" size="sm" disabled={pending || b.id.startsWith("new-")} onClick={() => setRollback(b)}><RotateCcw /> Roll back</Button>
                  )}
                </Td>
              </Tr>
            ))}
          </tbody>
        </AdminTable>
      </section>

      <Dialog open={!!rollback} onOpenChange={(o) => !o && setRollback(null)}>
        <DialogContent className="sm:max-w-120">
          <DialogHeader>
            <DialogTitle>Roll back “{rollback?.fileName}”?</DialogTitle>
            <DialogDescription>
              This archives all {rollback?.importedRows} questions from this batch. Questions already used in a published test stay in that test. Past attempts keep their scores.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setRollback(null)}>Cancel</Button>
            <Button variant="destructive" loading={pending} onClick={() => run(() => setBatchStatus(rollback!.id, "rolled_back"), () => { setBatches((bs) => bs.map((x) => (x.id === rollback!.id ? { ...x, status: "rolled_back" } : x))); toast(`Rolled back ${rollback!.fileName}`); setRollback(null); })}>
              Roll back batch
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
