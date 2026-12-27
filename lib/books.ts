import type { BookOrder, OrderStatus, Profile, Settings } from "@/lib/types";

/** The book pack: what's in it, the steps an order goes through and how each step is described. */
export const packBooks = [
  { title: "IBA Maths textbook", cover: "/books/maths.webp" },
  { title: "IBA English textbook", cover: "/books/english.webp" },
  { title: "Grand Test", cover: "/books/grand-test.webp" },
] as const;

/**
 * Whether the home and result pages offer the books: from two days after approval, so new students get to know the
 * course first, until they've bought them. My books sells from day one. Admins skip the wait.
 */
const OFFER_AFTER_DAYS = 2;
export const offerBooks = (p: Pick<Profile, "role" | "approvedAt">, pack: Settings["bookPack"], orders: Pick<BookOrder, "status">[] | null, now = Date.now()) =>
  pack.open && !!orders?.every((o) => o.status === "cancelled") &&
  (p.role === "admin" || (!!p.approvedAt && now - new Date(p.approvedAt).getTime() >= OFFER_AFTER_DAYS * 86_400_000));

/** The rule for books, shown before paying, on My books and in the terms. */
export const BOOKS_REFUND = "If your books arrive damaged or we send the wrong ones, tell us within 7 days of delivery and we'll replace them for free. We don't accept other returns or give refunds on books.";

/** Holds the ID of the student who closed the big card, so someone else on the same device still sees it. */
export const BOOKS_COOKIE = "books_small";

export const orderSteps = ["placed", "confirmed", "packed", "shipped", "delivered"] as const satisfies readonly OrderStatus[];
/** When the admin confirmed the money for an order. Null while it's waiting to be checked or after it's cancelled, so it isn't a sale. */
export const soldAt = (o: Pick<BookOrder, "status" | "history" | "createdAt">) =>
  o.status === "placed" || o.status === "cancelled" ? null : new Date(o.history.find((h) => h.status !== "placed" && h.status !== "cancelled")?.at ?? o.createdAt);

export const orderStatuses = [...orderSteps, "cancelled"] as const;
export const stepLabels: Record<OrderStatus, string> = {
  placed: "Order placed", confirmed: "Payment confirmed", packed: "Packed", shipped: "On the way", delivered: "Delivered", cancelled: "Cancelled",
};
export const isActive = (o: Pick<BookOrder, "status">) => o.status !== "delivered" && o.status !== "cancelled";

/** The same words in the bell and in emails. */
export function orderUpdate(o: { number: number; status: OrderStatus; courier?: string | null; tracking?: string | null; message?: string | null }) {
  const n = `#${o.number}`;
  const text = {
    placed: [`We got your book order ${n}`, "We're checking your payment now. We'll let you know once it's confirmed."],
    confirmed: [`Payment confirmed for order ${n}`, "We're getting your books ready."],
    packed: [`Order ${n} is packed`, "Your books are packed and will be sent soon."],
    shipped: [`Order ${n} is on the way`, "Your books have been sent."],
    delivered: [`Order ${n} was delivered`, "Your books have been delivered. Start with the topic you find hardest."],
    cancelled: [`Order ${n} was cancelled`, "Your book order was cancelled."],
  }[o.status];
  const courier = o.status === "shipped" ? [o.courier && `Courier: ${o.courier}`, o.tracking && `Tracking number: ${o.tracking}`].filter(Boolean).join("\n") : "";
  return { title: text[0], body: [text[1], courier, o.message].filter(Boolean).join("\n\n") };
}
