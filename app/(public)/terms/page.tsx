import type { Metadata } from "next";

import { InlineAlert } from "@/components/product/feedback";
import { LegalPage } from "@/components/public/legal-page";
import { BOOKS_REFUND } from "@/lib/books";

export const metadata: Metadata = { title: "Terms of use" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" updated="28 December 2026">
      <InlineAlert tone="warning" title="Draft for review">
        This is placeholder text for the prototype. Final terms need to be written and checked before launch.
      </InlineAlert>
      <h2>Not affiliated with IBA Karachi</h2>
      <p>Shahkar Prep is an independent practice platform. We are not affiliated with, endorsed by or connected to the Institute of Business Administration, Karachi. All questions are written by Shahkar Prep.</p>
      <h2>Access</h2>
      <ul>
        <li>Access starts when we approve your payment and lasts 6 months.</li>
        <li>Your account is for you only. It can be logged in on up to 2 devices at a time.</li>
        <li>We may suspend accounts that are shared.</li>
      </ul>
      <h2>Payments and refunds</h2>
      <p>Refunds are not applicable once your payment has been approved.</p>
      <h2>Printed books</h2>
      <p>{BOOKS_REFUND}</p>
      <h2>Content</h2>
      <p>Questions and explanations belong to Shahkar Prep. PDF exports are for your personal revision and carry your name and email.</p>
    </LegalPage>
  );
}
