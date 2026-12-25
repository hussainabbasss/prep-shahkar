"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { saveAnswers } from "@/lib/actions/student";
import type { AttemptAnswer } from "@/lib/types";

export type SaveState = "saved" | "saving" | "offline";
const RETRY_MS = 5000;

/**
 * Keeps an attempt's answers and saves them.
 * Anything the server hasn't confirmed is also kept in this browser, so a refresh, a crash or a lost connection
 * doesn't lose it: it's sent again on the next load. `onClosed` runs when the server says the test is over.
 */
export function useAttempt(attemptId: string, initial: AttemptAnswer[], onClosed: () => void) {
  const store = `shahkar:attempt:${attemptId}`;
  const [answers, setAnswers] = useState(initial);
  const [save, setSave] = useState<SaveState>("saved");
  const latest = useRef(initial);
  const unsaved = useRef(new Map<string, AttemptAnswer>());
  const sending = useRef<Promise<void> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const closed = useRef(false);

  const remember = useCallback(() => {
    try {
      if (unsaved.current.size) localStorage.setItem(store, JSON.stringify([...unsaved.current.values()]));
      else localStorage.removeItem(store);
    } catch { /* private browsing or full storage: the server copy still works */ }
  }, [store]);

  /** Sends everything unsaved. Resolves true once the server has it all. */
  const flush = useCallback(async (): Promise<boolean> => {
    clearTimeout(timer.current);
    if (sending.current) await sending.current;
    if (closed.current || !unsaved.current.size) return unsaved.current.size === 0;
    const batch = [...unsaved.current.values()];
    setSave("saving");
    let ok = false;
    sending.current = saveAnswers(attemptId, batch)
      .then((r) => {
        ok = r.ok;
        if (!r.ok && r.closed && !closed.current) {
          closed.current = true;
          unsaved.current.clear();
          onClosed();
        }
      })
      .catch(() => { ok = false; }) // offline or the server is down: retried below
      .finally(() => { sending.current = null; });
    await sending.current;
    // Drop only what was sent and hasn't changed since.
    if (ok) for (const a of batch) if (unsaved.current.get(a.questionId) === a) unsaved.current.delete(a.questionId);
    remember();
    if (unsaved.current.size && !closed.current) timer.current = setTimeout(() => void flush(), ok ? 700 : RETRY_MS);
    setSave(ok || closed.current ? (unsaved.current.size ? "saving" : "saved") : "offline");
    return unsaved.current.size === 0;
  }, [attemptId, onClosed, remember]);

  const update = useCallback(
    (index: number, patch: (a: AttemptAnswer) => Partial<AttemptAnswer>, wait = 700) => {
      const next = { ...latest.current[index], ...patch(latest.current[index]) };
      latest.current = latest.current.map((a, i) => (i === index ? next : a));
      unsaved.current.set(next.questionId, next);
      setAnswers(latest.current);
      remember();
      setSave((s) => (s === "offline" ? s : "saving"));
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), wait);
    },
    [flush, remember],
  );

  useEffect(() => {
    // Pick up anything an earlier visit couldn't send.
    try {
      const kept = JSON.parse(localStorage.getItem(store) ?? "[]") as AttemptAnswer[];
      const mine = kept.filter((k) => latest.current.some((a) => a.questionId === k.questionId));
      if (mine.length) {
        mine.forEach((k) => unsaved.current.set(k.questionId, k));
        latest.current = latest.current.map((a) => unsaved.current.get(a.questionId) ?? a);
        setAnswers(latest.current);
        void flush();
      }
    } catch { /* unreadable: the server copy wins */ }
    const online = () => void flush();
    window.addEventListener("online", online);
    return () => {
      window.removeEventListener("online", online);
      clearTimeout(timer.current);
    };
  }, [store, flush]);

  return { answers, save, update, flush };
}
