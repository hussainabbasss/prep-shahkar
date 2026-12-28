import { BookOpen } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";

import { BooksCard } from "@/components/books/books-card";
import { ProductCard } from "@/components/books/product-card";
import { LateScripts } from "@/components/late-scripts";
import { EmptyState } from "@/components/product/feedback";
import { ContactLink } from "@/components/public/legal-page";
import { BOOKS_REFUND, bookIds } from "@/lib/books";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = {
  title: "Study material",
  description: "Printed Maths and English textbooks and a full mock test for the IBA Karachi aptitude test. Buy one, or all three as a pack, with delivery included.",
};

const inside = [
  { src: "/books/inside-diagram.webp", w: 900, h: 1023, alt: "Squares drawn on the sides of a 3, 4, 5 triangle, showing that 9 plus 16 is 25.", text: "Diagrams that show why it works" },
  { src: "/books/inside-maths.webp", w: 900, h: 384, alt: "A handwritten solution of 3(x − 4) = 2x + 5, one line at a time, ending in x = 17.", text: "Maths worked out by hand" },
  { src: "/books/inside-english.webp", w: 900, h: 331, alt: "A handwritten solution that marks the clue word but, crosses out early and chooses late.", text: "English with the clues marked" },
];
const steps = [
  ["Choose your books", "Add your delivery address and phone number."],
  ["Pay and upload a screenshot", "Send the money to one of our accounts. We check every payment by hand."],
  ["Follow your order", "We email you a tracking link, then an update each time your order moves."],
];

/** The shop: open to everyone, with or without an account. */
export default async function StudyMaterialPage() {
  const { bookPack, bookPrices, paymentAccounts } = await getSettings();
  // Here the single prices are on the same page, so the saving is measured against them.
  const separately = Math.max(bookPack.price, bookIds.reduce((n, id) => n + bookPrices[id], 0));
  return (
    <LateScripts>
    <div className="mx-auto flex max-w-page flex-col gap-14 px-4 py-10 md:gap-20 md:px-6 md:py-16">
      <div className="flex flex-col gap-8 md:gap-10">
        <header className="flex max-w-2xl flex-col gap-3">
          <h1 className="text-h1-m text-balance md:text-h1 lg:text-display">Study for the IBA test on paper</h1>
          <p className="text-lead text-muted-foreground">Buy one book, or get all three together for less. You don&apos;t need an account to order.</p>
        </header>
        {bookPack.open ? (
          <>
            <BooksCard pack={{ ...bookPack, fullPrice: separately }} accounts={paymentAccounts} />
            <section aria-labelledby="single-books" className="flex flex-col gap-5">
              <h2 id="single-books" className="text-h3-m md:text-h3">Buy them separately</h2>
              <ul className="grid gap-5 md:grid-cols-3 md:gap-6">
                {bookIds.map((id) => <li key={id}><ProductCard id={id} price={bookPrices[id]} accounts={paymentAccounts} /></li>)}
              </ul>
            </section>
          </>
        ) : <EmptyState icon={BookOpen} title="Orders are closed right now" description="Check back soon." />}
      </div>

      <section aria-labelledby="look-inside" className="flex flex-col gap-6">
        <h2 id="look-inside" className="text-h2-m md:text-h2">Look inside</h2>
        <ul className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:gap-x-10">
          {inside.map((p) => (
            <li key={p.src} className="first:md:row-span-2">
              <figure className="flex flex-col gap-3">
                <Image src={p.src} alt={p.alt} width={p.w} height={p.h} unoptimized className="h-auto w-full rounded-sm border bg-white" />
                <figcaption className="text-body-sm font-semibold">{p.text}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="ordering" className="flex flex-col gap-6 border-t pt-10 md:pt-14">
        <h2 id="ordering" className="text-h2-m md:text-h2">How ordering works</h2>
        <ol className="grid gap-6 md:grid-cols-3">
          {steps.map(([title, text], i) => (
            <li key={title} className="flex gap-4">
              <span className="tabular grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-body-sm font-bold text-secondary-foreground" aria-hidden>{i + 1}</span>
              <div className="flex flex-col gap-1"><h3 className="text-h4">{title}</h3><p className="text-body-sm text-muted-foreground">{text}</p></div>
            </li>
          ))}
        </ol>
        <p className="max-w-prose text-body-sm text-muted-foreground [&_a]:font-semibold [&_a]:text-info [&_a]:underline [&_a]:underline-offset-4">{BOOKS_REFUND} Questions? Email <ContactLink />. Shahkar Prep is not affiliated with IBA Karachi.</p>
      </section>
    </div>
    </LateScripts>
  );
}
