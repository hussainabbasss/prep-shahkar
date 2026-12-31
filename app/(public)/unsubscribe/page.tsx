import type { Metadata } from "next";

import { ContactLink, LegalPage } from "@/components/public/legal-page";
import { Button } from "@/components/ui/button";
import { validOptOut } from "@/lib/books-offer";

export const metadata: Metadata = { title: "Email offers", robots: { index: false }, referrer: "no-referrer" };

type Query = Record<"u" | "t" | "done" | "failed", string | undefined>;
export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<Query> }) {
  const q = await searchParams;
  if (q.done) return <LegalPage title="You won't get any more offers"><p>We&apos;ve taken you off the list. You&apos;ll still get emails about your account and your orders.</p></LegalPage>;
  if (q.failed || !validOptOut(q.u, q.t)) return <LegalPage title="This link didn't work"><p>Open the link in the email again, or write to <ContactLink /> and we&apos;ll take you off the list.</p></LegalPage>;
  return (
    <LegalPage title="Stop email offers?">
      <p>We won&apos;t email you about books or other offers. You&apos;ll still get emails about your account and your orders.</p>
      <form method="post" action={`/unsubscribe/confirm?${new URLSearchParams({ u: q.u!, t: q.t! })}`}><Button type="submit">Stop offers</Button></form>
    </LegalPage>
  );
}
