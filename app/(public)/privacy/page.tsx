import type { Metadata } from "next";

import { ContactLink, LegalPage } from "@/components/public/legal-page";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy" updated="31 December 2026">
      <p>This page explains what information Shahkar Prep keeps about you, why we need it and who can see it. We don&apos;t sell your information or show ads.</p>

      <h2>What we store and why</h2>
      <ul>
        <li><strong>Your registration details:</strong> name, email, phone, city, school or college, target program and test round, and a referral code if you use one. We use them to run your account and contact you. We may email you about our books and other offers, and every one of those emails has a link to stop them.</li>
        <li><strong>Your payments:</strong> the method, amount, transaction ID and screenshot, so we can check that your payment arrived. A screenshot may show your account name or number, so you can cover anything we don&apos;t need.</li>
        <li><strong>Book orders:</strong> the name, email, phone number, delivery address, courier note and payment details you give us, to check your payment, deliver your books and update you. We keep these even if you order without an account. Anyone with your order&apos;s private link can see its status, your name and city.</li>
        <li><strong>Your practice:</strong> your tests, answers, scores and time spent, to show your results and progress. We also use answers from all students to find questions that need fixing.</li>
        <li><strong>Your messages:</strong> feedback, question reports and emails you send us, with anything you attach, so we can reply.</li>
        <li><strong>Your logins:</strong> the device type, IP address and time, to enforce the device limit and protect your account.</li>
        <li><strong>Visits to our public pages:</strong> which pages are opened, using a random ID. If you register, we link those visits to your account, to see how many visitors become students.</li>
      </ul>
      <p>Your password is stored in scrambled form. We can&apos;t see it.</p>

      <h2>Cookies</h2>
      <ul>
        <li>Login cookies keep you signed in.</li>
        <li>A visitor cookie holds the random ID described above and lasts up to a year.</li>
        <li>If you close the book pack card on your home page, a cookie remembers that for up to a year.</li>
      </ul>
      <p>During a test, answers that haven&apos;t been saved yet are also kept in your browser, so a lost connection doesn&apos;t lose them. We don&apos;t use advertising cookies.</p>

      <h2>Who can see it</h2>
      <p>You can see your own account, and Shahkar Prep admins can see it to run the service. These companies also handle some of it for us:</p>
      <ul>
        <li><strong>Supabase</strong> stores our database, logins and uploaded images.</li>
        <li><strong>Netlify</strong> hosts the website.</li>
        <li><strong>Resend</strong> sends our emails and receives the ones you send us.</li>
        <li><strong>The courier</strong> delivering your books gets your name, phone number and address.</li>
      </ul>
      <p>Their servers may be outside Pakistan. We may also share information if the law requires it.</p>
      <p>We don&apos;t share your information with IBA Karachi or any other institution.</p>

      <h2>How long we keep it</h2>
      <p>We keep your account, results and payment records after your access ends, so they&apos;re there if you come back. You can ask us to delete them at any time.</p>

      <h2>Your choices</h2>
      <p>Email <ContactLink /> from the address on your account or book order to:</p>
      <ul>
        <li>get a copy of the information we hold about you</li>
        <li>correct something that&apos;s wrong</li>
        <li>delete your account. This removes your results too and can&apos;t be undone. We may keep a basic record of your payments for our accounts.</li>
      </ul>
      <p>If you&apos;re under 18, your parent or guardian can ask for you.</p>

      <h2>Changes</h2>
      <p>If we change how we use your information, we&apos;ll update this page and the date at the top.</p>
    </LegalPage>
  );
}
