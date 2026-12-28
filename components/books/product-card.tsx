import { Check, Truck } from "lucide-react";
import Image from "next/image";

import { books } from "@/lib/books";
import { formatMoney } from "@/lib/format";
import type { BookId, Settings } from "@/lib/types";
import { BuyBooks } from "./buy-books";

/** One book on the Study material page. */
export function ProductCard({ id, price, accounts }: { id: BookId; price: number; accounts: Settings["paymentAccounts"] }) {
  const b = books[id];
  return (
    <article aria-labelledby={`book-${id}`} className="flex h-full flex-col overflow-hidden rounded-lg border bg-card">
      <div className="flex justify-center bg-secondary px-6 py-8">
        <Image src={b.cover} alt={`Cover of the ${b.title}`} width={560} height={792} unoptimized className="h-auto w-44 rounded-sm border border-white/30 shadow-lg md:w-48" />
      </div>
      <div className="flex flex-1 flex-col gap-5 p-5 md:p-6">
        <div className="flex flex-col gap-1">
          <h3 id={`book-${id}`} className="text-h4">{b.title}</h3>
          <p className="text-body-sm text-muted-foreground">{b.text}</p>
        </div>
        <ul className="flex flex-col gap-2 text-body-sm">
          {b.points.map((p) => <li key={p} className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" strokeWidth={2.5} aria-hidden /> {p}</li>)}
        </ul>
        <div className="mt-auto flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <p className="tabular text-h3-m md:text-h3">{formatMoney(price)}</p>
            <p className="flex items-center gap-1.5 text-body-sm font-semibold"><Truck className="size-4 text-success" aria-hidden /> Delivery included</p>
          </div>
          <BuyBooks wide product={id} price={price} accounts={accounts} />
        </div>
      </div>
    </article>
  );
}
