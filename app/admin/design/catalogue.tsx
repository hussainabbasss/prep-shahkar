"use client";

import { ClipboardList, Download, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Lockup, LogoMark } from "@/components/brand/logo";
import { BarsChart, TrendChart } from "@/components/charts";
import { AnswerOption, type OptionState } from "@/components/product/answer-option";
import { DifficultyDots, FlagStatusBadge, PredictorBadge, StatusBadge } from "@/components/product/badges";
import { EmptyState, InlineAlert } from "@/components/product/feedback";
import { Field } from "@/components/product/field";
import { PaletteCell, type CellState } from "@/components/product/palette-cell";
import { DeltaChip, StatCard } from "@/components/product/stat-card";
import { Timer } from "@/components/product/timer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

const semantic = [
  "background", "card", "popover", "primary", "secondary", "muted", "accent", "border", "input", "ring",
  "brand", "success", "success-soft", "danger", "danger-soft", "warning", "warning-soft", "info", "info-soft",
];
const scales = {
  navy: [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950],
  amber: [50, 100, 200, 300, 400, 500, 600, 700, 800, 900],
  neutral: [0, 25, 50, 100, 200, 300, 400, 500, 600, 700, 800, 900],
};
const typeTokens = [
  ["text-display", "Pass the IBA test"],
  ["text-h1", "Mock Exam 3 results"],
  ["text-h2", "Topic breakdown"],
  ["text-h3", "Algebra · Linear equations"],
  ["text-h4", "Section B: English"],
  ["text-question", "If 3x + 2 = 11, what is the value of 6x − 1?"],
  ["text-passage", "For three generations, the cloth merchants of Karachi…"],
  ["text-body", "Your payment is being verified."],
  ["text-body-sm", "Access expires on 2 June 2027"],
  ["text-caption", "Last practised 2 days ago"],
  ["text-overline", "QUESTION 12 OF 90"],
];

