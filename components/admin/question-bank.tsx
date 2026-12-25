"use client";

import { Archive, BookOpenCheck, Eye, EyeOff, Flag, Plus, Upload } from "lucide-react";
import Link from "@/components/link";
import { useState } from "react";
import { toast } from "sonner";

import { DifficultyDots } from "@/components/product/badges";
import { EmptyState } from "@/components/product/feedback";
import { MathText } from "@/components/product/math-text";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { setQuestionStatus } from "@/lib/actions/admin";
import { useAction, useSynced } from "@/lib/hooks/use-action";
import type { Question, QuestionStatus, Topic } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AdminTable, MobileCard, MobileList, THead, Td, Th, Tr } from "./table";
import { BulkBar, FilterSelect, SearchInput, Toolbar } from "./toolbar";

const PAGE = 100;
type Row = { question: Question; topic: Topic; usedIn: number };

export function QuestionStatusBadge({ status }: { status: QuestionStatus }) {
  if (status === "published") return <Badge tone="success" size="sm"><Eye aria-hidden /> Published</Badge>;
  if (status === "draft") return <Badge tone="neutral" size="sm"><EyeOff aria-hidden /> Draft</Badge>;
  return <Badge tone="outline" size="sm"><Archive aria-hidden /> Archived</Badge>;
}

