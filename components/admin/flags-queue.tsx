"use client";

import { CircleCheck, EyeOff, Flag, MessageSquareReply, Pencil, RefreshCw } from "lucide-react";
import { TimeAgo } from "@/components/product/time-ago";
import Link from "@/components/link";
import { useState } from "react";
import { toast } from "sonner";

import { FlagStatusBadge } from "@/components/product/badges";
import { EmptyState } from "@/components/product/feedback";
import { Field } from "@/components/product/field";
import { MathText } from "@/components/product/math-text";
import { flagReasons } from "@/components/product/report-question-dialog";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { rescoreQuestion, resolveFlags, unpublishFlagged } from "@/lib/actions/admin";
import { useAction, useSynced } from "@/lib/hooks/use-action";
import type { FlagStatus, OptionKey, Question, QuestionFlag } from "@/lib/types";
import { cn } from "@/lib/utils";

type Group = {
  question: Question;
  flags: (QuestionFlag & { student: string })[];
  distribution: { key: OptionKey; pct: number }[];
  status: FlagStatus;
};

const reasonLabel = Object.fromEntries(flagReasons.map((r) => [r.value, r.label]));

export function FlagsQueue({ groups: initial }: { groups: Group[] }) {
  const [groups, setGroups] = useSynced(initial);
  const { pending, run } = useAction();
  const [tab, setTab] = useState<"open" | "resolved">("open");
  const [replyFor, setReplyFor] = useState<Group | null>(null);
  const [rescoreFor, setRescoreFor] = useState<Group | null>(null);

  const isOpen = (g: Group) => g.status === "open" || g.status === "under_review";
  const visible = groups.filter((g) => (tab === "open" ? isOpen(g) : !isOpen(g)));
  const setStatus = (qid: string, status: FlagStatus, reply?: string) =>
    setGroups((gs) => gs.map((g) => (g.question.id === qid ? { ...g, status, flags: g.flags.map((f) => ({ ...f, status, adminReply: reply ?? f.adminReply })) } : g)));

  return (
    <div className="flex flex-col gap-4">
      <Tabs value={tab} onValueChange={(v) => setTab(v as "open" | "resolved")}>
        <TabsList className="h-11">
          <TabsTrigger value="open" className="h-9 px-4">Needs review <span className="tabular ml-1 rounded-full bg-muted px-1.5 text-caption">{groups.filter(isOpen).length}</span></TabsTrigger>
          <TabsTrigger value="resolved" className="h-9 px-4">Resolved <span className="tabular ml-1 rounded-full bg-muted px-1.5 text-caption">{groups.filter((g) => !isOpen(g)).length}</span></TabsTrigger>
        </TabsList>
      </Tabs>

      {visible.length === 0 ? (
        <EmptyState icon={Flag} title={tab === "open" ? "No reports waiting" : "Nothing resolved yet"} description={tab === "open" ? "When students report a question it shows up here." : undefined} />
      ) : (
        <ul className="flex flex-col gap-4">
          {visible.map((g) => {
            const q = g.question;
            const suspicious = g.distribution.some((d) => d.key !== q.correctOption && d.pct > q.percentCorrect);
            return (
              <li key={q.id}>
                <Card className="gap-5">
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-caption font-bold text-muted-foreground">{q.code}</span>
                        <FlagStatusBadge status={g.status} />
                        <Badge tone="neutral" size="sm"><Flag aria-hidden /> {g.flags.length} report{g.flags.length === 1 ? "" : "s"}</Badge>
                        {suspicious && <Badge tone="warning" size="sm">A wrong option is more popular than the key</Badge>}
                      </div>
                      <MathText as="p" className="text-question-m md:text-question">{q.stem}</MathText>
                    </div>
                    {isOpen(g) && (
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <Button asChild size="sm"><Link href={`/admin/questions/${q.id}`}><Pencil /> Fix question</Link></Button>
                        <Button variant="secondary" size="sm" onClick={() => setReplyFor(g)}><MessageSquareReply /> No change needed</Button>
                        <Button variant="ghost" size="sm" disabled={pending || q.status !== "published"} onClick={() => run(() => unpublishFlagged(q.id), () => { setStatus(q.id, "under_review"); toast(`${q.code} unpublished`, { description: "It's hidden from new attempts until you publish it again." }); })}><EyeOff /> {q.status === "published" ? "Unpublish" : "Unpublished"}</Button>
                      </div>
                    )}
                  </div>

                  <div className="grid gap-6 lg:grid-cols-2">
                    <div className="flex flex-col gap-2">
                      <p className="text-overline text-muted-foreground uppercase">What students chose</p>
                      <ul className="flex flex-col gap-2">
                        {q.options.map((o) => {
                          const pct = g.distribution.find((d) => d.key === o.key)?.pct ?? 0;
                          const correct = o.key === q.correctOption;
                          return (
                            <li key={o.key} className="flex items-center gap-3">
                              <span className={cn("grid size-7 shrink-0 place-items-center rounded-sm text-body-sm font-bold", correct ? "bg-success text-white dark:text-neutral-900" : "border-[1.5px] border-neutral-300 text-muted-foreground dark:border-neutral-600")}>{o.key}</span>
                              <div className="flex min-w-0 flex-1 flex-col gap-1">
                                <div className="flex items-center justify-between gap-2 text-body-sm">
                                  <MathText className="truncate">{o.text}</MathText>
                                  <span className="tabular shrink-0 font-bold">{pct}%</span>
                                </div>
                                <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                                  <div className={cn("h-full rounded-full", correct ? "bg-success" : "bg-chart-5")} style={{ width: `${pct}%` }} />
                                </div>
                              </div>
                              {correct && <span className="flex items-center gap-1 text-caption font-bold text-success"><CircleCheck className="size-4" aria-hidden /> Key</span>}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                    <div className="flex flex-col gap-2">
                      <p className="text-overline text-muted-foreground uppercase">Reports</p>
                      <ul className="flex flex-col divide-y rounded-md border">
                        {g.flags.map((f) => (
                          <li key={f.id} className="flex flex-col gap-1 px-3 py-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-body-sm font-semibold">{reasonLabel[f.reason]}</p>
                              <p className="text-caption text-muted-foreground">{f.student} · <TimeAgo iso={f.createdAt} /></p>
                            </div>
                            {f.comment && <p className="text-body-sm">“{f.comment}”</p>}
                            {f.suggestedOption && <p className="text-caption text-muted-foreground">Suggests option <span className="font-bold text-foreground">{f.suggestedOption}</span></p>}
                            {f.adminReply && <p className="text-caption text-info">Reply: {f.adminReply}</p>}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 rounded-md bg-muted p-3 md:flex-row md:items-center md:justify-between">
                    <p className="text-body-sm text-muted-foreground">Changed the answer key? Re-score every attempt that included {q.code}. Affected students are notified.</p>
                    <Button variant="secondary" size="sm" onClick={() => setRescoreFor(g)}><RefreshCw /> Re-score attempts</Button>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <ReplyDialog
        group={replyFor}
        onClose={() => setReplyFor(null)}
        busy={pending}
        onSend={(reply) => {
          const { question, flags } = replyFor!;
          const students = new Set(flags.map((f) => f.userId)).size;
          run(() => resolveFlags(question.id, "no_change", reply), () => {
            setStatus(question.id, "no_change", reply);
            toast.success(`Replied to ${students} student${students === 1 ? "" : "s"}`);
            setReplyFor(null);
          });
        }}
      />

      <Dialog open={!!rescoreFor} onOpenChange={(o) => !o && setRescoreFor(null)}>
        <DialogContent className="sm:max-w-120">
          <DialogHeader>
            <DialogTitle>Re-score attempts that include {rescoreFor?.question.code}?</DialogTitle>
            <DialogDescription>
              Every finished attempt with this question is marked again using the current answer key ({rescoreFor?.question.correctOption}). Students whose score changes get a notification, and the open reports are closed as fixed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setRescoreFor(null)}>Cancel</Button>
            <Button
              loading={pending}
              onClick={() => {
                const { question, status } = rescoreFor!;
                const reply = "We corrected this question and re-scored every attempt that included it. Thank you for reporting it.";
                run(async () => {
                  const scored = await rescoreQuestion(question.id);
                  if (!scored.ok || (status !== "open" && status !== "under_review")) return scored;
                  const closed = await resolveFlags(question.id, "fixed", reply);
                  return closed.ok ? scored : closed;
                }, ({ attempts, changed }) => {
                  setStatus(question.id, "fixed", reply);
                  toast.success(`Re-scored ${question.code}`, { description: `${attempts} attempt${attempts === 1 ? "" : "s"} checked, ${changed} score${changed === 1 ? "" : "s"} changed.` });
                  setRescoreFor(null);
                });
              }}
            >
              Re-score attempts
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ReplyDialog({ group, busy, onClose, onSend }: { group: Group | null; busy: boolean; onClose: () => void; onSend: (reply: string) => void }) {
  const [reply, setReply] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [seen, setSeen] = useState(group?.question.id);
  if (seen !== group?.question.id) {
    setSeen(group?.question.id);
    setReply("");
  }
  return (
    <Dialog open={!!group} onOpenChange={(o) => { if (!o) { onClose(); setReply(""); setError(null); } }}>
      <DialogContent className="sm:max-w-120">
        <DialogHeader>
          <DialogTitle>Mark {group?.question.code} as no change needed</DialogTitle>
          <DialogDescription>Your reply is shown to every student who reported it, in My reports.</DialogDescription>
        </DialogHeader>
        <Field id="flag-reply" label="Reply to students" required error={error ?? undefined}>
          <Textarea id="flag-reply" rows={4} value={reply} onChange={(e) => { setReply(e.target.value); setError(null); }} placeholder="Explain why the answer is correct." aria-invalid={!!error || undefined} />
        </Field>
        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={busy} onClick={() => (reply.trim() ? onSend(reply.trim()) : setError("Write a short reply so students know why."))}>Send reply</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
