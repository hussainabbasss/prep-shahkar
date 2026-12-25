import { Mail } from "lucide-react";
import type { Metadata } from "next";

import { LegalPage } from "@/components/public/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <LegalPage title="Contact us" updated="4 December 2026">
      <p>Questions about payments, your account or a question in a mock? Email us and we&apos;ll reply within one working day.</p>
      <p>
        <a href={`mailto:${site.supportEmail}`} className="inline-flex items-center gap-2 font-semibold text-info hover:underline">
          <Mail className="size-5" aria-hidden /> {site.supportEmail}
        </a>
      </p>
      <p>Already a student? You can also send feedback from inside the app, under Feedback.</p>
    </LegalPage>
  );
}
