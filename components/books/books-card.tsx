import { Truck } from "lucide-react";
import Image from "next/image";

import { Badge } from "@/components/ui/badge";
import { bookIds, books } from "@/lib/books";
import { formatMoney } from "@/lib/format";
import type { Profile, Settings } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BuyBooks } from "./buy-books";

/** Fanned out like books in a hand: the outer two lean away from the middle one, which sits in front. */
const fan = ["z-0 -rotate-6 translate-x-[14%] translate-y-[4%]", "z-10 -translate-y-[2%]", "z-0 rotate-6 -translate-x-[14%] translate-y-[4%]"];

/** Full size, or `compact`: one slim row. Without a `profile` it's for visitors, who also give their email. */
export function BooksCard({ pack, accounts, profile, compact }: { compact?: boolean; pack: Settings["bookPack"]; accounts: Settings["paymentAccounts"]; profile?: Profile }) {
  const saving = pack.fullPrice - pack.price;
  const price = (
    <div className="flex flex-col gap-1.5">
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className={cn("tabular", compact ? "text-h4" : "text-h2-m md:text-h2")}>{formatMoney(pack.price)}</span>
      {saving > 0 && (
        <>
          <s className="tabular text-body-sm text-muted-foreground"><span className="sr-only">Was </span>{formatMoney(pack.fullPrice)}</s>
          <Badge tone="warning" size="sm">Save {formatMoney(saving)}</Badge>
        </>
      )}
    </p>
    <p className="flex items-center gap-1.5 text-body-sm font-semibold"><Truck className="size-4 text-success" aria-hidden /> Delivery included</p>
    </div>
  );
  const covers = bookIds.map((id) => books[id]).map((b, i) => (
    <li key={b.title} className={cn("relative w-1/3 max-w-44", fan[i])}>
      <Image src={b.cover} alt={b.title} width={560} height={792} unoptimized className={cn("h-auto w-full border border-white/30", compact ? "rounded-xs shadow-md" : "rounded-sm shadow-lg")} />
    </li>
  ));
  const buy = <BuyBooks product="pack" compact={compact} price={pack.price} accounts={accounts} person={profile && { fullName: profile.fullName, phone: profile.phone, city: profile.city }} />;
  if (compact) {
    return (
      <section aria-labelledby="book-pack" className="grid grid-cols-[112px_minmax(0,1fr)] items-center gap-x-4 gap-y-4 rounded-lg border bg-card p-4 sm:grid-cols-[136px_minmax(0,1fr)_auto] sm:gap-x-6 md:px-6">
        <ul className="flex items-center justify-center" aria-label="What's in the pack">{covers}</ul>
        <div className="flex min-w-0 flex-col gap-1.5">
          <h2 id="book-pack" className="text-h4">The complete book pack</h2>
          <p className="text-body-sm text-muted-foreground">Maths and English textbooks, plus a printed mock test.</p>
          {price}
        </div>
        <div className="col-span-2 sm:col-span-1">{buy}</div>
      </section>
    );
  }
  return (
    <section aria-labelledby="book-pack" className="grid overflow-hidden rounded-lg border border-navy-200 bg-card md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] dark:border-navy-600">
      <div className="flex flex-col justify-center gap-4 p-5 md:p-8">
        <div className="flex flex-col gap-1">
          <p className="text-overline text-muted-foreground uppercase">Printed books</p>
          <h2 id="book-pack" className="text-h3-m md:text-h3">The complete book pack</h2>
          <p className="text-body-sm text-muted-foreground">The Maths and English textbooks, plus a printed mock test to sit at home on paper.</p>
        </div>
        {price}
        {buy}
      </div>
      <ul className="order-first flex items-center justify-center overflow-hidden bg-secondary px-6 py-7 md:order-none md:px-8" aria-label="What's in the pack">
        {covers}
      </ul>
    </section>
  );
}