export function QuestionBank({ rows: initial, topics, initialTopic }: { rows: Row[]; topics: Topic[]; initialTopic?: string }) {
  const [rows, setRows] = useSynced(initial);
  const { pending, run } = useAction();
  const [shown, setShown] = useState(PAGE);
  const [q, setQ] = useState("");
  const [subject, setSubject] = useState("all");
  const [topic, setTopic] = useState(initialTopic ?? "all");
  const [difficulty, setDifficulty] = useState("all");
  const [status, setStatus] = useState("all");
  const [flags, setFlags] = useState("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const visible = rows.filter(({ question: x }) => {
    const text = q.trim().toLowerCase();
    return (
      (!text || x.stem.toLowerCase().includes(text) || x.code.toLowerCase().includes(text)) &&
      (subject === "all" || x.subject === subject) &&
      (topic === "all" || x.topicId === topic) &&
      (difficulty === "all" || x.difficulty === difficulty) &&
      (status === "all" || x.status === status) &&
      (flags === "all" || (flags === "yes" ? x.openFlags > 0 : x.openFlags === 0))
    );
  });
  const active = !!q || [subject, topic, difficulty, status, flags].some((v) => v !== "all");
  const clear = () => { setQ(""); setSubject("all"); setTopic("all"); setDifficulty("all"); setStatus("all"); setFlags("all"); };
  const allChecked = visible.length > 0 && visible.every((r) => selected.has(r.question.id));
  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const bulk = (s: QuestionStatus) => run(() => setQuestionStatus([...selected], s), () => {
    setRows((rs) => rs.map((r) => (selected.has(r.question.id) ? { ...r, question: { ...r.question, status: s } } : r)));
    toast.success(`${selected.size} question${selected.size === 1 ? "" : "s"} ${s === "published" ? "published" : s === "draft" ? "moved to draft" : "archived"}`);
    setSelected(new Set());
  });

  const topicOptions = topics.filter((t) => subject === "all" || t.subject === subject).map((t) => ({ value: t.id, label: t.name }));

  return (
    <div className="flex flex-col gap-4">
      <Toolbar onClear={clear} active={active}>
        <SearchInput value={q} onChange={setQ} placeholder="Search stem or ID" label="Search questions" />
        <FilterSelect label="Subject" value={subject} onChange={(v) => { setSubject(v); setTopic("all"); }} options={[{ value: "maths", label: "Maths" }, { value: "english", label: "English" }]} className="md:w-40" />
        <FilterSelect label="Topic" value={topic} onChange={setTopic} options={topicOptions} />
        <FilterSelect label="Difficulty" value={difficulty} onChange={setDifficulty} options={["easy", "medium", "hard"].map((d) => ({ value: d, label: d[0].toUpperCase() + d.slice(1) }))} className="md:w-40" />
        <FilterSelect label="Status" value={status} onChange={setStatus} options={["published", "draft", "archived"].map((d) => ({ value: d, label: d[0].toUpperCase() + d.slice(1) }))} className="md:w-40" />
        <FilterSelect label="Open flags" value={flags} onChange={setFlags} options={[{ value: "yes", label: "Has open flags" }, { value: "no", label: "No open flags" }]} className="md:w-44" />
      </Toolbar>

      <p className="tabular text-body-sm text-muted-foreground" aria-live="polite">{visible.length} of {rows.length} questions</p>

      {visible.length === 0 ? (
        <EmptyState icon={BookOpenCheck} title="No questions match" description="Try fewer filters, or add a question." action={<Button asChild><Link href="/admin/questions/new"><Plus /> New question</Link></Button>} />
      ) : (
        <>
          <AdminTable label="Questions">
            <THead>
              <tr>
                <Th className="w-10">
                  <Checkbox aria-label="Select all" checked={allChecked} onCheckedChange={(c) => setSelected(c ? new Set(visible.map((r) => r.question.id)) : new Set())} />
                </Th>
                <Th>ID</Th>
                <Th className="min-w-80">Question</Th>
                <Th>Topic</Th>
                <Th>Difficulty</Th>
                <Th numeric>% correct</Th>
                <Th numeric>Answered</Th>
                <Th numeric>Flags</Th>
                <Th>Status</Th>
              </tr>
            </THead>
            <tbody>
              {visible.slice(0, shown).map(({ question: x, topic: t }) => (
                <Tr key={x.id} selected={selected.has(x.id)}>
                  <Td><Checkbox aria-label={`Select ${x.code}`} checked={selected.has(x.id)} onCheckedChange={() => toggle(x.id)} /></Td>
                  <Td className="text-caption font-bold whitespace-nowrap text-muted-foreground">{x.code}</Td>
                  <Td>
                    <Link href={`/admin/questions/${x.id}`} className="line-clamp-1 max-w-120 rounded-xs hover:underline">
                      <MathText>{x.stem}</MathText>
                    </Link>
                  </Td>
                  <Td className="whitespace-nowrap">{t.name}</Td>
                  <Td><DifficultyDots level={x.difficulty} /></Td>
                  <Td numeric className={cn(x.timesAnswered > 0 && x.percentCorrect < 25 && "font-bold text-danger")}>{x.timesAnswered ? `${x.percentCorrect}%` : "—"}</Td>
                  <Td numeric>{x.timesAnswered}</Td>
                  <Td numeric>
                    {x.openFlags > 0 ? (
                      <span className="inline-flex items-center gap-1 font-bold text-warning"><Flag className="size-3.5" aria-hidden /> {x.openFlags}</span>
                    ) : (
                      <span className="text-muted-foreground">0</span>
                    )}
                  </Td>
                  <Td><QuestionStatusBadge status={x.status} /></Td>
                </Tr>
              ))}
            </tbody>
          </AdminTable>
          <MobileList>
            {visible.slice(0, shown).map(({ question: x, topic: t }) => (
              <MobileCard key={x.id}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-caption font-bold text-muted-foreground">{x.code} · {t.name}</span>
                  <QuestionStatusBadge status={x.status} />
                </div>
                <Link href={`/admin/questions/${x.id}`} className="line-clamp-2 text-body-sm"><MathText>{x.stem}</MathText></Link>
                <div className="flex items-center gap-3">
                  <DifficultyDots level={x.difficulty} />
                  <span className="tabular text-caption text-muted-foreground">{x.timesAnswered ? `${x.percentCorrect}% correct` : "Not answered yet"}</span>
                  {x.openFlags > 0 && <span className="inline-flex items-center gap-1 text-caption font-bold text-warning"><Flag className="size-3.5" aria-hidden /> {x.openFlags}</span>}
                </div>
              </MobileCard>
            ))}
          </MobileList>
          {visible.length > shown && <Button variant="secondary" className="self-center" onClick={() => setShown((n) => n + PAGE)}>Show more ({visible.length - shown} left)</Button>}
        </>
      )}

      <BulkBar count={selected.size} onClear={() => setSelected(new Set())}>
        <Button size="sm" loading={pending} onClick={() => bulk("published")}><Eye /> Publish</Button>
        <Button variant="secondary" size="sm" disabled={pending} onClick={() => bulk("draft")}><EyeOff /> Unpublish</Button>
        <Button variant="ghost" size="sm" disabled={pending} onClick={() => bulk("archived")}><Archive /> Archive</Button>
      </BulkBar>
    </div>
  );
}

export function QuestionBankActions() {
  return (
    <>
      <Button asChild variant="secondary"><Link href="/admin/questions/import"><Upload /> Bulk upload</Link></Button>
      <Button asChild><Link href="/admin/questions/new"><Plus /> New question</Link></Button>
    </>
  );
}
