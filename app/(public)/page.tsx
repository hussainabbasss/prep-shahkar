import {
  ArrowRight,
  Check,
  ClipboardList,
  FileCheck2,
  Layers,
  Globe,
  MonitorSmartphone,
  ShieldCheck,
  Smartphone,
  Target,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { LateScripts } from "@/components/late-scripts";
import { BrowserFrame, PhoneFrame } from "@/components/marketing/device-frames";
import { MockDashboardPhone, MockResultPhone, MockTestPhone, MockTestScreen } from "@/components/marketing/mockups";
import { ProductTour } from "@/components/marketing/product-tour";
import { Reveal } from "@/components/marketing/reveal";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { bookIds, books } from "@/lib/books";
import { getSettings } from "@/lib/data";
import { formatMoney } from "@/lib/format";
import type { Settings } from "@/lib/types";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

/* ---------------- content ---------------- */
const features = [
  {
    icon: ClipboardList,
    title: "Full-length mocks",
    body: "45 Maths and 45 English questions on one 2 h 45 min timer, with a question palette and mark-for-review, just like the paper you'll sit.",
  },
  {
    icon: Layers,
    title: "Topic practice and speed drills",
    body: "Work through one topic at a time and see the hand method straight after each answer, then use timed drills to build your exam pace.",
  },
  {
    icon: Target,
    title: "Cut-off comparison",
    body: "Every mock is checked against past cut-offs for the program you want, section by section, so you know if you're safe, borderline or below.",
  },
  {
    icon: FileCheck2,
    title: "Solutions and retake reports",
    body: "A worked solution for every question. Retake any test and see exactly what improved, what slipped and which questions changed.",
  },
];

const inclusions = [
  "Every full-length mock, with unlimited retakes",
  "Topic practice with instant worked solutions",
  "Speed drills to build your pace",
  "Cut-off comparison for your target program",
  "Progress charts and retake reports",
  "PDF export of any attempt",
];

const faqs = (s: Settings) => [
  { q: "How long does my access last?", a: `${s.accessMonths} month${s.accessMonths === 1 ? "" : "s"} from the day we approve your payment.` },
  { q: "How does approval work?", a: "Register first, then pay to one of the accounts we show you and add your transaction ID and a screenshot. You can pay straight away, or later from the link we email you. We check every payment by hand, usually within a few hours. Log in any time to see where yours is." },
  { q: "Can I use it on more than one device?", a: s.maxDevices === 1 ? "You can be logged in on one device at a time. Your progress follows you when you switch." : `Yes. You can be logged in on up to ${s.maxDevices} devices at once, for example your phone and a laptop. Your progress follows you, so you can start a mock on one and finish on the other.` },
  { q: "Can I get a refund?", a: s.refundText },
  { q: "What format do the mocks follow?", a: "45 Maths and 45 English multiple-choice questions, 4 marks each, 2 hours 45 minutes on one shared timer, and no negative marking. If IBA changes the pattern, we update the mocks." },
  { q: "Is there negative marking?", a: "No. A wrong answer scores zero, the same as a blank one, so it always pays to answer every question." },
  { q: "Can I use a calculator?", a: "No, and neither can you on the real test. Every question is designed to be solved by hand, and every solution shows the method without a calculator." },
  { q: "Are you connected to IBA Karachi?", a: "No. Shahkar Prep is independent and not affiliated with IBA Karachi. Every question is written by our team." },
];

/* ---------------- building blocks ---------------- */
function Section({ id, className, children }: { id?: string; className?: string; children: React.ReactNode }) {
  return (
    <section id={id} className={cn("scroll-mt-16 py-16 md:py-24 lg:py-32", className)}>
      <div className="mx-auto max-w-page px-4 md:px-6">{children}</div>
    </section>
  );
}

function SectionHeading({ title, sub, className }: { title: string; sub: string; className?: string }) {
  return (
    <Reveal as="header" className={cn("mx-auto flex max-w-2xl flex-col items-center gap-3 text-center", className)}>
      <h2 className="text-h1-m text-balance md:text-h1 lg:text-display">{title}</h2>
      <p className="text-lead text-muted-foreground">{sub}</p>
    </Reveal>
  );
}

/** Hand-drawn underline in the accent colour (decorative). */
function HandUnderline() {
  return (
    <svg viewBox="0 0 220 18" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full md:-bottom-3 md:h-4" aria-hidden>
      <path d="M3 12 C 40 4, 90 3, 130 7 S 196 11, 217 5" fill="none" className="stroke-amber-400 motion-safe:animate-draw" strokeWidth="5" strokeLinecap="round" pathLength={1} strokeDasharray={1} />
    </svg>
  );
}

function CheckItem({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-success-soft text-success">
        <Check className="size-3.5" strokeWidth={2.5} aria-hidden />
      </span>
      <span>{children}</span>
    </li>
  );
}

/* ---------------- page ---------------- */
export default async function LandingPage() {
  const settings = await getSettings();
  const methods = settings.paymentAccounts.map((a) => a.method);

  return (
    <LateScripts>
      {/* Hero */}
      <section className="overflow-hidden pt-10 pb-16 md:pt-16 md:pb-24 lg:pt-20 lg:pb-32">
        <div className="mx-auto grid max-w-page items-center gap-14 px-4 md:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-12">
          <div className="flex flex-col items-start gap-6">
            <h1 className="text-hero-m text-balance motion-safe:animate-enter lg:text-hero">
              Prepare for the IBA test,{" "}
              <span className="relative inline-block whitespace-nowrap text-primary dark:text-navy-300">
                by hand.
                <HandUnderline />
              </span>
            </h1>
            <p className="max-w-[34rem] text-lead text-muted-foreground motion-safe:animate-enter" style={{ animationDelay: "90ms" }}>
              Full-length timed mocks with no calculator, a comparison with past cut-offs for your program, and a worked
              solution for every question.
            </p>
            <div className="flex w-full flex-col gap-3 motion-safe:animate-enter sm:w-auto sm:flex-row" style={{ animationDelay: "180ms" }}>
              <Button asChild size="lg" className="group">
                <Link href="/register">
                  Register — takes a few minutes
                  <ArrowRight className="transition-transform duration-200 group-hover:translate-x-1" aria-hidden />
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary"><Link href="#pricing">See pricing</Link></Button>
            </div>
            <ul className="flex flex-col gap-2.5 text-body-sm text-foreground motion-safe:animate-enter sm:flex-row sm:flex-wrap sm:gap-x-6" style={{ animationDelay: "270ms" }}>
              <CheckItem>45 + 45 questions, 2 h 45 min</CheckItem>
              <CheckItem>No negative marking</CheckItem>
              <CheckItem>Not affiliated with IBA</CheckItem>
            </ul>
          </div>

          <div className="relative hidden pr-16 pb-20 motion-safe:animate-enter md:block lg:pr-6" style={{ animationDelay: "200ms" }}>
            <div className="motion-safe:animate-float">
              <BrowserFrame url={`${site.domain}/app`} label="The Shahkar Prep test screen: a maths question with four options, a timer and a question palette.">
                <MockTestScreen />
              </BrowserFrame>
            </div>
            <div className="absolute right-0 bottom-0 w-[23%] max-w-[170px] min-w-[96px] motion-safe:animate-float-slow lg:-right-4">
              <PhoneFrame label="The result screen on a phone: score 252 out of 360, moving from Borderline to Safe against the BBA cut-off.">
                <MockResultPhone />
              </PhoneFrame>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <Section id="features" className="border-t bg-card">
        <SectionHeading title="Why Shahkar Prep" sub="Practice that matches the real test, and feedback that tells you what to fix." />
        <ul className="mt-12 grid gap-5 md:mt-16 md:grid-cols-2 md:gap-6">
          {features.map((f, i) => (
            <Reveal as="li" key={f.title} delay={i * 60}>
              <div className="flex h-full flex-col gap-4 rounded-xl border bg-background p-6 transition-[transform,box-shadow] duration-200 hover:shadow-md motion-safe:hover:-translate-y-1 md:p-8">
                <span className="grid size-11 place-items-center rounded-md bg-secondary text-primary dark:text-navy-200">
                  <f.icon className="size-6" aria-hidden />
                </span>
                <h3 className="text-h3-m md:text-h3">{f.title}</h3>
                <p className="text-body text-muted-foreground">{f.body}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </Section>

      {/* Product tour */}
      <Section id="tour" className="overflow-x-clip">
        <SectionHeading title="See what you get" sub="Real screens from the app, filled with sample data." />
        <Reveal className="mt-10 md:mt-14">
          <ProductTour />
        </Reveal>
      </Section>

      {/* Devices */}
      <Section className="border-y bg-card">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <Reveal className="order-2 flex justify-center gap-4 sm:gap-8 lg:order-1">
            <PhoneFrame label="A mock exam on a phone with ten minutes left on the timer." className="w-[46%] max-w-[240px]">
              <MockTestPhone />
            </PhoneFrame>
            <PhoneFrame label="The student dashboard on a phone with a button to resume a mock." className="mt-10 w-[46%] max-w-[240px] sm:mt-16">
              <MockDashboardPhone />
            </PhoneFrame>
          </Reveal>
          <div className="order-1 flex flex-col gap-8 lg:order-2">
            <Reveal as="header" className="flex flex-col gap-3">
              <h2 className="text-h1-m md:text-h1 lg:text-display">Study on any device</h2>
              <p className="text-lead text-muted-foreground">A full mock works as well on your phone as on a laptop.</p>
            </Reveal>
            <ul className="flex flex-col gap-6">
              {[
                { icon: MonitorSmartphone, title: "Resume on another device", body: "Start a mock on your laptop and finish it on your phone. Your answers and the timer carry over." },
                { icon: Smartphone, title: "Made for phones", body: "Large tap targets, a palette that slides up, and every question readable without zooming." },
                { icon: Globe, title: "Nothing to install", body: "It runs in your browser. Log in and you're ready." },
              ].map((b, i) => (
                <Reveal as="li" key={b.title} delay={i * 60} className="flex gap-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-md bg-secondary text-primary dark:text-navy-200">
                    <b.icon className="size-6" aria-hidden />
                  </span>
                  <div className="flex flex-col gap-1">
                    <h3 className="text-h4">{b.title}</h3>
                    <p className="text-body text-muted-foreground">{b.body}</p>
                  </div>
                </Reveal>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      {/* Pricing */}
      <Section id="pricing">
        <SectionHeading title="Pricing" sub="One price, everything included." />
        <Reveal className="mx-auto mt-12 max-w-xl md:mt-16">
          <div className="relative flex flex-col gap-8 overflow-hidden rounded-xl border bg-card p-6 shadow-sm md:p-10">
            <span className="absolute inset-x-0 top-0 h-1 bg-primary dark:bg-navy-400" aria-hidden />
            <div className="flex flex-col gap-2">
              <p className="text-overline uppercase text-muted-foreground">Full access</p>
              <p className="flex flex-wrap items-baseline gap-x-3">
                <span className="tabular text-hero-m md:text-hero">{formatMoney(settings.price)}</span>
                <span className="text-lead text-muted-foreground">for {settings.accessMonths} months</span>
              </p>
            </div>
            <ul className="grid gap-3 text-body">
              {inclusions.map((x) => <CheckItem key={x}>{x}</CheckItem>)}
            </ul>
            <div className="flex flex-col gap-4">
              <Button asChild size="lg" className="w-full"><Link href="/register">Register — takes a few minutes</Link></Button>
              <p className="flex items-start gap-2 text-body-sm text-muted-foreground">
                <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden /> {settings.refundText}
              </p>
            </div>
            <div className="flex flex-col gap-3 border-t pt-6">
              <p className="text-body-sm text-muted-foreground">
                You&apos;ll find our account details when you register.
              </p>
              <ul className="flex flex-wrap gap-2" aria-label="Payment methods">
                {methods.map((m) => (
                  <li key={m} className="rounded-full border px-3 py-1 text-caption font-semibold text-muted-foreground">{m}</li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      </Section>

      {/* Books */}
      {settings.bookPack.open && (
        <Section id="books" className="border-t">
          <SectionHeading title="Prefer to study on paper?" sub="Printed textbooks and a mock test, delivered to you. You don't need an account to order." />
          <ul className="mx-auto mt-10 grid max-w-3xl grid-cols-3 gap-3 sm:gap-8 md:mt-14">
            {bookIds.map((id, i) => (
              <Reveal as="li" key={id} delay={i * 60}>
                <Link href="/study-material" className="group flex flex-col gap-3 rounded-sm text-center">
                  <Image src={books[id].cover} alt="" width={560} height={792} unoptimized className="h-auto w-full rounded-sm border shadow-md transition-transform duration-200 motion-safe:group-hover:-translate-y-1" />
                  <span className="flex flex-col"><span className="text-body-sm font-semibold">{books[id].title}</span><span className="tabular text-body-sm text-muted-foreground">{formatMoney(settings.bookPrices[id])}</span></span>
                </Link>
              </Reveal>
            ))}
          </ul>
          <Reveal className="mt-8 flex flex-col items-center gap-4 text-center md:mt-10">
            <p className="text-body">Or get all three for <span className="tabular font-bold">{formatMoney(settings.bookPack.price)}</span>. Delivery is included.</p>
            <Button asChild size="lg"><Link href="/study-material">See the books</Link></Button>
          </Reveal>
        </Section>
      )}

      {/* FAQ */}
      <Section id="faq" className="border-t bg-card">
        <SectionHeading title="Questions, answered" sub="Everything you need to know before you register." />
        <div className="mt-12 grid gap-x-12 md:mt-16 lg:grid-cols-2">
          {[faqs(settings).slice(0, 4), faqs(settings).slice(4)].map((col, c) => (
            <Accordion key={c} type="single" collapsible className={cn(c === 0 && "border-t", "lg:border-t")}>
              {col.map((f, i) => (
                <AccordionItem key={f.q} value={`${c}-${i}`}>
                  <AccordionTrigger>{f.q}</AccordionTrigger>
                  <AccordionContent className="pr-8 text-body">{f.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          ))}
        </div>
      </Section>

      {/* Final CTA */}
      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-page flex-col items-center gap-6 px-4 py-16 text-center md:px-6 md:py-24">
          <svg viewBox="0 0 48 32" className="h-6 w-9" aria-hidden>
            <path d="M5 17 Q13 22 19 29 Q29 12 43 3" fill="none" className="stroke-amber-400" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <h2 className="max-w-2xl text-h1-m text-balance text-white md:text-h1 lg:text-display">Your test is closer than you think.</h2>
          <p className="max-w-lg text-lead text-white">Take your first full mock this week and see where you stand.</p>
          <Button asChild size="lg" className="group bg-white text-navy-700 hover:bg-navy-50 focus-visible:outline-white">
            <Link href="/register">
              Register — takes a few minutes
              <ArrowRight className="transition-transform duration-200 group-hover:translate-x-1" aria-hidden />
            </Link>
          </Button>
        </div>
      </section>
    </LateScripts>
  );
}
