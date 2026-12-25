"use client";

import { ArrowDown, ArrowUp, Pencil, Plus } from "lucide-react";
import Link from "@/components/link";
import { useState } from "react";
import { toast } from "sonner";

import { Field } from "@/components/product/field";
import { Button } from "@/components/ui/button";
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
import { Textarea } from "@/components/ui/textarea";
import { saveTopic, swapTopics } from "@/lib/actions/admin";
import { useAction, useSynced } from "@/lib/hooks/use-action";
import type { SubjectKey, Topic } from "@/lib/types";

type Row = { topic: Topic; questions: number };

export function TopicsManager({ rows: initial }: { rows: Row[] }) {
  const [rows, setRows] = useSynced(initial);
  const { pending, run } = useAction();
  const [editing, setEditing] = useState<Topic | "new" | null>(null);

  /** Swaps places with the neighbour shown above or below, which may not be next to it in the full order. */
  const move = (a: Topic, b: Topic) =>
    run(() => swapTopics({ id: a.id, order: a.order }, { id: b.id, order: b.order }), () =>
      setRows((list) => list.map((r) => (r.topic.id === a.id ? { ...r, topic: { ...r.topic, order: b.order } } : r.topic.id === b.id ? { ...r, topic: { ...r.topic, order: a.order } } : r))));

  return (
    <div className="flex flex-col gap-8">
      <div className="flex justify-end">
        <Button onClick={() => setEditing("new")}><Plus /> Add topic</Button>
      </div>
      {(["maths", "english"] as SubjectKey[]).map((subject) => {
        const subjectRows = rows.filter((r) => r.topic.subject === subject).sort((a, b) => a.topic.order - b.topic.order);
        const areas = [...new Set(subjectRows.map((r) => r.topic.area))];
        return (
          <section key={subject} className="flex flex-col gap-4" aria-labelledby={`subj-${subject}`}>
            <h2 id={`subj-${subject}`} className="text-h2-m md:text-h2">
              {subject === "maths" ? "Maths" : "English"}{" "}
              <span className="tabular text-body text-muted-foreground">{subjectRows.reduce((s, r) => s + r.questions, 0)} questions</span>
            </h2>
            <div className="grid gap-4 lg:grid-cols-2">
              {areas.map((area) => {
                const list = subjectRows.filter((r) => r.topic.area === area);
                return (
                  <div key={area} className="flex flex-col rounded-lg border bg-card">
                    <p className="border-b bg-muted px-4 py-2.5 text-overline text-muted-foreground uppercase">{area}</p>
                    <ul className="divide-y">
                      {list.map(({ topic: t, questions }, i) => (
                        <li key={t.id} className="flex items-center gap-3 px-4 py-2.5">
                          <div className="flex min-w-0 flex-1 flex-col">
                            <p className="text-body-sm font-semibold">{t.name}</p>
                            <p className="truncate text-caption text-muted-foreground">{t.description}</p>
                          </div>
                          <Link href={`/admin/questions?topic=${t.id}`} className="tabular text-body-sm font-semibold text-info hover:underline">{questions}</Link>
                          <div className="flex">
                            <Button variant="ghost" size="icon-sm" aria-label={`Move ${t.name} up`} disabled={i === 0 || pending} onClick={() => move(t, list[i - 1].topic)}><ArrowUp /></Button>
                            <Button variant="ghost" size="icon-sm" aria-label={`Move ${t.name} down`} disabled={i === list.length - 1 || pending} onClick={() => move(t, list[i + 1].topic)}><ArrowDown /></Button>
                            <Button variant="ghost" size="icon-sm" aria-label={`Edit ${t.name}`} onClick={() => setEditing(t)}><Pencil /></Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      <TopicDialog
        topic={editing === "new" ? null : editing}
        open={editing !== null}
        areas={[...new Set(rows.map((r) => r.topic.area))]}
        onClose={() => setEditing(null)}
        busy={pending}
        onSave={(input) => run(() => saveTopic(input), ({ topic: t }) => {
          setRows((rs) => (rs.some((r) => r.topic.id === t.id) ? rs.map((r) => (r.topic.id === t.id ? { ...r, topic: { ...t, order: r.topic.order } } : r)) : [...rs, { topic: t, questions: 0 }]));
          setEditing(null);
          toast.success(`Saved ${t.name}`);
        })}
      />
    </div>
  );
}

function TopicDialog({ topic, open, areas, busy, onClose, onSave }: { busy: boolean; topic: Topic | null; open: boolean; areas: string[]; onClose: () => void; onSave: (t: { id?: string; subject: SubjectKey; area: string; name: string; description: string }) => void }) {
  const [subject, setSubject] = useState<SubjectKey>("maths");
  const [area, setArea] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [lastOpen, setLastOpen] = useState<string | null>(null);

  const key = open ? (topic?.id ?? "new") : null;
  if (key !== lastOpen) {
    setLastOpen(key);
    setSubject(topic?.subject ?? "maths");
    setArea(topic?.area ?? "");
    setName(topic?.name ?? "");
    setDescription(topic?.description ?? "");
    setError(null);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-120">
        <DialogHeader>
          <DialogTitle>{topic ? `Edit ${topic.name}` : "Add topic"}</DialogTitle>
          <DialogDescription>Topics drive filtering, practice and analytics.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Field id="topic-subject" label="Subject">
              <Select value={subject} onValueChange={(v) => setSubject(v as SubjectKey)}>
                <SelectTrigger id="topic-subject" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="maths">Maths</SelectItem>
                  <SelectItem value="english">English</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field id="topic-area" label="Area" helper={`e.g. ${areas.slice(0, 2).join(", ")}`}>
              <Input id="topic-area" value={area} onChange={(e) => setArea(e.target.value)} list="topic-areas" />
              <datalist id="topic-areas">{areas.map((a) => <option key={a} value={a} />)}</datalist>
            </Field>
          </div>
          <Field id="topic-name" label="Name" required error={error ?? undefined}>
            <Input id="topic-name" value={name} onChange={(e) => { setName(e.target.value); setError(null); }} aria-invalid={!!error || undefined} />
          </Field>
          <Field id="topic-desc" label="Description" helper="Shown to students on the topic card.">
            <Textarea id="topic-desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            loading={busy}
            onClick={() => {
              if (!name.trim()) return setError("Give the topic a name.");
              onSave({ id: topic?.id, subject, area: area.trim() || "Other", name: name.trim(), description });
            }}
          >
            Save topic
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
