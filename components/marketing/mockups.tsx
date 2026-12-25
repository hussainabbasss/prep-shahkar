/**
 * Product mini-UIs for the landing page. Built from the real app components with sample data,
 * rendered inside BrowserFrame / PhoneFrame (which scale them and hide them from assistive tech).
 * Desktop mockups are designed at 1100 × 660, phone mockups at 360 × 692 (below a 48 px status bar).
 */
import {
  ArrowRight,
  Bookmark,
  CircleCheck,
  CircleMinus,
  CircleX,
  ClipboardList,
  Clock,
  CloudCheck,
  FileDown,
  Flag,
  Timer,
  House,
  Layers,
  ChartLine,
  Play,
} from "lucide-react";

import { LogoMark, Lockup } from "@/components/brand/logo";
import { AnswerOption } from "@/components/product/answer-option";
import { PredictorBadge } from "@/components/product/badges";
import { MathText } from "@/components/product/math-text";
import { PaletteCell, type CellState } from "@/components/product/palette-cell";
import { DeltaChip } from "@/components/product/stat-card";
import { cn } from "@/lib/utils";

/* ---------------- shared bits ---------------- */
const palette: CellState[] = [
  "answered", "answered", "marked", "answered", "answered", "answered", "answered-marked", "answered", "answered", "answered",
  "answered", "unanswered", "answered", "marked", "answered", "answered", "answered", "unanswered", "unanswered", "unanswered",
  "unanswered", "unanswered", "unanswered", "unanswered", "unanswered", "unanswered", "unanswered", "unanswered", "unanswered", "unanswered",
];

function TimerPill({ time, tone = "normal" }: { time: string; tone?: "normal" | "warn" }) {
  return (
    <span
      className={cn(
        "tabular inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-body-sm font-bold",
        tone === "normal" ? "border-border bg-muted" : "border-amber-400 bg-timer-warn-bg text-timer-warn-fg",
      )}
    >
      <Clock className="size-4" /> {time}
    </span>
  );
}

function Spark({ points, className }: { points: number[]; className?: string }) {
  const max = Math.max(...points), min = Math.min(...points);
  const d = points.map((p, i) => `${(i / (points.length - 1)) * 100},${36 - ((p - min) / (max - min || 1)) * 30 - 3}`).join(" ");
  return (
    <svg viewBox="0 0 100 36" preserveAspectRatio="none" className={cn("h-full w-full", className)}>
      <line x1="0" x2="100" y1="16" y2="16" className="stroke-foreground" strokeDasharray="3 3" strokeWidth="0.6" vectorEffect="non-scaling-stroke" />
      <polyline points={d} fill="none" className="stroke-chart-1" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <circle key={i} cx={(i / (points.length - 1)) * 100} cy={36 - ((p - min) / (max - min || 1)) * 30 - 3} r="1.6" className="fill-chart-1" />
      ))}
    </svg>
  );
}

function SectionBar({ label, score, max, tone }: { label: string; score: number; max: number; tone: "maths" | "english" }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between text-body-sm">
        <span className="font-semibold">{label}</span>
        <span className="tabular"><b>{score}</b> / {max}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full", tone === "maths" ? "bg-chart-1" : "bg-chart-2")} style={{ width: `${(score / max) * 100}%` }} />
      </div>
    </div>
  );
}

