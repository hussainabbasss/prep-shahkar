"use client";

import { FileDown } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const options = [
  { key: "wrong", label: "Wrong answers", defaultOn: true },
  { key: "skipped", label: "Skipped questions", defaultOn: true },
  { key: "marked", label: "Marked for review", defaultOn: false },
  { key: "correct", label: "Correct answers", defaultOn: false },
];

/** PDF export picker (overview §5.7). The PDF is built by app/app/pdf/[attemptId]/route.ts. */
export function ExportPdfDialog({ attemptId, counts }: { attemptId: string; counts: Record<string, number> }) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>(options.filter((o) => o.defaultOn).map((o) => o.key));
  // Marked questions are also right, wrong or skipped, so the exact number can be lower than the sum.
  const total = picked.reduce((s, k) => s + (counts[k] ?? 0), 0);
  const [busy, setBusy] = useState(false);
  const download = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/app/pdf/${attemptId}?include=${picked.join(",")}`);
      if (!res.ok || !res.headers.get("content-type")?.includes("pdf")) throw new Error(res.status === 429 ? "You've made a lot of PDFs in the last hour. Try again later." : "We couldn't make your PDF. Try again.");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await res.blob());
      a.download = res.headers.get("content-disposition")?.match(/filename="(.+?)"/)?.[1] ?? "shahkar-prep.pdf";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
      setOpen(false);
      toast.success("Your PDF is downloading");
    } catch (e) {
      toast.error(e instanceof TypeError ? "We couldn't reach the server. Check your connection and try again." : (e as Error).message);
    }
    setBusy(false);
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary"><FileDown /> Export PDF</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>Export to PDF</DialogTitle>
          <DialogDescription>Each question includes your answer, the correct answer and the explanation.</DialogDescription>
        </DialogHeader>
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-2 text-body-sm font-semibold">Include</legend>
          {options.map((o) => (
            <label key={o.key} htmlFor={`pdf-${o.key}`} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 hover:bg-muted">
              <Checkbox
                id={`pdf-${o.key}`}
                checked={picked.includes(o.key)}
                onCheckedChange={(v) => setPicked((p) => (v ? [...p, o.key] : p.filter((k) => k !== o.key)))}
              />
              <span className="flex-1 text-body-sm">{o.label}</span>
              <span className="tabular text-caption text-muted-foreground">{counts[o.key] ?? 0}</span>
            </label>
          ))}
        </fieldset>
        <p className="text-caption text-muted-foreground">Every page shows your name and email. PDFs are for your own revision.</p>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            disabled={total === 0}
            loading={busy}
            onClick={download}
          >
            Export PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
