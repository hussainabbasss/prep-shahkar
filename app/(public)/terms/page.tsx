import type { Metadata } from "next";
import Link from "next/link";

import { ContactLink, LegalPage } from "@/components/public/legal-page";
import { BOOKS_REFUND } from "@/lib/books";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = { title: "Terms of use" };

export default async function TermsPage() {
  const { accessMonths, maxDevices, refundText } = await getSettings();
  const months = `${accessMonths} month${accessMonths === 1 ? "" : "s"}`;
  const devices = `${maxDevices} device${maxDevices === 1 ? "" : "s"}`;
  return (
    <LegalPage title="Terms of use" updated="28 December 2026">
      <p>These terms apply when you use Shahkar Prep or order books from us. By creating an account or placing an order, you agree to them. If you&apos;re under 18, ask a parent or guardian to read them and agree before you pay.</p>

      <h2>Not affiliated with IBA Karachi</h2>
      <p>Shahkar Prep is an independent practice platform. We are not affiliated with, endorsed by or connected to the Institute of Business Administration, Karachi. All questions are written by Shahkar Prep.</p>

      <h2>Your account</h2>
      <ul>
        <li>Give your real name and details that are correct, so we can match your payment to you.</li>
        <li>Your account is for you only. Don&apos;t share your login or sell access to it.</li>
        <li>You can be logged in on up to {devices} at a time.</li>
        <li>Keep your password private, and tell us if you think someone else has used your account.</li>
      </ul>

      <h2>Access</h2>
      <ul>
        <li>We check every payment by hand. Access starts when we approve yours and lasts {months}.</li>
        <li>If we can&apos;t verify your payment, we&apos;ll tell you why and you can send the details again.</li>
        <li>When your access ends, you can no longer open tests, practice or results.</li>
        <li>We may add, change or remove questions and features. If we find a mistake in a question, we correct it and may update your score.</li>
      </ul>

      <h2>Payments and refunds</h2>
      <p>You pay once, by transfer to one of the accounts shown when you register. There is no automatic renewal.</p>
      <p>{refundText}</p>
      <p>If you&apos;ve paid and your payment hasn&apos;t been approved yet, email us and we&apos;ll sort it out with you.</p>

      <h2>Printed books</h2>
      <ul>
        <li>The price shown when you order includes delivery.</li>
        <li>We send your books after we&apos;ve checked your payment. You can follow your order from the link in our emails, or on the My books page if you have an account.</li>
        <li>Make sure your address and phone number are correct. The courier uses them to reach you.</li>
      </ul>
      <p>{BOOKS_REFUND}</p>

      <h2>Our questions and books</h2>
      <p>The questions, solutions and books belong to Shahkar Prep. You can use them for your own preparation. Don&apos;t copy, post, share or sell them, including as screenshots or PDFs. PDF exports carry your name and email.</p>

      <h2>Scores and results</h2>
      <p>Predicted standings compare your mock scores with past cut-offs. They are estimates, not promises. IBA Karachi sets its own test, cut-offs and admission decisions, and we can&apos;t guarantee a score or a place.</p>

      <h2>If something goes wrong</h2>
      <p>We work to keep Shahkar Prep running and your answers saved, but we can&apos;t promise it will never be interrupted. If a problem on our side affects your test, tell us and we&apos;ll do our best to put it right.</p>
      <p>We may suspend an account that is shared, used to copy our content, or paid for with a false payment record. If you think we got it wrong, email us.</p>

      <h2>Changes to these terms</h2>
      <p>If we change these terms, we&apos;ll update this page and the date at the top. These terms follow the laws of Pakistan.</p>

      <h2>Contact</h2>
      <p>Email <ContactLink /> with any question. Our <Link href="/privacy">privacy page</Link> explains what we do with your information.</p>
    </LegalPage>
  );
}