function MiniSidebar({ active }: { active: string }) {
  const items = [
    { icon: House, label: "Home" },
    { icon: ClipboardList, label: "Mock exams" },
    { icon: Layers, label: "Topic practice" },
    { icon: Timer, label: "Speed drills" },
    { icon: ChartLine, label: "Progress" },
  ];
  return (
    <aside className="flex w-[210px] shrink-0 flex-col gap-1 border-r bg-card p-3">
      <div className="mb-3 px-2 pt-1"><Lockup size={26} /></div>
      {items.map((i) => (
        <span
          key={i.label}
          className={cn(
            "relative flex h-9 items-center gap-2.5 rounded-md px-3 text-body-sm font-semibold",
            i.label === active ? "bg-secondary text-secondary-foreground" : "text-muted-foreground",
          )}
        >
          {i.label === active && <span className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-primary dark:bg-navy-300" />}
          <i.icon className="size-4" /> {i.label}
        </span>
      ))}
    </aside>
  );
}

/* ---------------- test screen ---------------- */
export function MockTestScreen() {
  return (
    <div className="flex h-full flex-col bg-background">
      <header className="flex h-14 items-center gap-3 border-b bg-card px-5">
        <LogoMark size={28} />
        <div className="flex-1">
          <p className="text-body-sm font-bold">Mock Exam 2</p>
          <p className="text-caption text-muted-foreground">Section: Maths</p>
        </div>
        <span className="flex items-center gap-1.5 text-caption text-muted-foreground"><CloudCheck className="size-4" /> Saved</span>
        <TimerPill time="01:12:40" />
        <span className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-body-sm font-semibold text-primary-foreground">Submit</span>
      </header>
      <div className="grid flex-1 grid-cols-[1fr_290px] gap-5 p-5">
        <section className="flex flex-col gap-4 rounded-lg border bg-card p-6">
          <p className="text-overline uppercase text-muted-foreground">Question 12 of 90 · Maths · Algebra</p>
          <MathText as="p" className="text-question">{"At what point do the lines $y = 2x + 1$ and $y = -x + 7$ intersect?"}</MathText>
          <div className="flex flex-col gap-2.5">
            <AnswerOption letter="A" text="$(2, 5)$" state="selected" />
            <AnswerOption letter="B" text="$(3, 4)$" />
            <AnswerOption letter="C" text="$(1, 3)$" />
            <AnswerOption letter="D" text="$(2, 3)$" />
          </div>
          <div className="mt-auto flex items-center gap-3 border-t pt-4">
            <span className="inline-flex h-9 items-center gap-2 rounded-full border px-4 text-body-sm font-semibold"><Bookmark className="size-4 text-muted-foreground" /> Mark for review</span>
            <span className="flex items-center gap-2 text-body-sm text-muted-foreground"><Flag className="size-4" /> Report question</span>
            <span className="ml-auto inline-flex h-10 items-center rounded-md border-[1.5px] border-primary px-4 text-body-sm font-semibold text-primary dark:border-navy-300 dark:text-navy-100">Previous</span>
            <span className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-body-sm font-semibold text-primary-foreground">Next <ArrowRight className="size-4" /></span>
          </div>
        </section>
        <aside className="flex flex-col gap-3 rounded-lg border bg-card p-4">
          <p className="text-h4">Questions</p>
          <div className="flex gap-1.5">
            {["All", "Unanswered", "Marked"].map((f, i) => (
              <span key={f} className={cn("h-7 rounded-full px-3 text-caption leading-7 font-semibold", i === 0 ? "bg-primary text-primary-foreground" : "bg-muted")}>{f}</span>
            ))}
          </div>
          <p className="text-overline uppercase text-muted-foreground">Maths</p>
          <div className="grid grid-cols-5 gap-2">
            {palette.map((s, i) => <PaletteCell key={i} number={i + 1} state={s} current={i === 11} size="sm" decorative />)}
          </div>
          <p className="tabular mt-auto border-t pt-3 text-caption">17 answered · 3 marked · 73 left</p>
        </aside>
      </div>
    </div>
  );
}

export function MockTestPhone() {
  return (
    <div className="flex h-full flex-col bg-background">
      <header className="flex h-14 items-center gap-2.5 border-b bg-card px-4">
        <LogoMark size={26} />
        <p className="flex-1 text-body-sm font-bold">Mock Exam 2</p>
        <TimerPill time="00:09:58" tone="warn" />
      </header>
      <section className="m-4 flex flex-col gap-4 rounded-lg border bg-card p-4">
        <p className="text-overline uppercase text-muted-foreground">Q12 of 90 · Maths</p>
        <MathText as="p" className="text-question-m">{"If $3x + 2 = 11$, what is the value of $6x - 1$?"}</MathText>
        <div className="flex flex-col gap-2.5">
          <AnswerOption letter="A" text="$15$" />
          <AnswerOption letter="B" text="$17$" state="selected" />
          <AnswerOption letter="C" text="$18$" />
          <AnswerOption letter="D" text="$20$" />
        </div>
        <span className="inline-flex h-9 w-fit items-center gap-2 rounded-full border border-amber-400 bg-warning-soft px-4 text-body-sm font-semibold">
          <Bookmark className="size-4 fill-amber-400 stroke-amber-600" /> Marked for review
        </span>
      </section>
      <nav className="mt-auto flex items-center gap-2 border-t bg-card px-4 pt-3 pb-6">
        <span className="grid size-11 place-items-center rounded-md border-[1.5px] border-primary text-primary dark:border-navy-300 dark:text-navy-100">←</span>
        <span className="tabular flex h-11 flex-1 items-center justify-center rounded-md bg-muted text-body-sm font-bold">12 / 90</span>
        <span className="grid size-11 place-items-center rounded-md bg-primary text-primary-foreground">→</span>
      </nav>
    </div>
  );
}

/* ---------------- result ---------------- */
export function MockResultPhone() {
  return (
    <div className="flex h-full flex-col gap-4 bg-background px-4 pt-2 pb-6">
      <div>
        <p className="text-overline uppercase text-muted-foreground">Attempt 2 · Mock Exam 2</p>
        <p className="text-h3">Your result</p>
      </div>
      <div className="flex flex-col gap-4 rounded-lg border bg-card p-4">
        <div className="flex items-end gap-2">
          <span className="tabular text-display-m leading-none">252</span>
          <span className="tabular pb-1 text-body text-muted-foreground">/ 360</span>
          <span className="ml-auto pb-1"><DeltaChip value={28} /></span>
        </div>
        <SectionBar label="Maths" score={120} max={180} tone="maths" />
        <SectionBar label="English" score={132} max={180} tone="english" />
        <div className="grid grid-cols-3 gap-2 border-t pt-3 text-caption text-muted-foreground">
          <span className="flex items-center gap-1.5"><CircleCheck className="size-4 text-success" /> <b className="tabular text-h4 text-foreground">63</b></span>
          <span className="flex items-center gap-1.5"><CircleX className="size-4 text-danger" /> <b className="tabular text-h4 text-foreground">25</b></span>
          <span className="flex items-center gap-1.5"><CircleMinus className="size-4" /> <b className="tabular text-h4 text-foreground">2</b></span>
        </div>
      </div>
      <div className="flex flex-col gap-3 rounded-lg border bg-card p-4">
        <p className="text-overline uppercase text-muted-foreground">Against the BBA cut-off</p>
        <div className="flex items-center gap-2">
          <PredictorBadge band="borderline" />
          <ArrowRight className="size-4 text-muted-foreground" />
          <PredictorBadge band="safe" />
        </div>
        <div className="tabular grid grid-cols-3 gap-2 text-body-sm">
          {[["You", "252"], ["Cut-off", "212"], ["Gap", "+40"]].map(([k, v]) => (
            <div key={k} className="rounded-md bg-muted p-2.5">
              <p className="text-caption text-muted-foreground">{k}</p>
              <p className={cn("text-h4", k === "Gap" && "text-success")}>{v}</p>
            </div>
          ))}
        </div>
        <div className="h-16"><Spark points={[192, 214, 224, 252]} /></div>
        <p className="text-caption text-muted-foreground">Score across your 4 mocks. Dashed line: cut-off.</p>
      </div>
      <span className="mt-auto inline-flex h-12 items-center justify-center rounded-md bg-primary text-body-sm font-semibold text-primary-foreground">Review answers</span>
    </div>
  );
}

export function MockResults() {
  const topics = [["Linear functions", 42, "maths"], ["Nonlinear functions", 55, "maths"], ["Reading comprehension", 68, "english"], ["Percentages", 81, "maths"], ["Synonyms", 86, "english"]] as const;
  return (
    <div className="flex h-full bg-background">
      <MiniSidebar active="Mock exams" />
      <div className="flex flex-1 flex-col gap-5 p-6">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-overline uppercase text-muted-foreground">Attempt 2 · 2 Dec</p>
            <p className="text-h2">Mock Exam 2 result</p>
          </div>
          <div className="flex gap-2">
            <span className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-body-sm font-semibold text-primary-foreground">Review answers</span>
            <span className="inline-flex h-10 items-center gap-2 rounded-md border-[1.5px] border-primary px-4 text-body-sm font-semibold text-primary dark:border-navy-300 dark:text-navy-100"><FileDown className="size-4" /> Export PDF</span>
          </div>
        </div>
        <div className="grid grid-cols-[1.15fr_1fr] gap-5">
          <div className="flex flex-col gap-4 rounded-lg border bg-card p-5">
            <div className="flex items-end gap-2">
              <span className="tabular text-display leading-none">252</span>
              <span className="tabular pb-1 text-h4 text-muted-foreground">/ 360</span>
              <span className="pb-2"><DeltaChip value={28} /></span>
            </div>
            <SectionBar label="Maths" score={120} max={180} tone="maths" />
            <SectionBar label="English" score={132} max={180} tone="english" />
            <div className="grid grid-cols-3 gap-3 border-t pt-3 text-caption text-muted-foreground">
              <span className="flex items-center gap-1.5"><CircleCheck className="size-4 text-success" /> <b className="tabular text-h4 text-foreground">63</b></span>
              <span className="flex items-center gap-1.5"><CircleX className="size-4 text-danger" /> <b className="tabular text-h4 text-foreground">25</b></span>
              <span className="flex items-center gap-1.5"><CircleMinus className="size-4" /> <b className="tabular text-h4 text-foreground">2</b></span>
            </div>
          </div>
          <div className="flex flex-col gap-3 rounded-lg border bg-card p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-overline uppercase text-muted-foreground">Against the cut-off</p>
                <p className="text-h4">BBA · Round 1</p>
              </div>
              <PredictorBadge band="safe" />
            </div>
            <table className="tabular w-full text-body-sm">
              <tbody className="divide-y">
                {[["Maths", 120, 96], ["English", 132, 100], ["Total", 252, 212]].map(([l, y, c]) => (
                  <tr key={l as string} className={l === "Total" ? "font-bold" : ""}>
                    <td className="py-2">{l}</td>
                    <td className="py-2 text-right">{y}</td>
                    <td className="py-2 text-right text-muted-foreground">{c}</td>
                    <td className="py-2 text-right font-semibold text-success">+{(y as number) - (c as number)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="flex flex-col gap-1 rounded-lg border bg-card px-5 py-3">
          <p className="pb-1 text-body-sm font-bold">Topics, weakest first</p>
          {topics.map(([name, pct, subject]) => (
            <div key={name} className="flex items-center gap-4 py-1.5">
              <span className="w-56 text-body-sm">{name}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                <div className={cn("h-full rounded-full", subject === "maths" ? "bg-chart-1" : "bg-chart-2")} style={{ width: `${pct}%` }} />
              </div>
              <span className="tabular w-10 text-right text-body-sm font-bold">{pct}%</span>
              <span className="text-body-sm font-semibold text-primary dark:text-navy-200">Practise</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------- dashboard ---------------- */
export function MockDashboard() {
  return (
    <div className="flex h-full bg-background">
      <MiniSidebar active="Home" />
      <div className="flex flex-1 flex-col gap-5 p-6">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-overline uppercase text-muted-foreground">Home</p>
            <p className="text-h2">Welcome back, Ayesha</p>
            <p className="text-body-sm text-muted-foreground">Preparing for BBA, Round 1</p>
          </div>
          <span className="rounded-lg border bg-card px-4 py-2 text-body-sm"><b className="tabular text-h4">72 days</b> <span className="text-muted-foreground">until your test</span></span>
        </div>
        <div className="grid grid-cols-[1.3fr_1fr] gap-5">
          <div className="flex flex-col gap-3 rounded-lg border bg-card p-5">
            <p className="text-overline uppercase text-muted-foreground">Next step</p>
            <p className="text-h3">Finish Mock Exam 2</p>
            <p className="text-body-sm text-muted-foreground">17 of 90 answered · 1 h 12 min left</p>
            <div className="h-2 rounded-full bg-muted"><div className="h-full w-[19%] rounded-full bg-primary dark:bg-navy-300" /></div>
            <span className="inline-flex h-10 w-fit items-center gap-2 rounded-md bg-primary px-4 text-body-sm font-semibold text-primary-foreground"><Play className="size-4" /> Resume mock</span>
          </div>
          <div className="flex flex-col gap-2 rounded-lg border bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-overline uppercase text-muted-foreground">Predicted standing</p>
              <PredictorBadge band="safe" />
            </div>
            <p><span className="tabular text-h1">252</span> <span className="text-body text-muted-foreground">/ 360</span></p>
            <div className="h-20"><Spark points={[192, 214, 224, 252]} /></div>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-4">
          {[["Mocks taken", "4"], ["Maths accuracy", "67%"], ["English accuracy", "74%"], ["Questions answered", "512"]].map(([k, v]) => (
            <div key={k} className="rounded-lg border bg-card p-4">
              <p className="text-overline uppercase text-muted-foreground">{k}</p>
              <p className="tabular text-h2">{v}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MockDashboardPhone() {
  return (
    <div className="flex h-full flex-col gap-4 bg-background px-4 pt-2">
      <div>
        <p className="text-overline uppercase text-muted-foreground">Home</p>
        <p className="text-h3">Welcome back, Ayesha</p>
        <p className="text-body-sm text-muted-foreground">72 days until Round 1</p>
      </div>
      <div className="flex flex-col gap-3 rounded-lg border bg-card p-4">
        <p className="text-overline uppercase text-muted-foreground">Next step</p>
        <p className="text-h4">Finish Mock Exam 2</p>
        <div className="h-2 rounded-full bg-muted"><div className="h-full w-[19%] rounded-full bg-primary dark:bg-navy-300" /></div>
        <span className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary text-body-sm font-semibold text-primary-foreground"><Play className="size-4" /> Resume on this phone</span>
      </div>
      <div className="flex flex-col gap-2 rounded-lg border bg-card p-4">
        <div className="flex items-center justify-between">
          <p className="text-overline uppercase text-muted-foreground">Weakest topics</p>
        </div>
        {[["Linear functions", 42], ["Nonlinear functions", 55], ["Circles", 60]].map(([n, p]) => (
          <div key={n} className="flex flex-col gap-1 py-1">
            <div className="flex justify-between text-body-sm"><span>{n}</span><b className="tabular">{p}%</b></div>
            <div className="h-2 rounded-full bg-muted"><div className="h-full rounded-full bg-chart-1" style={{ width: `${p}%` }} /></div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between rounded-lg border bg-card p-4">
        <div>
          <p className="text-overline uppercase text-muted-foreground">Predicted standing</p>
          <p><span className="tabular text-h2">252</span> <span className="text-body-sm text-muted-foreground">/ 360 · BBA</span></p>
        </div>
        <PredictorBadge band="safe" />
      </div>
      <nav className="mt-auto grid grid-cols-4 border-t bg-card pb-5">
        {[[House, "Home"], [ClipboardList, "Mocks"], [Layers, "Practice"], [ChartLine, "Progress"]].map(([Icon, l], i) => {
          const I = Icon as typeof House;
          return (
            <span key={l as string} className={cn("flex h-14 flex-col items-center justify-center gap-1 text-micro", i === 0 ? "text-primary dark:text-navy-200" : "text-muted-foreground")}>
              <I className="size-5" /> {l as string}
            </span>
          );
        })}
      </nav>
    </div>
  );
}

/* ---------------- review ---------------- */
export function MockReview() {
  return (
    <div className="flex h-full bg-background">
      <MiniSidebar active="Mock exams" />
      <div className="flex flex-1 flex-col gap-4 p-6">
        <p className="text-h2">Review: Mock Exam 2</p>
        <div className="flex gap-1 border-b">
          {[["All", 90], ["Correct", 63], ["Wrong", 25], ["Skipped", 2], ["Marked", 4]].map(([l, n]) => (
            <span key={l as string} className={cn("relative flex h-11 items-center gap-2 px-3 text-body-sm font-semibold", l === "Wrong" ? "text-foreground" : "text-muted-foreground")}>
              {l} <span className="tabular rounded-full bg-muted px-2 text-caption">{n}</span>
              {l === "Wrong" && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-primary dark:bg-navy-300" />}
            </span>
          ))}
        </div>
        <article className="flex flex-col gap-3 rounded-lg border bg-card p-5">
          <div className="flex items-center gap-2">
            <p className="text-body-sm font-bold">Question 4</p>
            <span className="text-caption text-muted-foreground">· Nonlinear functions</span>
            <span className="ml-auto rounded-full bg-danger-soft px-2.5 py-0.5 text-caption font-bold text-danger">Wrong</span>
          </div>
          <MathText as="p" className="text-question">{"What is the vertex of the parabola $y = x^2 - 6x + 13$?"}</MathText>
          <div className="grid grid-cols-2 gap-2.5">
            <AnswerOption letter="A" text="$(3, 4)$" state="missed" readOnly />
            <AnswerOption letter="B" text="$(-3, 4)$" state="disabled" readOnly />
            <AnswerOption letter="C" text="$(3, 13)$" state="wrong" readOnly />
            <AnswerOption letter="D" text="$(6, 13)$" state="disabled" readOnly />
          </div>
          <div className="flex flex-col gap-1.5 rounded-md bg-muted p-4">
            <p className="text-overline uppercase text-muted-foreground">Explanation</p>
            <MathText as="p" className="text-body">{"The vertex is at $x = -\\frac{b}{2a} = 3$. Then $y = 9 - 18 + 13 = 4$, so the vertex is $(3, 4)$. No graphing needed."}</MathText>
          </div>
        </article>
      </div>
    </div>
  );
}

/* ---------------- PDF export ---------------- */
function Page({ children }: { children: React.ReactNode }) {
  return (
    <div className="light flex h-[600px] w-[424px] flex-col rounded-sm bg-white px-8 pt-8 pb-4 text-neutral-900 shadow-md">
      {children}
      <p className="mt-auto border-t border-neutral-100 pt-2 text-micro font-medium text-neutral-500">
        Ayesha Siddiqui · ayesha@example.com · Shahkar Prep, not affiliated with IBA Karachi
      </p>
    </div>
  );
}

export function MockPdf() {
  return (
    <div className="flex h-full items-center justify-center gap-8 bg-muted">
      <Page>
        <Lockup size={24} />
        <p className="mt-8 text-overline uppercase text-neutral-500">Attempt report</p>
        <p className="text-h3">Mock Exam 2</p>
        <p className="text-body-sm text-neutral-500">Ayesha Siddiqui · 2 December 2026</p>
        <div className="mt-6 flex items-end gap-2">
          <span className="tabular text-h1">252</span>
          <span className="pb-1 text-body-sm text-neutral-500">/ 360</span>
        </div>
        <div className="mt-4 flex flex-col gap-3">
          <SectionBar label="Maths" score={120} max={180} tone="maths" />
          <SectionBar label="English" score={132} max={180} tone="english" />
        </div>
        <div className="mt-6 flex items-center justify-between rounded-md bg-neutral-50 p-3 text-body-sm">
          <span>BBA cut-off: <b className="tabular">212</b></span>
          <PredictorBadge band="safe" />
        </div>
        <p className="mt-6 text-caption text-neutral-500">Included: 25 wrong · 2 skipped, with explanations</p>
      </Page>
      <Page>
        <p className="text-overline uppercase text-neutral-500">Question 4 · Nonlinear functions</p>
        <MathText as="p" className="mt-2 text-body font-semibold">{"What is the vertex of $y = x^2 - 6x + 13$?"}</MathText>
        <div className="mt-3 flex flex-col gap-1.5 text-body-sm">
          {[["A", "$(3, 4)$", "correct"], ["B", "$(-3, 4)$", ""], ["C", "$(3, 13)$", "wrong"], ["D", "$(6, 13)$", ""]].map(([k, t, s]) => (
            <div key={k} className={cn("flex items-center gap-2 rounded-sm px-2 py-1.5", s === "correct" && "bg-success-soft", s === "wrong" && "bg-danger-soft")}>
              <b className="w-4">{k}</b> <MathText>{t}</MathText>
              {s === "correct" && <span className="ml-auto text-caption font-bold text-success">Correct</span>}
              {s === "wrong" && <span className="ml-auto text-caption font-bold text-danger">Your answer</span>}
            </div>
          ))}
        </div>
        <p className="mt-4 text-overline uppercase text-neutral-500">Explanation</p>
        <MathText as="p" className="mt-1 text-body-sm">{"Use $x = -\\frac{b}{2a} = 3$, then $y = 4$. The vertex is $(3, 4)$."}</MathText>
        <div className="my-4 border-t border-neutral-100" />
        <p className="text-overline uppercase text-neutral-500">Question 9 · Equivalent expressions</p>
        <MathText as="p" className="mt-2 text-body font-semibold">{"Simplify $\\dfrac{2^5 \\times 2^3}{2^6}$."}</MathText>
        <p className="mt-2 text-body-sm"><b className="text-danger">Your answer: D</b> · <b className="text-success">Correct: B</b></p>
      </Page>
    </div>
  );
}
