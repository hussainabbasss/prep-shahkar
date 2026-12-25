"use client";

import { History, KeyRound, Monitor, Plus, Save, Smartphone, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { AnswerOption } from "@/components/product/answer-option";
import { EmptyState, InlineAlert } from "@/components/product/feedback";
import { Field } from "@/components/product/field";
import { FileDropzone } from "@/components/product/file-dropzone";
import { MathText } from "@/components/product/math-text";
import { QuestionImage } from "@/components/product/question-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { rescoreQuestion, savePassage, saveQuestion, uploadQuestionImage } from "@/lib/actions/admin";
import { formatDateTime } from "@/lib/format";
import { useAction } from "@/lib/hooks/use-action";
import { katexError } from "@/lib/katex-error";
import { shrinkImage } from "@/lib/shrink-image";
import type { Difficulty, OptionKey, Passage, Question, QuestionStatus, SubjectKey, Topic } from "@/lib/types";
import { cn } from "@/lib/utils";

const KEYS: OptionKey[] = ["A", "B", "C", "D"];

type Version = { version: number; changedBy: string; at: string; note: string; keyChanged: boolean };

export function QuestionEditor({
  question,
  topics,
  passages,
  versions = [],
}: {
  question?: Question;
  topics: Topic[];
  passages: Passage[];
  versions?: Version[];
}) {
  const [subject, setSubject] = useState<SubjectKey>(question?.subject ?? "maths");
  const [topicId, setTopicId] = useState(question?.topicId ?? "");
  const [difficulty, setDifficulty] = useState<Difficulty>(question?.difficulty ?? "medium");
  const [passageId, setPassageId] = useState(question?.passageId ?? "none");
  const [stem, setStem] = useState(question?.stem ?? "");
  const [options, setOptions] = useState<string[]>(question?.options.map((o) => o.text) ?? ["", "", "", ""]);
  const [correct, setCorrect] = useState<OptionKey | "">(question?.correctOption ?? "");
  const [explanation, setExplanation] = useState(question?.explanation ?? "");
  const [methodTag, setMethodTag] = useState(question?.methodTag ?? "");
  const [est, setEst] = useState(String(question?.estTimeSeconds ?? 90));
  const [status, setStatus] = useState<QuestionStatus>(question?.status ?? "draft");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [showAnswer, setShowAnswer] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [stemImage, setStemImage] = useState<Picture>({ path: question?.stemImagePath ?? null, url: question?.stemImage });
  const [explanationImage, setExplanationImage] = useState<Picture>({ path: question?.explanationImagePath ?? null, url: question?.explanationImage });
  const [addedPassages, setAddedPassages] = useState<Passage[]>([]);
  const [passageOpen, setPassageOpen] = useState(false);
  const [rescore, setRescore] = useState(false);
  const { pending, run } = useAction();
  const router = useRouter();
  const allPassages = [...addedPassages, ...passages.filter((p) => !addedPassages.some((a) => a.id === p.id))];

  const errors = useMemo(() => {
    const e: Record<string, string> = {};
    if (!topicId) e.topic = "Choose a topic.";
    if (!stem.trim()) e.stem = "Write the question.";
    else if (katexError(stem)) e.stem = `Maths error: ${katexError(stem)}`;
    options.forEach((o, i) => {
      if (!o.trim()) e[`opt${i}`] = "Option can't be empty.";
      else if (katexError(o)) e[`opt${i}`] = `Maths error: ${katexError(o)}`;
      else if (options.findIndex((x) => x.trim() === o.trim()) !== i) e[`opt${i}`] = `Same as option ${KEYS[options.findIndex((x) => x.trim() === o.trim())]}.`;
    });
    if (!correct) e.correct = "Mark exactly one correct option.";
    if (!explanation.trim()) e.explanation = "Explain how to get the answer without a calculator.";
    if (!/^\d+$/.test(est) || Number(est) < 5 || Number(est) > 3600) e.est = "Enter 5 to 3,600 seconds.";
    if (explanation.trim() && katexError(explanation)) e.explanation = `Maths error: ${katexError(explanation)}`;
    return e;
  }, [topicId, stem, options, correct, explanation, est]);

  // Required-field errors show after the first save attempt; maths and duplicate errors show live.
  const show = (k: string) => Boolean(errors[k] && (submitted || /^(Maths|Same)/.test(errors[k])));
  const keyChanged = question && correct && correct !== question.correctOption;
  const passage = allPassages.find((p) => p.id === passageId);
  const topic = topics.find((t) => t.id === topicId);

  const save = () => {
    setSubmitted(true);
    const n = Object.keys(errors).length;
    if (n) {
      toast.error(`Fix ${n} problem${n === 1 ? "" : "s"} before saving`);
      return;
    }
    run(() => saveQuestion({
      id: question?.id, topicId, difficulty, passageId: subject === "english" && passageId !== "none" ? passageId : null, stem, stemImagePath: stemImage.path,
      options, correctOption: correct as OptionKey, explanation, explanationImagePath: explanationImage.path, methodTag: methodTag || null, estTimeSeconds: Number(est), status,
    }), ({ id, code, version }) => {
      toast.success(question ? `Saved ${question.code} as version ${version}` : `Created ${code}`);
      if (keyChanged && question.timesAnswered > 0) setRescore(true);
      if (!question) router.push(`/admin/questions/${id}`);
    });
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {/* ---------- form ---------- */}
      <form className="flex flex-col gap-6" onSubmit={(e) => { e.preventDefault(); save(); }} noValidate>
        {keyChanged && (
          <InlineAlert tone="warning" title="You're changing the answer key">
            From {question!.correctOption} to {correct}. Students who answered this question will need re-scoring after you save.
          </InlineAlert>
        )}

        <Card className="gap-5">
          <h2 className="text-h4">Classification</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field id="q-subject" label="Subject" required>
              <Select value={subject} onValueChange={(v) => { setSubject(v as SubjectKey); setTopicId(""); }}>
                <SelectTrigger id="q-subject" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="maths">Maths</SelectItem>
                  <SelectItem value="english">English</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field id="q-topic" label="Topic" required error={submitted ? errors.topic : undefined}>
              <Select value={topicId} onValueChange={setTopicId}>
                <SelectTrigger id="q-topic" className="w-full" aria-invalid={(submitted && !!errors.topic) || undefined}><SelectValue placeholder="Choose a topic" /></SelectTrigger>
                <SelectContent>
                  {topics.filter((t) => t.subject === subject).map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field id="q-difficulty" label="Difficulty" required>
              <Select value={difficulty} onValueChange={(v) => setDifficulty(v as Difficulty)}>
                <SelectTrigger id="q-difficulty" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">Easy</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>
          {subject === "english" && (
            <div className="flex flex-col gap-3">
            <Field id="q-passage" label="Reading passage" helper="Link questions that share a passage.">
              <Select value={passageId} onValueChange={setPassageId}>
                <SelectTrigger id="q-passage" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No passage</SelectItem>
                  {allPassages.map((p) => <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Button type="button" variant="secondary" size="sm" className="self-start" onClick={() => setPassageOpen(true)}><Plus /> New passage</Button>
            </div>
          )}
        </Card>

        <Card className="gap-5">
          <h2 className="text-h4">Question</h2>
          <Field
            id="q-stem"
            label="Stem"
            required
            error={show("stem") ? errors.stem : undefined}
            helper={<>Maths in KaTeX: inline <code className="rounded-xs bg-muted px-1">$\frac{"{3}{4}"}x$</code>, block <code className="rounded-xs bg-muted px-1">$$...$$</code></>}
          >
            <Textarea id="q-stem" value={stem} onChange={(e) => setStem(e.target.value)} rows={4} className="font-mono text-body-sm" aria-invalid={!!show("stem") || undefined} />
          </Field>
          <PictureField id="q-image" label="Image" helper="Optional. Geometry figures and graphs, on a white background." value={stemImage} onChange={setStemImage} />
        </Card>

        <Card className="gap-5">
          <div>
            <h2 className="text-h4">Options</h2>
            <p className="text-body-sm text-muted-foreground">Select the radio button next to the correct option.</p>
          </div>
          <RadioGroup value={correct} onValueChange={(v) => setCorrect(v as OptionKey)} aria-label="Correct option" className="flex flex-col gap-4">
            {KEYS.map((k, i) => (
              <div key={k} className="flex items-start gap-3">
                <div className="flex h-11 items-center gap-2">
                  <RadioGroupItem value={k} id={`correct-${k}`} aria-label={`Option ${k} is correct`} className="size-5" />
                  <span className={cn("grid size-7 place-items-center rounded-sm border-[1.5px] text-body-sm font-bold", correct === k ? "border-success bg-success text-white dark:text-neutral-900" : "border-neutral-300 text-muted-foreground dark:border-neutral-600")} aria-hidden>{k}</span>
                </div>
                <Field id={`opt-${k}`} label={`Option ${k}${correct === k ? " (correct)" : ""}`} error={show(`opt${i}`) ? errors[`opt${i}`] : undefined} className="flex-1 [&>label]:sr-only">
                  <Input
                    id={`opt-${k}`}
                    value={options[i]}
                    onChange={(e) => setOptions((o) => o.map((x, j) => (j === i ? e.target.value : x)))}
                    className="font-mono text-body-sm"
                    aria-invalid={!!show(`opt${i}`) || undefined}
                  />
                </Field>
              </div>
            ))}
          </RadioGroup>
          {submitted && errors.correct && <p className="text-caption text-danger">{errors.correct}</p>}
        </Card>

        <Card className="gap-5">
          <h2 className="text-h4">Explanation</h2>
          <Field id="q-explanation" label="How to solve it" required error={show("explanation") ? errors.explanation : undefined} helper="Show the hand method. Students read this after answering.">
            <Textarea id="q-explanation" value={explanation} onChange={(e) => setExplanation(e.target.value)} rows={4} className="font-mono text-body-sm" aria-invalid={!!show("explanation") || undefined} />
          </Field>
          <PictureField id="q-explanation-image" label="Explanation image" helper="Optional." value={explanationImage} onChange={setExplanationImage} />
          <div className="grid gap-4 sm:grid-cols-3">
            <Field id="q-method" label="Method tag" helper="Optional. Groups questions by method.">
              <Input id="q-method" value={methodTag} onChange={(e) => setMethodTag(e.target.value)} placeholder="e.g. vertex-shortcut" />
            </Field>
            <Field id="q-est" label="Estimated time" helper="Seconds" error={submitted ? errors.est : undefined}>
              <Input id="q-est" type="number" inputMode="numeric" value={est} onChange={(e) => setEst(e.target.value)} />
            </Field>
            <Field id="q-status" label="Status">
              <Select value={status} onValueChange={(v) => setStatus(v as QuestionStatus)}>
                <SelectTrigger id="q-status" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>
        </Card>

        <div className="sticky bottom-0 z-10 -mx-4 flex flex-col-reverse gap-3 border-t bg-background/95 px-4 py-3 backdrop-blur sm:flex-row sm:justify-end md:-mx-6 md:px-6">
          {submitted && Object.keys(errors).length > 0 && (
            <p role="alert" className="flex-1 self-center text-body-sm font-semibold text-danger">{Object.keys(errors).length} problem{Object.keys(errors).length === 1 ? "" : "s"} to fix</p>
          )}
          <Button type="submit" loading={pending}><Save /> {question ? "Save new version" : "Create question"}</Button>
        </div>
      </form>

      {/* ---------- preview + history ---------- */}
      <div className="flex flex-col gap-6 xl:sticky xl:top-24 xl:self-start">
        <Card className="gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-h4">Live preview</h2>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-body-sm font-semibold">
                <Switch checked={showAnswer} onCheckedChange={setShowAnswer} /> Show answer
              </label>
              <ToggleGroup type="single" value={device} onValueChange={(v) => v && setDevice(v as "desktop" | "mobile")} aria-label="Preview size" className="rounded-md border p-1">
                <ToggleGroupItem value="desktop" aria-label="Desktop" className="size-9 data-[state=on]:bg-secondary"><Monitor className="size-4" /></ToggleGroupItem>
                <ToggleGroupItem value="mobile" aria-label="Mobile" className="size-9 data-[state=on]:bg-secondary"><Smartphone className="size-4" /></ToggleGroupItem>
              </ToggleGroup>
            </div>
          </div>
          <div className="rounded-md bg-background p-3 md:p-4">
            <div className={cn("mx-auto flex flex-col gap-4 rounded-lg border bg-card p-4 transition-[max-width] duration-200", device === "mobile" ? "max-w-90" : "max-w-full md:p-6")}>
              <p className="text-overline text-muted-foreground uppercase">
                Question 1 · {subject === "maths" ? "Maths" : "English"}{topic ? ` · ${topic.name}` : ""}
              </p>
              {passage && (
                <details className="rounded-md border bg-muted/50 p-3">
                  <summary className="cursor-pointer text-body-sm font-semibold">{passage.title}</summary>
                  <p className="mt-2 text-passage-m whitespace-pre-line">{passage.text}</p>
                </details>
              )}
              {stem ? (
                <MathText as="div" className={device === "mobile" ? "text-question-m" : "text-question"}>{stem}</MathText>
              ) : (
                <p className="text-body-sm text-muted-foreground">Your question appears here as you type.</p>
              )}
              <QuestionImage src={stemImage.url} />
              <div role="radiogroup" className="flex flex-col gap-3">
                {KEYS.map((k, i) => (
                  <AnswerOption
                    key={k}
                    letter={k}
                    text={options[i] || "…"}
                    readOnly
                    state={showAnswer && correct === k ? "correct" : "default"}
                  />
                ))}
              </div>
              {showAnswer && explanation && (
                <div className="rounded-md border-l-4 border-info bg-info-soft p-4">
                  <p className="mb-1 text-body-sm font-bold text-info">Explanation</p>
                  <MathText as="div" className="text-body">{explanation}</MathText>
                  <QuestionImage src={explanationImage.url} alt="Figure for the explanation" className="mt-3" />
                </div>
              )}
            </div>
          </div>
        </Card>

        <Card className="gap-3">
          <h2 className="flex items-center gap-2 text-h4"><History className="size-5" aria-hidden /> Version history</h2>
          {versions.length === 0 ? (
            <EmptyState icon={History} title="No versions yet" description="Each save creates a version you can look back at." className="py-8" />
          ) : (
            <ol className="flex flex-col divide-y">
              {versions.map((v) => (
                <li key={v.version} className="flex items-start gap-3 py-3">
                  <span className="tabular grid size-8 shrink-0 place-items-center rounded-full bg-muted text-caption font-bold">v{v.version}</span>
                  <div className="flex flex-1 flex-col gap-0.5">
                    <p className="text-body-sm font-semibold">{v.note}</p>
                    <p className="text-caption text-muted-foreground">{v.changedBy} · {formatDateTime(v.at)}</p>
                  </div>
                  {v.keyChanged && <Badge tone="warning" size="sm"><KeyRound aria-hidden /> Answer key changed</Badge>}
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>

      <PassageDialog open={passageOpen} onClose={() => setPassageOpen(false)} onSaved={(p) => { setAddedPassages((xs) => [p, ...xs]); setPassageId(p.id); setPassageOpen(false); }} />
      {question && (
        <Dialog open={rescore} onOpenChange={setRescore}>
          <DialogContent className="sm:max-w-120">
            <DialogHeader>
              <DialogTitle>Re-score attempts with {question.code}?</DialogTitle>
              <DialogDescription>You changed the answer key. Every finished attempt with this question can be marked again now. Students whose score changes get a notification.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="secondary" onClick={() => setRescore(false)}>Not now</Button>
              <Button loading={pending} onClick={() => run(() => rescoreQuestion(question.id), ({ attempts, changed }) => { setRescore(false); toast.success(`Re-scored ${question.code}`, { description: `${attempts} attempt${attempts === 1 ? "" : "s"} checked, ${changed} score${changed === 1 ? "" : "s"} changed.` }); })}>Re-score attempts</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

/** `path` is what gets saved; `url` is only for showing it here. */
type Picture = { path: string | null; url?: string };

function PictureField({ id, label, helper, value, onChange }: { id: string; label: string; helper: string; value: Picture; onChange: (p: Picture) => void }) {
  const { pending, run } = useAction();
  if (value.path) {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-body-sm font-semibold">{label}</p>
        <div className="flex items-center justify-between gap-3 rounded-md border p-3">
          <QuestionImage src={value.url} alt={label} className="max-h-24" />
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange({ path: null })}><Trash2 /> Remove image</Button>
        </div>
      </div>
    );
  }
  return (
    <Field id={id} label={label} helper={pending ? "Uploading…" : helper}>
      <FileDropzone
        id={id}
        what="image"
        onFileChange={(file) => {
          if (!file) return;
          run(async () => {
            const form = new FormData();
            form.set("image", await shrinkImage(file));
            return uploadQuestionImage(form);
          }, ({ path }) => onChange({ path, url: URL.createObjectURL(file) }));
        }}
      />
    </Field>
  );
}

function PassageDialog({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: (p: Passage) => void }) {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const { pending, run } = useAction();
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-160">
        <DialogHeader>
          <DialogTitle>New passage</DialogTitle>
          <DialogDescription>Leave an empty line between paragraphs.</DialogDescription>
        </DialogHeader>
        <Field id="p-title" label="Title" required><Input id="p-title" value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field id="p-text" label="Passage" required><Textarea id="p-text" rows={12} value={text} onChange={(e) => setText(e.target.value)} /></Field>
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="button" loading={pending} disabled={!title.trim() || !text.trim()} onClick={() => run(() => savePassage({ title, text }), ({ id }) => { onSaved({ id, title: title.trim(), text: text.trim() }); setTitle(""); setText(""); toast.success("Passage saved"); })}>Save passage</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