function Block({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("flex flex-col gap-3", className)}>
      <h3 className="text-overline uppercase text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

function Components() {
  const optionStates: OptionState[] = ["default", "selected", "correct", "wrong", "missed", "disabled"];
  const cellStates: CellState[] = ["unanswered", "answered", "marked", "answered-marked"];
  const now = useMemo(() => Date.now(), []);
  return (
    <div className="flex flex-col gap-8">
      <Block title="Logo">
        <div className="flex flex-wrap items-center gap-4">
          <Lockup size={32} />
          <LogoMark size={32} />
          <span className="rounded-md bg-navy-700 p-2"><LogoMark size={32} variant="reversed" /></span>
          <LogoMark size={32} variant="mono" />
        </div>
      </Block>

      <Block title="Buttons">
        <div className="flex flex-wrap gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive"><Trash2 /> Delete</Button>
          <Button variant="brand">Brand (hero only)</Button>
          <Button variant="link">Link</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
          <Button size="icon" aria-label="Add"><Plus /></Button>
          <Button loading>Saving</Button>
          <Button disabled>Disabled</Button>
          <Button variant="secondary" disabled><Download /> Disabled</Button>
        </div>
      </Block>

      <Block title="Form fields">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="d-name" label="Full name" required helper="As it appears on your CNIC or B-form.">
            <Input id="d-name" placeholder="Ayesha Siddiqui" />
          </Field>
          <Field id="d-err" label="Transaction ID" required error="Enter the transaction ID from your receipt.">
            <Input id="d-err" aria-invalid defaultValue="JC12" />
          </Field>
          <Field id="d-dis" label="Email">
            <Input id="d-dis" disabled defaultValue="ayesha@example.com" />
          </Field>
          <Field id="d-sel" label="Program">
            <Select defaultValue="BBA">
              <SelectTrigger id="d-sel" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="BBA">BBA</SelectItem>
                <SelectItem value="CS">BS Computer Science</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>
        <div className="flex flex-wrap items-center gap-6">
          <label className="flex items-center gap-3 text-body-sm"><Checkbox defaultChecked /> Checked</label>
          <label className="flex items-center gap-3 text-body-sm"><Checkbox /> Unchecked</label>
          <label className="flex items-center gap-3 text-body-sm"><Switch defaultChecked /> Switch on</label>
          <label className="flex items-center gap-3 text-body-sm"><Switch /> Switch off</label>
        </div>
      </Block>

      <Block title="Answer options">
        <div className="flex flex-col gap-2.5">
          {optionStates.map((s, i) => (
            <div key={s} className="flex flex-col gap-1">
              <span className="text-caption text-muted-foreground">{s}</span>
              <AnswerOption letter={(["A", "B", "C", "D", "A", "B"] as const)[i]} text="$x = 3$" state={s} readOnly={s !== "default" && s !== "selected"} />
            </div>
          ))}
        </div>
      </Block>

      <Block title="Palette cells">
        <div className="flex flex-wrap items-center gap-4">
          {cellStates.map((s) => (
            <div key={s} className="flex flex-col items-center gap-2">
              <PaletteCell number={12} state={s} />
              <span className="text-caption text-muted-foreground">{s}</span>
            </div>
          ))}
          <div className="flex flex-col items-center gap-2">
            <PaletteCell number={12} state="unanswered" current />
            <span className="text-caption text-muted-foreground">current</span>
          </div>
        </div>
      </Block>

      <Block title="Timer">
        <div className="flex flex-wrap gap-3">
          <Timer deadline={now + 4360_000} />
          <Timer deadline={now + 598_000} />
          <Timer deadline={now + 107_000} />
        </div>
      </Block>

      <Block title="Badges">
        <div className="flex flex-wrap gap-2">
          {(["pending", "approved", "rejected", "suspended", "expired"] as const).map((s) => <StatusBadge key={s} status={s} />)}
        </div>
        <div className="flex flex-wrap gap-2">
          {(["safe", "borderline", "below"] as const).map((b) => <PredictorBadge key={b} band={b} />)}
          {(["open", "under_review", "fixed", "no_change"] as const).map((s) => <FlagStatusBadge key={s} status={s} />)}
        </div>
        <div className="flex flex-wrap gap-4">
          {(["easy", "medium", "hard"] as const).map((d) => <DifficultyDots key={d} level={d} />)}
          <DeltaChip value={16} /> <DeltaChip value={-4} /> <DeltaChip value={0} />
        </div>
      </Block>

      <Block title="Stat cards">
        <div className="grid gap-3 sm:grid-cols-2">
          <StatCard label="Average mock" value={232} suffix="/ 360" delta={12} />
          <StatCard label="Questions answered" value="1,284" hint="Across all practice" />
        </div>
      </Block>

      <Block title="Alerts and empty state">
        <div className="flex flex-col gap-3">
          <InlineAlert tone="info" title="Mock Exam 3 unlocks on 20 December">Take Mock Exam 2 first so you can compare.</InlineAlert>
          <InlineAlert tone="success" title="Payment approved">You can now log in.</InlineAlert>
          <InlineAlert tone="warning" title="Access ends in 7 days">Renew to keep your progress.</InlineAlert>
          <InlineAlert tone="danger" title="We couldn't verify your payment">The transaction ID doesn&apos;t match the screenshot.</InlineAlert>
          <EmptyState icon={ClipboardList} title="No attempts yet" description="Take your first mock to see your score here." action={<Button>Start a mock</Button>} />
        </div>
      </Block>

      <Block title="Loading skeleton">
        <div className="flex flex-col gap-2 rounded-lg border bg-card p-4">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-14 w-full" />
        </div>
      </Block>

      <Block title="Charts">
        <Card>
          <TrendChart
            data={[{ l: "#1", total: 204, maths: 96, english: 108 }, { l: "#2", total: 228, maths: 112, english: 116 }, { l: "#3", total: 240, maths: 116, english: 124 }]}
            xKey="l"
            series={[{ key: "total", label: "Total", color: 1 }, { key: "maths", label: "Maths", color: 3 }, { key: "english", label: "English", color: 2 }]}
            reference={{ value: 212, label: "Cut-off 212" }}
            height={200}
            summary="Sample trend"
          />
          <BarsChart
            data={[{ t: "Algebra", acc: 72 }, { t: "Geometry", acc: 54 }, { t: "Reading", acc: 81 }]}
            xKey="t"
            series={[{ key: "acc", label: "Accuracy", color: 1 }]}
            horizontal
            height={160}
            categoryWidth={80}
            summary="Sample bars"
          />
        </Card>
      </Block>

      <Block title="Toasts">
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => toast.success("Answer saved")}>Success toast</Button>
          <Button variant="secondary" onClick={() => toast.error("We couldn't save that", { description: "Check your connection and try again." })}>Error toast</Button>
        </div>
      </Block>
    </div>
  );
}

