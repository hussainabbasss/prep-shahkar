"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

type Outcome = { ok: true } | { ok: false; message: string };

/** Runs a server action. `done` only runs if it saved; otherwise the reason is shown and nothing on screen changes. */
export function useAction() {
  const [pending, start] = useTransition();
  const run = <R extends Outcome>(action: () => Promise<R>, done: (result: Extract<R, { ok: true }>) => void) =>
    start(async () => {
      try {
        const result = await action();
        if (result.ok) done(result as Extract<R, { ok: true }>);
        else toast.error(result.message);
      } catch {
        toast.error("We couldn't reach the server. Check your connection and try again.");
      }
    });
  return { pending, run };
}

/** State that starts from the server's value and follows it when fresh data arrives after a save. */
export function useSynced<T>(value: T) {
  const [state, setState] = useState(value);
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setState(value);
  }
  return [state, setState] as const;
}
