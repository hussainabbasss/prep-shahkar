"use client";

import { ImageIcon, Inbox, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { TimeAgo } from "@/components/product/time-ago";
import { EmptyState } from "@/components/product/feedback";
import { Field } from "@/components/product/field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { answerFeedback } from "@/lib/actions/admin";
import { formatDateTime } from "@/lib/format";
import { useAction, useSynced } from "@/lib/hooks/use-action";
import type { Feedback, FeedbackStatus, Profile } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FilterSelect, Toolbar } from "./toolbar";

type Row = { feedback: Feedback; student: Profile };

const categoryLabel: Record<Feedback["category"], string> = { bug: "Bug", feature: "Feature request", content: "Content", payment: "Payment", other: "Other" };

export function FeedbackStatusBadge({ status }: { status: FeedbackStatus }) {
  if (status === "new") return <Badge tone="info" size="sm">New</Badge>;
  if (status === "in_progress") return <Badge tone="warning" size="sm">In progress</Badge>;
  return <Badge tone="success" size="sm">Resolved</Badge>;
}

export function FeedbackInbox({ rows: initial }: { rows: Row[] }) {
  const [rows, setRows] = useSynced(initial);
  const { pending, run } = useAction();
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [activeId, setActiveId] = useState<string | null>(initial.find((r) => r.feedback.status === "new")?.feedback.id ?? null);
  const [reply, setReply] = useState("");

  const visible = rows.filter((r) => (category === "all" || r.feedback.category === category) && (status === "all" || r.feedback.status === status));
  const active = rows.find((r) => r.feedback.id === activeId) ?? null;
  const update = (patch: Partial<Feedback>) => setRows((rs) => rs.map((r) => (r.feedback.id === activeId ? { ...r, feedback: { ...r.feedback, ...patch } } : r)));

  return (
    <div className="flex flex-col gap-4">
      <Toolbar onClear={() => { setCategory("all"); setStatus("all"); }} active={category !== "all" || status !== "all"}>
        <FilterSelect label="Category" value={category} onChange={setCategory} options={Object.entries(categoryLabel).map(([value, label]) => ({ value, label }))} />
        <FilterSelect label="Status" value={status} onChange={setStatus} options={[{ value: "new", label: "New" }, { value: "in_progress", label: "In progress" }, { value: "resolved", label: "Resolved" }]} />
      </Toolbar>

      {visible.length === 0 ? (
        <EmptyState icon={Inbox} title="No feedback here" description="Try another filter." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[380px_minmax(0,1fr)]">
          <ul className="flex flex-col divide-y self-start rounded-lg border bg-card" aria-label="Feedback">
            {visible.map(({ feedback: f, student: s }) => (
              <li key={f.id}>
                <button
                  onClick={() => { setActiveId(f.id); setReply(f.adminReply ?? ""); }}
                  aria-current={f.id === activeId ? "true" : undefined}
                  className={cn("flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors", f.id === activeId ? "bg-secondary" : "hover:bg-muted/60")}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn("text-body-sm", f.status === "new" ? "font-bold" : "font-semibold")}>{s.fullName}</span>
                    <span className="text-caption text-muted-foreground"><TimeAgo iso={f.createdAt} /></span>
                  </div>
                  <p className="line-clamp-1 text-body-sm text-muted-foreground">{f.message}</p>
                  <div className="flex items-center gap-2">
                    <Badge tone="outline" size="sm">{categoryLabel[f.category]}</Badge>
                    <FeedbackStatusBadge status={f.status} />
                    {f.screenshotUrl && <ImageIcon className="size-4 text-muted-foreground" aria-label="Has screenshot" />}
                  </div>
                </button>
              </li>
            ))}
          </ul>

          {active ? (
            <Card className="gap-5 self-start">
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-h4">{active.student.fullName}</h2>
                  <Badge tone="outline" size="sm">{categoryLabel[active.feedback.category]}</Badge>
                </div>
                <p className="text-caption text-muted-foreground">{active.student.email} · {formatDateTime(active.feedback.createdAt)}</p>
              </div>
              <p className="max-w-prose text-body whitespace-pre-line">{active.feedback.message}</p>
              {active.feedback.screenshotUrl && (
                <a href={active.feedback.screenshotUrl} target="_blank" rel="noreferrer" className="self-start">

                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={active.feedback.screenshotUrl} alt="Screenshot attached by the student. Opens full size in a new tab." className="h-48 w-auto rounded-md border bg-white" />
                </a>
              )}
              <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_200px]">
                <Field id="fb-reply" label="Reply" helper="The student sees this on their Feedback page.">
                  <Textarea id="fb-reply" rows={4} value={reply} onChange={(e) => setReply(e.target.value)} />
                </Field>
                <Field id="fb-status" label="Status">
                  <Select value={active.feedback.status} disabled={pending} onValueChange={(v) => run(() => answerFeedback(active.feedback.id, v as FeedbackStatus, null), () => update({ status: v as FeedbackStatus }))}>
                    <SelectTrigger id="fb-status" className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="new">New</SelectItem>
                      <SelectItem value="in_progress">In progress</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </div>
              <Button
                className="self-end"
                disabled={!reply.trim() || reply.trim() === active.feedback.adminReply}
                loading={pending}
                onClick={() => run(() => answerFeedback(active.feedback.id, "resolved", reply), () => { update({ adminReply: reply.trim(), status: "resolved" }); toast.success(`Reply sent to ${active.student.fullName}`); })}
              >
                <Send /> Send reply
              </Button>
            </Card>
          ) : (
            <EmptyState icon={Inbox} title="Choose a message" description="Pick feedback on the left to read and reply." />
          )}
        </div>
      )}
    </div>
  );
}
