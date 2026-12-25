"use client";

import { Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Field } from "@/components/product/field";
import { FileDropzone } from "@/components/product/file-dropzone";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { sendFeedback } from "@/lib/actions/student";
import { useAction } from "@/lib/hooks/use-action";
import { shrinkImage } from "@/lib/shrink-image";
import { feedbackCategories } from "./labels";

export function FeedbackForm() {
  const [category, setCategory] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<{ category?: string; message?: string }>({});
  const [file, setFile] = useState<File | null>(null);
  const [round, setRound] = useState(0);
  const { pending: sending, run } = useAction();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = {
      category: category ? undefined : "Choose a category.",
      message: message.trim().length >= 10 ? undefined : "Write at least 10 characters so we can help.",
    };
    setErrors(next);
    if (next.category || next.message) return;
    run(async () => {
      const form = new FormData();
      form.set("category", category);
      form.set("message", message);
      if (file) form.set("screenshot", await shrinkImage(file));
      return sendFeedback(form);
    }, () => {
      setCategory("");
      setMessage("");
      setFile(null);
      setRound((n) => n + 1);
      toast.success("Feedback sent", { description: "We'll reply here, usually within a day." });
    });
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <Field id="fb-category" label="Category" required error={errors.category}>
        <Select value={category} onValueChange={(v) => { setCategory(v); setErrors((x) => ({ ...x, category: undefined })); }}>
          <SelectTrigger id="fb-category" className="w-full" aria-invalid={!!errors.category || undefined} aria-describedby={errors.category ? "fb-category-error" : undefined}>
            <SelectValue placeholder="Choose a category" />
          </SelectTrigger>
          <SelectContent>
            {feedbackCategories.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </Field>
      <Field id="fb-message" label="Message" required error={errors.message} helper="Tell us what happened or what you'd like to see.">
        <Textarea
          id="fb-message"
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          aria-invalid={!!errors.message || undefined}
          aria-describedby={errors.message ? "fb-message-error" : "fb-message-helper"}
        />
      </Field>
      <Field id="fb-screenshot" label="Screenshot" helper="Optional">
        <FileDropzone key={round} id="fb-screenshot" onFileChange={setFile} />
      </Field>
      <Button type="submit" loading={sending} className="w-full sm:w-auto sm:self-end">
        <Send /> Send feedback
      </Button>
    </form>
  );
}
