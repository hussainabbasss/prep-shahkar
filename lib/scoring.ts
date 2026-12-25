import type { AttemptAnswer, Cutoff, PredictorBand, Question, SectionScore, SubjectKey, Test } from "@/lib/types";

/**
 * Scoring (overview §12). In production this runs server-side only (Postgres `score_attempt`);
 * this pure version powers the Step 1 UI and becomes the unit-tested reference in Step 7.
 */
export function scoreAttempt(test: Test, answers: AttemptAnswer[], bank: Map<string, Question>) {
  const bySection = new Map<SubjectKey, SectionScore>();
  for (const s of test.sections) {
    bySection.set(s.key, { key: s.key, score: 0, max: s.count * test.marksCorrect, correct: 0, wrong: 0, skipped: 0 });
  }
  for (const a of answers) {
    const q = bank.get(a.questionId);
    if (!q) continue;
    const sec = bySection.get(q.subject);
    if (!sec) continue;
    if (a.selected === null) {
      sec.skipped++;
      sec.score += test.marksSkipped;
    } else if (a.selected === q.correctOption) {
      sec.correct++;
      sec.score += test.marksCorrect;
    } else {
      sec.wrong++;
      sec.score += test.marksWrong;
    }
  }
  const sections = [...bySection.values()];
  const sum = (k: "score" | "max" | "correct" | "wrong" | "skipped") => sections.reduce((t, s) => t + s[k], 0);
  return {
    sections,
    total: sum("score"),
    max: sum("max"),
    correct: sum("correct"),
    wrong: sum("wrong"),
    skipped: sum("skipped"),
  };
}

/** Predictor (overview §6.9, §12). Any section under its cut-off is Below; otherwise the total decides. */
export function predict(
  cutoff: Cutoff,
  sections: SectionScore[],
  total: number,
  maxTotal: number,
  band = 30,
): { band: PredictorBand; scaledTotal: number; gap: number } {
  const scale = cutoff.totalMax / maxTotal;
  const scaledTotal = Math.round(total * scale);
  const maths = sections.find((s) => s.key === "maths");
  const english = sections.find((s) => s.key === "english");
  const mathsScaled = maths ? Math.round(maths.score * (cutoff.mathsMax / maths.max)) : 0;
  const englishScaled = english ? Math.round(english.score * (cutoff.englishMax / english.max)) : 0;
  const gap = scaledTotal - cutoff.totalCutoff;
  if ((maths && mathsScaled < cutoff.mathsCutoff) || (english && englishScaled < cutoff.englishCutoff)) {
    return { band: "below", scaledTotal, gap };
  }
  if (gap >= band) return { band: "safe", scaledTotal, gap };
  if (gap < -band) return { band: "below", scaledTotal, gap };
  return { band: "borderline", scaledTotal, gap };
}
