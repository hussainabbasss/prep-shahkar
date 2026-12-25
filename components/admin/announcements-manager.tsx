"use client";

import { Megaphone, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState, InlineAlert } from "@/components/product/feedback";
import { Field } from "@/components/product/field";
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
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { deleteAnnouncement, saveAnnouncement } from "@/lib/actions/admin";
import { formatDate } from "@/lib/format";
import { useAction, useSynced } from "@/lib/hooks/use-action";
import type { Announcement } from "@/lib/types";

const state = (a: Announcement) => (new Date(a.activeTo).getTime() < Date.now() ? "ended" : new Date(a.activeFrom).getTime() > Date.now() ? "scheduled" : "live");
const dayFromNow = (n: number) => new Date(Date.now() + n * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });

export function AnnouncementsManager({ items: initial }: { items: Announcement[] }) {
  const [items, setItems] = useSynced(initial);
  const { pending, run } = useAction();
  const [text, setText] = useState("");
  const [type, setType] = useState<Announcement["type"]>("info");
  const [from, setFrom] = useState(() => dayFromNow(0));
  const [to, setTo] = useState(() => dayFromNow(14));
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Announcement | null>(null);

  const create = () => {
    if (!text.trim()) return setError("Write the announcement.");
    if (to < from) return setError("The end date can't be before the start date.");
    run(() => saveAnnouncement({ text, type, from, to }), ({ item }) => {
      setItems((xs) => [item, ...xs]);
      setText("");
      toast.success(state(item) === "live" ? "Announcement is live" : "Announcement scheduled");
    });
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card className="gap-5 self-start">
        <h2 className="text-h4">New announcement</h2>
        <Field id="an-text" label="Message" required error={error ?? undefined} helper="One or two sentences. Shown on every student's dashboard.">
          <Textarea id="an-text" rows={3} value={text} onChange={(e) => { setText(e.target.value); setError(null); }} aria-invalid={!!error || undefined} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field id="an-type" label="Type">
            <Select value={type} onValueChange={(v) => setType(v as Announcement["type"])}>
              <SelectTrigger id="an-type" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="info">Info</SelectItem>
                <SelectItem value="warning">Warning</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field id="an-from" label="Show from"><Input id="an-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field id="an-to" label="Show until (last day)"><Input id="an-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-overline text-muted-foreground uppercase">Preview</p>
          <InlineAlert tone={type === "warning" ? "warning" : "info"} title={type === "warning" ? "Important" : "Announcement"}>
            {text || "Your message appears here."}
          </InlineAlert>
        </div>
        <Button className="self-end" loading={pending} onClick={create}><Plus /> Post announcement</Button>
      </Card>

      <section className="flex flex-col gap-3" aria-labelledby="an-list">
        <h2 id="an-list" className="text-h3-m md:text-h3">All announcements</h2>
        {items.length === 0 ? (
          <EmptyState icon={Megaphone} title="No announcements" />
        ) : (
          <ul className="flex flex-col gap-3">
            {items.map((a) => {
              const s = state(a);
              return (
                <li key={a.id} className="flex flex-col gap-2 rounded-lg border bg-card p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {s === "live" ? <Badge tone="success" size="sm">Live</Badge> : s === "scheduled" ? <Badge tone="info" size="sm">Scheduled</Badge> : <Badge tone="neutral" size="sm">Ended</Badge>}
                      <Badge tone="outline" size="sm" className="capitalize">{a.type}</Badge>
                    </div>
                    <Button variant="ghost" size="icon-sm" aria-label="Delete announcement" onClick={() => setDeleting(a)} className="text-danger"><Trash2 /></Button>
                  </div>
                  <p className="text-body-sm">{a.text}</p>
                  <p className="text-caption text-muted-foreground">{formatDate(a.activeFrom)} to {formatDate(a.activeTo)}</p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent className="sm:max-w-120">
          <DialogHeader>
            <DialogTitle>Delete this announcement?</DialogTitle>
            <DialogDescription>“{deleting?.text}” will disappear from student dashboards.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button variant="destructive" loading={pending} onClick={() => run(() => deleteAnnouncement(deleting!.id), () => { setItems((xs) => xs.filter((x) => x.id !== deleting!.id)); setDeleting(null); toast("Announcement deleted"); })}>Delete announcement</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
