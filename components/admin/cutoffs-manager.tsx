"use client";

import { ExternalLink, Plus, Save, Target, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/product/feedback";
import { Field } from "@/components/product/field";
import { PredictorBadge } from "@/components/product/badges";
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
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { deleteCutoff, saveCutoff, saveSettings, setCurrentCutoff } from "@/lib/actions/admin";
import { useAction, useSynced } from "@/lib/hooks/use-action";
import type { Cutoff } from "@/lib/types";
import { AdminTable, MobileCard, MobileList, THead, Td, Th, Tr } from "./table";

export function CutoffsManager({ cutoffs: initial, programs, band: initialBand }: { cutoffs: Cutoff[]; programs: string[]; band: number }) {
  const [rows, setRows] = useSynced(initial);
  const { pending, run } = useAction();
  const [band, setBand] = useState(String(initialBand));
  const [adding, setAdding] = useState(false);

  const setCurrent = (id: string, on: boolean) =>
    run(() => setCurrentCutoff(id, on), () => setRows((rs) => {
      const target = rs.find((r) => r.id === id)!;
      return rs.map((r) => (r.id === id ? { ...r, isCurrent: on } : on && r.program === target.program ? { ...r, isCurrent: false } : r));
    }));
  const remove = (c: Cutoff) => run(() => deleteCutoff(c.id), () => { setRows((rs) => rs.filter((r) => r.id !== c.id)); toast(`Deleted ${c.program} ${c.year} round ${c.round}`); });

  const sorted = [...rows].sort((a, b) => a.program.localeCompare(b.program) || b.year - a.year || a.round - b.round);
  const b = Number(band) || 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-3">
          <div className="flex justify-end">
            <Button onClick={() => setAdding(true)}><Plus /> Add cut-off</Button>
          </div>
          {rows.length === 0 && <EmptyState icon={Target} title="No cut-offs yet" description="Until you add one and mark it current, students see their score without a comparison." />}
          <AdminTable label="Cut-offs" className={rows.length === 0 ? "md:hidden" : undefined}>
            <THead>
              <tr>
                <Th>Program</Th>
                <Th numeric>Year</Th>
                <Th numeric>Round</Th>
                <Th numeric>Maths</Th>
                <Th numeric>English</Th>
                <Th numeric>Total</Th>
                <Th>Source</Th>
                <Th>Current</Th>
                <Th><span className="sr-only">Delete</span></Th>
              </tr>
            </THead>
            <tbody>
              {sorted.map((c) => (
                <Tr key={c.id}>
                  <Td className="font-semibold">{c.program}</Td>
                  <Td numeric>{c.year}</Td>
                  <Td numeric>{c.round}</Td>
                  <Td numeric>{c.mathsCutoff} / {c.mathsMax}</Td>
                  <Td numeric>{c.englishCutoff} / {c.englishMax}</Td>
                  <Td numeric className="font-bold">{c.totalCutoff} / {c.totalMax}</Td>
                  <Td>
                    {c.sourceUrl && c.sourceUrl !== "#" ? (
                      <a href={c.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-info hover:underline">
                        Source <ExternalLink className="size-3.5" aria-hidden /><span className="sr-only">(opens in a new tab)</span>
                      </a>
                    ) : <span className="text-muted-foreground">—</span>}
                  </Td>
                  <Td>
                    <Switch checked={c.isCurrent} onCheckedChange={(on) => setCurrent(c.id, on)} aria-label={`Use ${c.program} ${c.year} round ${c.round} as current`} />
                  </Td>
                  <Td><Button variant="ghost" size="icon-sm" className="text-danger" disabled={pending} aria-label={`Delete ${c.program} ${c.year} round ${c.round}`} onClick={() => remove(c)}><Trash2 /></Button></Td>
                </Tr>
              ))}
            </tbody>
          </AdminTable>
          <MobileList>
            {sorted.map((c) => (
              <MobileCard key={c.id}>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold">{c.program}</p>
                  <Switch checked={c.isCurrent} onCheckedChange={(on) => setCurrent(c.id, on)} aria-label={`Use ${c.program} ${c.year} round ${c.round} as current`} />
                </div>
                <p className="tabular text-body-sm text-muted-foreground">{c.year} · Round {c.round}</p>
                <p className="tabular text-body-sm">Maths {c.mathsCutoff} · English {c.englishCutoff} · Total <span className="font-bold">{c.totalCutoff}</span></p>
              </MobileCard>
            ))}
          </MobileList>
          <p className="text-caption text-muted-foreground">Only one cut-off per program can be current. The result screen and dashboard predictor compare against it.</p>
        </div>

        <Card className="gap-4 self-start">
          <div>
            <h2 className="text-h4">Predictor bands</h2>
            <p className="text-body-sm text-muted-foreground">How far from the total cut-off counts as Safe or Below. Any section under its own cut-off is always Below.</p>
          </div>
          <Field id="band" label="Band width (marks)">
            <Input id="band" type="number" inputMode="numeric" value={band} onChange={(e) => setBand(e.target.value)} />
          </Field>
          <ul className="flex flex-col gap-2 rounded-md bg-muted p-3 text-body-sm">
            <li className="flex items-center justify-between gap-2"><PredictorBadge band="safe" /> <span className="tabular">total ≥ cut-off + {b}</span></li>
            <li className="flex items-center justify-between gap-2"><PredictorBadge band="borderline" /> <span className="tabular">within ±{b}</span></li>
            <li className="flex items-center justify-between gap-2"><PredictorBadge band="below" /> <span className="tabular">total &lt; cut-off − {b}</span></li>
          </ul>
          <Button variant="secondary" loading={pending} onClick={() => run(() => saveSettings({ predictorBand: b }), () => toast.success(`Predictor band set to ±${b}`))}><Save /> Save bands</Button>
        </Card>
      </div>

      <AddCutoffDialog
        open={adding}
        programs={programs}
        onClose={() => setAdding(false)}
        busy={pending}
        onSave={(c) => run(() => saveCutoff(c), ({ id }) => {
          setRows((rs) => [...rs, { ...c, id, mathsMax: 180, englishMax: 180, totalMax: 360, isCurrent: false }]);
          setAdding(false);
          toast.success(`Added ${c.program} ${c.year} round ${c.round}`, { description: "Switch it to current to use it in results." });
        })}
      />
    </div>
  );
}

type NewCutoff = Parameters<typeof saveCutoff>[0];
function AddCutoffDialog({ open, programs, busy, onClose, onSave }: { busy: boolean; open: boolean; programs: string[]; onClose: () => void; onSave: (c: NewCutoff) => void }) {
  const [program, setProgram] = useState(programs[0]);
  const [v, setV] = useState({ year: String(new Date().getFullYear()), round: "1", maths: "", english: "", total: "", source: "" });
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV((x) => ({ ...x, [k]: e.target.value }));
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-130">
        <DialogHeader>
          <DialogTitle>Add cut-off</DialogTitle>
          <DialogDescription>Enter the published cut-off and link to where it came from.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4">
          <Field id="co-program" label="Program" className="col-span-2">
            <Select value={program} onValueChange={setProgram}>
              <SelectTrigger id="co-program" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>{programs.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field id="co-year" label="Year"><Input id="co-year" type="number" value={v.year} onChange={set("year")} /></Field>
          <Field id="co-round" label="Round"><Input id="co-round" type="number" min={1} max={3} value={v.round} onChange={set("round")} /></Field>
          <Field id="co-maths" label="Maths cut-off" helper="Out of 180"><Input id="co-maths" type="number" value={v.maths} onChange={set("maths")} /></Field>
          <Field id="co-english" label="English cut-off" helper="Out of 180"><Input id="co-english" type="number" value={v.english} onChange={set("english")} /></Field>
          <Field id="co-total" label="Total cut-off" helper="Out of 360" required error={error ?? undefined}><Input id="co-total" type="number" value={v.total} onChange={set("total")} aria-invalid={!!error || undefined} /></Field>
          <Field id="co-source" label="Source link"><Input id="co-source" type="url" value={v.source} onChange={set("source")} placeholder="https://" /></Field>
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            loading={busy}
            onClick={() => {
              if (!v.maths || !v.english) return setError("Enter both section cut-offs too.");
              if (!v.total) return setError("Enter the total cut-off.");
              onSave({
                program, year: Number(v.year), round: Number(v.round) as 1 | 2 | 3,
                mathsCutoff: Number(v.maths), englishCutoff: Number(v.english), totalCutoff: Number(v.total), sourceUrl: v.source.trim(),
              });
            }}
          >
            Add cut-off
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
