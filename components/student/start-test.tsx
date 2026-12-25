"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { startTest } from "@/lib/actions/student";
import { useAction } from "@/lib/hooks/use-action";

/** Starts an attempt (or reopens the unfinished one) and goes to it. */
export function StartTest({ testId, children, ...props }: { testId: string } & React.ComponentProps<typeof Button>) {
  const router = useRouter();
  const { pending, run } = useAction();
  const [going, setGoing] = useState(false);
  return (
    <Button {...props} loading={pending || going} onClick={() => run(() => startTest(testId), ({ to }) => { setGoing(true); router.push(to); })}>
      {children}
    </Button>
  );
}
