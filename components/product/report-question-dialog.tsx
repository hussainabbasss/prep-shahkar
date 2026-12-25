"use client";

import { Flag } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { reportQuestion } from "@/lib/actions/student";
import { useAction } from "@/lib/hooks/use-action";
import type { FlagReason, OptionKey } from "@/lib/types";
import { Field } from "./field";

export const flagReasons: { value: FlagReason; label: string }[] = [
  { value: "wrong_key", label: "Wrong answer key" },
  { value: "two_correct", label: "Two correct options" },
  { value: "typo", label: "Typo / unclear wording" },
  { value: "explanation_wrong", label: "Explanation is wrong" },
  { value: "rendering", label: "Image or maths not showing" },
  { value: "other", label: "Other" },
];

/** "I think this answer is wrong" (overview §5.6). Available during and after a test. */
export function ReportQuestionDialog({
  questionNumber,
  questionId,
  attemptId = null,
  trigger,
}: {
  questionNumber: number;
  questionId: string;
  attemptId?: string | null;
  trigger?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>("");
  const [option, setOption] = useState("");
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { pending, run } = useAction();

  const submit = () => {
    if (!reason) return setError("Choose a reason.");
    run(() => reportQuestion({ questionId, attemptId, reason: reason as FlagReason, comment, option: (option || null) as OptionKey | null }), () => {
      setOpen(false);
      setReason("");
      setOption("");
      setComment("");
      toast.success("Report sent", { description: "You can follow it in My reports." });
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="ghost" size="sm" className="text-muted-foreground">
            <Flag /> Report question
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Report question {questionNumber}</DialogTitle>
          <DialogDescription>Tell us what looks wrong. We review every report and reply in My reports.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <Field id="flag-reason" label="Reason" required error={error ?? undefined}>
            <Select value={reason} onValueChange={(v) => { setReason(v); setError(null); }}>
              <SelectTrigger id="flag-reason" className="w-full" aria-invalid={!!error || undefined}>
                <SelectValue placeholder="Choose a reason" />
              </SelectTrigger>
              <SelectContent>
                {flagReasons.map((r) => (
                  <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field id="flag-option" label="Which option do you think is correct?" helper="Optional">
            <Select value={option} onValueChange={setOption}>
              <SelectTrigger id="flag-option" className="w-full"><SelectValue placeholder="Not sure" /></SelectTrigger>
              <SelectContent>
                {["A", "B", "C", "D"].map((k) => <SelectItem key={k} value={k}>Option {k}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field id="flag-comment" label="Comment" helper="Optional. What did you expect to see?">
            <Textarea id="flag-comment" rows={3} maxLength={2000} value={comment} onChange={(e) => setComment(e.target.value)} />
          </Field>
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} loading={pending}>Send report</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
