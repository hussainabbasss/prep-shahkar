import { BookOpenCheck, ListChecks, type LucideIcon } from "lucide-react";

import Link from "@/components/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type Props = { attemptId: string; score: number; max: number; missed: number; weakest?: { id: string; name: string; accuracy: number }; children?: React.ReactNode };

/** Under a mock result: what to do next to score higher. The books (`children`) come last, after the free steps. */
export function ImproveBox({ attemptId, score, max, missed, weakest, children }: Props) {
  return (
    <Card role="region" aria-labelledby="improve" className="gap-5 border-navy-200 dark:border-navy-600">
      <h2 id="improve" className="text-h3-m md:text-h3">You scored <span className="tabular">{score}/{max}</span>. Here&apos;s how to improve it.</h2>
      <ul className="flex flex-col divide-y">
        {missed > 0 && (
          <Step icon={ListChecks} title={`Go through the ${missed} question${missed === 1 ? "" : "s"} you missed`} text="Each one has a worked solution, so you can see where it went wrong." href={`/app/attempt/${attemptId}/review`} action="See solutions" />
        )}
        {weakest && (
          <Step icon={BookOpenCheck} title={`Practise ${weakest.name}`} text={`Your weakest topic in this mock, at ${weakest.accuracy}%.`} href={`/app/topicals/${weakest.id}`} action="Start practising" />
        )}
      </ul>
      {children && (
        <div className="flex flex-col gap-3">
          <p className="text-body-sm font-semibold">Then study it properly, on paper</p>
          {children}
        </div>
      )}
    </Card>
  );
}

function Step({ icon: Icon, title, text, href, action }: { icon: LucideIcon; title: string; text: string; href: string; action: string }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4 first:pt-0 last:pb-0">
      <span className="grid size-10 shrink-0 place-items-center rounded-md bg-secondary text-secondary-foreground"><Icon className="size-5" aria-hidden /></span>
      <div className="min-w-0 flex-1 basis-48">
        <p className="text-body-sm font-semibold">{title}</p>
        <p className="text-body-sm text-muted-foreground">{text}</p>
      </div>
      <Button asChild variant="secondary" size="sm"><Link href={href}>{action}</Link></Button>
    </li>
  );
}