function Foundations() {
  return (
    <div className="flex flex-col gap-8">
      <Block title="Semantic colours">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {semantic.map((t) => (
            <div key={t} className="flex items-center gap-2">
              <span className="size-8 shrink-0 rounded-sm border" style={{ background: `var(--${t})` }} aria-hidden />
              <span className="text-caption">{t}</span>
            </div>
          ))}
        </div>
      </Block>
      <Block title="Primitive scales (charts only)">
        {Object.entries(scales).map(([name, steps]) => (
          <div key={name} className="flex flex-col gap-1">
            <span className="text-caption text-muted-foreground">{name}</span>
            <div className="flex overflow-hidden rounded-sm border">
              {steps.map((s) => (
                <span key={s} title={`${name}-${s}`} className="h-8 flex-1" style={{ background: `var(--color-${name}-${s})` }} />
              ))}
            </div>
          </div>
        ))}
      </Block>
      <Block title="Type scale">
        <div className="flex flex-col gap-3">
          {typeTokens.map(([cls, sample]) => (
            <div key={cls} className="flex flex-col">
              <span className="text-caption text-info">{cls}</span>
              <span className={cn(cls, "truncate", cls === "text-overline" && "uppercase")}>{sample}</span>
            </div>
          ))}
        </div>
      </Block>
      <Block title="Radius and elevation">
        <div className="flex flex-wrap gap-4">
          {["rounded-xs", "rounded-sm", "rounded-md", "rounded-lg", "rounded-xl", "rounded-full"].map((r) => (
            <div key={r} className="flex flex-col items-center gap-1">
              <span className={cn("size-14 border-2 border-primary bg-secondary", r)} />
              <span className="text-caption text-muted-foreground">{r}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-4">
          {["shadow-sm", "shadow-md", "shadow-lg"].map((s) => (
            <div key={s} className={cn("grid h-16 w-32 place-items-center rounded-lg bg-card text-caption", s)}>{s}</div>
          ))}
        </div>
      </Block>
    </div>
  );
}

/** Renders the same content twice: forced light and forced dark (rule R16). */
export function DesignCatalogue() {
  const [tab, setTab] = useState("components");
  const content = tab === "components" ? <Components /> : <Foundations />;
  return (
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList>
        <TabsTrigger value="components">Components</TabsTrigger>
        <TabsTrigger value="foundations">Foundations</TabsTrigger>
      </TabsList>
      <TabsContent value={tab} className="mt-4">
        <div className="grid gap-6 xl:grid-cols-2">
          <div className="light rounded-xl border bg-background p-4 text-foreground md:p-6">
            <p className="mb-6 text-h4">Light</p>
            {content}
          </div>
          <div className="dark rounded-xl border bg-background p-4 text-foreground md:p-6">
            <p className="mb-6 text-h4">Dark</p>
            {content}
          </div>
        </div>
      </TabsContent>
    </Tabs>
  );
}
