import { Clock3 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard, StatusIcon } from "@/components/public/auth-card";
import { LogOutButton } from "@/components/public/log-out-button";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Payment being verified" };

const steps = [
  { label: "Payment details received", done: true },
  { label: "Payment being verified", current: true },
  { label: "Payment approved" },
  { label: "Start practising" },
];

/** The middleware sends students who haven't paid yet to /pay instead. */
export default function PendingPage() {
  return (
    <AuthCard
      icon={<StatusIcon tone="warning"><Clock3 /></StatusIcon>}
      title="We're verifying your payment"
      description="This usually takes a few hours. Payments made on Sunday are verified on Monday morning. Once it's approved, this page takes you straight in."
      footer={<>Wrong details? <Link href="/contact" className="font-semibold text-info hover:underline">Contact us</Link></>}
    >
      <ol className="flex flex-col gap-0">
        {steps.map((s, i) => (
          <li key={s.label} className="relative flex gap-3 pb-5 last:pb-0">
            {i < steps.length - 1 && <span className="absolute top-6 left-[11px] h-[calc(100%-1rem)] w-0.5 bg-border" aria-hidden />}
            <span
              className={
                s.done
                  ? "grid size-6 shrink-0 place-items-center rounded-full bg-success text-caption font-bold text-white"
                  : s.current
                    ? "grid size-6 shrink-0 place-items-center rounded-full border-2 border-amber-400 bg-warning-soft"
                    : "grid size-6 shrink-0 place-items-center rounded-full border-2 border-input bg-card"
              }
              aria-hidden
            >
              {s.done ? "✓" : null}
            </span>
            <span className={s.current ? "text-body-sm font-bold" : s.done ? "text-body-sm" : "text-body-sm text-muted-foreground"}>
              {s.label}
              {s.current && <span className="sr-only"> (current step)</span>}
            </span>
          </li>
        ))}
      </ol>
      <Button asChild variant="secondary" className="w-full"><a href="/pending">Check again</a></Button>
      <LogOutButton />
    </AuthCard>
  );
}
