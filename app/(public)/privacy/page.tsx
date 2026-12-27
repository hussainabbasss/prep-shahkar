import type { Metadata } from "next";

import { InlineAlert } from "@/components/product/feedback";
import { LegalPage } from "@/components/public/legal-page";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy" updated="4 December 2026">
      <InlineAlert tone="warning" title="Draft for review">
        This is placeholder text for the prototype. The final policy is part of roadmap Step 6.
      </InlineAlert>
      <h2>What we store</h2>
      <ul>
        <li>Your registration details: name, email, phone, city, school, target program.</li>
        <li>If you order books: your delivery address and payment details.</li>
        <li>Your payment screenshot and transaction ID, to verify your payment.</li>
        <li>Your attempts, answers and time spent, to show your results and progress.</li>
        <li>Device names and IP addresses of your logged-in sessions, to enforce the 2-device limit.</li>
        <li>Which of our public pages you open, using a random ID in a cookie that lasts up to a year. If you register, we link those visits to your account, to see how many visitors become students.</li>
      </ul>
      <h2>Who can see it</h2>
      <p>Only you and Shahkar Prep admins. We never sell your data.</p>
      <h2>Not affiliated with IBA Karachi</h2>
      <p>We don&apos;t share your data with IBA Karachi or any other institution.</p>
    </LegalPage>
  );
}
