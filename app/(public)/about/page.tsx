import type { Metadata } from "next";

import { LegalPage } from "@/components/public/legal-page";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <LegalPage title="About Shahkar Prep" updated="4 December 2026">
      <p>
        Shahkar Prep helps students prepare for the IBA Karachi undergraduate aptitude test. The real paper has no
        calculator, so everything here is built around solving by hand: full-length timed mocks, topic practice with
        worked solutions that never need a calculator, and drills to build your speed.
      </p>
      <h2>What we believe</h2>
      <ul>
        <li>Practice should feel like the real test, down to the timer.</li>
        <li>A score is only useful if it tells you what to fix next.</li>
        <li>Every question deserves a clear, worked solution.</li>
      </ul>
      <h2>Independent</h2>
      <p>Shahkar Prep is not affiliated with IBA Karachi. All questions are written by our team.</p>
    </LegalPage>
  );
}
