"use client";

import { ArrowDown, ArrowUp, Eye, Flag, Plus, Save, Search, Trash2, TriangleAlert, Wand2, X } from "lucide-react";
import Link from "@/components/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { DifficultyDots } from "@/components/product/badges";
import { InlineAlert } from "@/components/product/feedback";
import { Field } from "@/components/product/field";
import { MathText } from "@/components/product/math-text";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { saveTest } from "@/lib/actions/admin";
import { useAction } from "@/lib/hooks/use-action";
import type { Question, SubjectKey, Test, TestType, Topic } from "@/lib/types";
import { cn } from "@/lib/utils";

const SECTIONS: { key: SubjectKey; label: string }[] = [
  { key: "maths", label: "Maths" },
  { key: "english", label: "English" },
];

export function TestBuilder({ test, questions: initial, bank, topics }: { test: Test; questions: Question[]; bank: Question[]; topics: Topic[] }) {
  const isNew = test.id === "new";
  const router = useRouter();
  const { pending, run } = useAction();
  const [name, setName] = useState(test.name);
  const [description, setDescription] = useState(test.description);
  const [type, setType] = useState<TestType>(test.type);
  const [minutes, setMinutes] = useState(test.durationSeconds ? String(Math.round(test.durationSeconds / 60)) : "");
  const [marks, setMarks] = useState({ correct: String(test.marksCorrect), wrong: String(test.marksWrong), skipped: String(test.marksSkipped) });
  const [status, setStatus] = useState(test.status);
  const [visibleFrom, setVisibleFrom] = useState(test.visibleFrom ? new Date(test.visibleFrom).toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" }) : "");
  const [items, setItems] = useState<Question[]>(initial);
  const [adding, setAdding] = useState<SubjectKey | null>(null);
  const [autoOpen, setAutoOpen] = useState(false);

  const topicName = (id: string) => topics.find((t) => t.id === id)?.name ?? "";
  const bySection = (k: SubjectKey) => items.filter((q) => q.subject === k);
  const problems = items.filter((q) => q.status !== "published" || q.openFlags > 0);

  const move = (id: string, dir: -1 | 1) =>
    setItems((list) => {
      const i = list.findIndex((q) => q.id === id);
      let j = i + dir;
      while (list[j] && list[j].subject !== list[i].subject) j += dir;
      if (!list[j]) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const remove = (id: string) => setItems((l) => l.filter((q) => q.id !== id));
  const add = (q: Question) => {
    setItems((l) => {
      const lastOfSection = l.map((x) => x.subject).lastIndexOf(q.subject);
      const next = [...l];
      next.splice(lastOfSection + 1, 0, q);
      return next;
    });
    toast(`Added ${q.code}`);
  };

  const num = (s: string) => (s.trim() === "" ? NaN : Number(s));
  const save = () =>
    run(() => saveTest({
      id: isNew ? undefined : test.id, name, description, type, minutes: num(minutes), correct: num(marks.correct), wrong: num(marks.wrong), skipped: num(marks.skipped),
      status, visibleFrom: visibleFrom || null, questionIds: [...bySection("maths"), ...bySection("english")].map((q) => q.id),
    }), ({ id }) => {
      toast.success(`Saved ${name}`, { description: status === "published" ? "Students can see it." : "Saved as a draft." });
      if (isNew) router.push(`/admin/tests/${id}`);
    });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-overline text-muted-foreground uppercase">Test builder</p>
          <h1 className="text-h1-m md:text-h1">{name || "Untitled test"}</h1>
          <p className="tabular text-body text-muted-foreground">
            {items.length} questions · {bySection("maths").length} Maths + {bySection("english").length} English · max {items.length * Number(marks.correct || 0)} marks
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {!isNew && test.status === "published" && test.type !== "topical" && <Button asChild variant="secondary"><Link href={test.type === "mock" ? `/app/mocks/${test.id}` : "/app/drills"}><Eye /> View as student</Link></Button>}
          <Button loading={pending} onClick={save}><Save /> Save test</Button>
        </div>
      </div>

      {problems.length > 0 && (
        <InlineAlert tone="warning" title={`${problems.length} question${problems.length === 1 ? "" : "s"} need checking before you publish`}>
          {problems.filter((q) => q.status !== "published").length} unpublished, {problems.filter((q) => q.openFlags > 0).length} with open reports. They&apos;re marked below.
        </InlineAlert>
      )}

      <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <Card className="gap-5 self-start xl:sticky xl:top-24">
          <h2 className="text-h4">Settings</h2>
          <Field id="t-name" label="Name" required>
            <Input id="t-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field id="t-description" label="Description" helper="Optional. Shown to students before they start.">
            <Textarea id="t-description" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <Field id="t-type" label="Type">
            <Select value={type} onValueChange={(v) => setType(v as TestType)}>
              <SelectTrigger id="t-type" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="mock">Mock exam</SelectItem>
                <SelectItem value="speed">Speed drill</SelectItem>
                {type === "topical" && <SelectItem value="topical">Topic set</SelectItem>}
              </SelectContent>
            </Select>
          </Field>
          <Field id="t-duration" label="Duration" helper={type === "mock" ? "IBA pattern: 165 minutes, one shared timer." : "Minutes."}>
            <Input id="t-duration" type="number" inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
          </Field>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-body-sm font-semibold">Marks per question</legend>
            <div className="grid grid-cols-3 gap-3">
              {(["correct", "wrong", "skipped"] as const).map((k) => (
                <label key={k} className="flex flex-col gap-1 text-caption text-muted-foreground capitalize">
                  {k}
                  <Input type="number" inputMode="numeric" value={marks[k]} onChange={(e) => setMarks((m) => ({ ...m, [k]: e.target.value }))} aria-label={`Marks for ${k}`} />
                </label>
              ))}
            </div>
            <p className="text-caption text-muted-foreground">Default matches IBA: +4 / 0 / 0, no negative marking.</p>
          </fieldset>
          <div className="grid grid-cols-2 gap-3">
            <Field id="t-status" label="Status">
              <Select value={status} onValueChange={(v) => setStatus(v as Test["status"])}>
                <SelectTrigger id="t-status" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field id="t-visible" label="Visible from">
              <Input id="t-visible" type="date" value={visibleFrom} onChange={(e) => setVisibleFrom(e.target.value)} />
            </Field>
          </div>
          <Button variant="secondary" onClick={() => setAutoOpen(true)}><Wand2 /> Auto-fill by rules</Button>
        </Card>

        <div className="flex flex-col gap-6">
          {SECTIONS.map((s) => {
            const list = bySection(s.key);
            return (
              <section key={s.key} aria-labelledby={`sec-${s.key}`} className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <h2 id={`sec-${s.key}`} className="text-h3-m md:text-h3">
                    {s.label} <span className="tabular text-body text-muted-foreground">({list.length})</span>
                  </h2>
                  <Button variant="secondary" size="sm" onClick={() => setAdding(s.key)}><Plus /> Add questions</Button>
                </div>
                <ol className="flex flex-col divide-y rounded-lg border bg-card">
                  {list.map((q, i) => {
                    const pos = s.key === "maths" ? i : bySection("maths").length + i;
                    const bad = q.status !== "published" || q.openFlags > 0;
                    return (
                      <li key={q.id} className={cn("flex items-center gap-3 px-3 py-2 md:px-4", bad && "bg-warning-soft")}>
                        <span className="tabular w-8 shrink-0 text-right text-caption font-bold text-muted-foreground">{pos + 1}</span>
                        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <MathText className="line-clamp-1 text-body-sm">{q.stem}</MathText>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-muted-foreground">
                            <span className="font-bold">{q.code}</span>
                            <span>{topicName(q.topicId)}</span>
                            <DifficultyDots level={q.difficulty} />
                            {q.status !== "published" && <Badge tone="warning" size="sm"><TriangleAlert aria-hidden /> {q.status}</Badge>}
                            {q.openFlags > 0 && <Badge tone="warning" size="sm"><Flag aria-hidden /> {q.openFlags} open</Badge>}
                          </div>
                        </div>
                        <div className="flex shrink-0">
                          <Button variant="ghost" size="icon-sm" aria-label={`Move ${q.code} up`} disabled={i === 0} onClick={() => move(q.id, -1)}><ArrowUp /></Button>
                          <Button variant="ghost" size="icon-sm" aria-label={`Move ${q.code} down`} disabled={i === list.length - 1} onClick={() => move(q.id, 1)}><ArrowDown /></Button>
                          <Button variant="ghost" size="icon-sm" aria-label={`Remove ${q.code}`} onClick={() => remove(q.id)} className="text-danger"><Trash2 /></Button>
                        </div>
                      </li>
                    );
                  })}
                  {list.length === 0 && <li className="px-4 py-8 text-center text-body-sm text-muted-foreground">No {s.label} questions yet.</li>}
                </ol>
              </section>
            );
          })}
        </div>
      </div>

      <AddQuestionsSheet section={adding} bank={bank} topics={topics} usedIds={new Set(items.map((q) => q.id))} onAdd={add} onClose={() => setAdding(null)} />
      <AutoFillSheet open={autoOpen} topics={topics} bank={bank} onFill={setItems} onClose={() => setAutoOpen(false)} />
    </div>
  );
}

function AddQuestionsSheet({ section, bank, topics, usedIds, onAdd, onClose }: { section: SubjectKey | null; bank: Question[]; topics: Topic[]; usedIds: Set<string>; onAdd: (q: Question) => void; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState("all");
  const results = useMemo(
    () =>
      bank
        .filter((x) => x.subject === section && x.status !== "archived")
        .filter((x) => topic === "all" || x.topicId === topic)
        .filter((x) => !q.trim() || x.stem.toLowerCase().includes(q.toLowerCase()) || x.code.toLowerCase().includes(q.toLowerCase()))
        .slice(0, 60),
    [bank, section, topic, q],
  );
  return (
    <Sheet open={!!section} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Add {section === "maths" ? "Maths" : "English"} questions</SheetTitle>
          <SheetDescription>Search the bank. Questions already in this test are marked.</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-3 border-b px-4 pb-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input aria-label="Search the bank" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search stem or ID" className="pl-9" />
          </div>
          <Select value={topic} onValueChange={setTopic}>
            <SelectTrigger aria-label="Topic" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All topics</SelectItem>
              {topics.filter((t) => t.subject === section).map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <ul className="flex-1 divide-y overflow-y-auto">
          {results.map((x) => {
            const used = usedIds.has(x.id);
            return (
              <li key={x.id} className="flex items-center gap-3 px-4 py-3">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <MathText className="line-clamp-2 text-body-sm">{x.stem}</MathText>
                  <div className="flex items-center gap-3 text-caption text-muted-foreground">
                    <span className="font-bold">{x.code}</span>
                    <DifficultyDots level={x.difficulty} />
                    <span className="tabular">{x.timesAnswered ? `${x.percentCorrect}% correct` : "Not answered yet"}</span>
                    {x.status !== "published" && <Badge tone="warning" size="sm">{x.status}</Badge>}
                  </div>
                </div>
                {used ? (
                  <Badge tone="outline" size="sm">In test</Badge>
                ) : (
                  <Button variant="secondary" size="sm" onClick={() => onAdd(x)} aria-label={`Add ${x.code}`}><Plus /> Add</Button>
                )}
              </li>
            );
          })}
          {results.length === 0 && <li className="px-4 py-10 text-center text-body-sm text-muted-foreground">No questions match.</li>}
        </ul>
      </SheetContent>
    </Sheet>
  );
}

const shuffle = <T,>(xs: T[]) => xs.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);

function AutoFillSheet({ open, topics, bank, onFill, onClose }: { open: boolean; topics: Topic[]; bank: Question[]; onFill: (q: Question[]) => void; onClose: () => void }) {
  const ready = (topicId: string) => bank.filter((q) => q.topicId === topicId && q.status === "published" && q.openFlags === 0);
  // Start with every topic that has questions, a few from each.
  const [rules, setRules] = useState(() => topics.filter((t) => ready(t.id).length).map((t, id) => ({ id, topic: t.id, count: String(Math.min(ready(t.id).length, t.subject === "maths" ? 3 : 11)) })));
  const [mix, setMix] = useState({ easy: "30", medium: "50", hard: "20" });
  const total = rules.reduce((s, r) => s + (Number(r.count) || 0), 0);
  const fill = () => {
    const used = new Set<string>();
    const picked: Question[] = [];
    let missing = 0;
    for (const r of rules) {
      const want = Math.max(0, Math.floor(Number(r.count) || 0));
      const pool = shuffle(ready(r.topic).filter((q) => !used.has(q.id)));
      const share = Object.values(mix).reduce((n, v) => n + (Number(v) || 0), 0) || 1;
      const chosen = (["easy", "medium", "hard"] as const).flatMap((d) => pool.filter((q) => q.difficulty === d).slice(0, Math.floor((want * (Number(mix[d]) || 0)) / share)));
      // Top up with whatever else the topic has, so a thin difficulty doesn't leave the test short.
      const rest = pool.filter((q) => !chosen.includes(q)).slice(0, want - chosen.length);
      // Questions that share a passage stay together.
      const all = [...chosen, ...rest].sort((a, b) => (a.passageId ?? "").localeCompare(b.passageId ?? ""));
      all.forEach((q) => used.add(q.id));
      picked.push(...all);
      missing += want - all.length;
    }
    onFill([...picked.filter((q) => q.subject === "maths"), ...picked.filter((q) => q.subject === "english")]);
    onClose();
    if (missing) toast.warning(`Added ${picked.length} questions, ${missing} short`, { description: "The bank doesn't have enough published questions in some topics." });
    else toast.success(`Added ${picked.length} questions`, { description: "Save the test to keep them." });
  };
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Auto-fill by rules</SheetTitle>
          <SheetDescription>Pick how many questions to take from each topic. Only published questions with no open reports are used. This replaces the current list; you can reorder after.</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-5 px-4 pb-6">
          <ul className="flex flex-col gap-3">
            {rules.map((r) => (
              <li key={r.id} className="flex items-end gap-2">
                <div className="flex-1">
                  <Select value={r.topic} onValueChange={(v) => setRules((rs) => rs.map((x) => (x.id === r.id ? { ...x, topic: v } : x)))}>
                    <SelectTrigger aria-label="Topic" className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {topics.map((t) => <SelectItem key={t.id} value={t.id}>{t.subject === "maths" ? "Maths" : "English"} · {t.name} ({ready(t.id).length})</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <Input aria-label="Number of questions" type="number" inputMode="numeric" className="w-20" value={r.count} onChange={(e) => setRules((rs) => rs.map((x) => (x.id === r.id ? { ...x, count: e.target.value } : x)))} />
                <Button variant="ghost" size="icon" aria-label="Remove rule" onClick={() => setRules((rs) => rs.filter((x) => x.id !== r.id))}><X /></Button>
              </li>
            ))}
          </ul>
          <Button variant="ghost" size="sm" className="self-start" onClick={() => setRules((rs) => [...rs, { id: Date.now(), topic: topics[0].id, count: "5" }])}><Plus /> Add rule</Button>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-body-sm font-semibold">Difficulty mix (%)</legend>
            <div className="grid grid-cols-3 gap-3">
              {(["easy", "medium", "hard"] as const).map((k) => (
                <label key={k} className="flex flex-col gap-1 text-caption text-muted-foreground capitalize">
                  {k}
                  <Input type="number" inputMode="numeric" value={mix[k]} onChange={(e) => setMix((m) => ({ ...m, [k]: e.target.value }))} />
                </label>
              ))}
            </div>
          </fieldset>
          <p className="tabular text-body-sm font-semibold">{total} questions in total</p>
          <Button disabled={total === 0} onClick={fill}><Wand2 /> Fill test</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
