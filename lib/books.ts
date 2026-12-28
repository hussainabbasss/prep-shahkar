import type { BookId, BookOrder, OrderStatus, Profile, Settings } from "@/lib/types";

/** The printed books, the steps an order goes through and how each step is described. */
export const books: Record<BookId, { title: string; cover: string; text: string; points: string[] }> = {
  maths: {
    title: "IBA Maths Textbook", cover: "/books/maths.webp", text: "Every maths topic, solved by hand.",
    points: ["All 21 topics", "64 diagrams", "Worked examples from easy to test level", "Shortcuts that need no calculator"],
  },
  english: {
    title: "IBA English Textbook", cover: "/books/english.webp", text: "Reading and vocabulary, with the reason behind each answer.",
    points: ["Reading passages", "Fill in the blanks", "Synonyms and antonyms", "Worked examples with the clues marked"],
  },
  mock: {
    title: "IBA Mock Test", cover: "/books/grand-test.webp", text: "A full practice paper to sit at home with a pencil.",
    points: ["90 questions", "Maths and English", "Answer sheet to fill in", "Answer key with reasons"],
  },
};
export const bookIds = ["maths", "english", "mock"] as const satisfies readonly BookId[];

/** What someone can buy: one book, or all three together. */
export const productIds = ["pack", ...bookIds] as const;
export type ProductId = (typeof productIds)[number];
export const itemsOf = (p: ProductId): BookId[] => (p === "pack" ? [...bookIds] : [p]);
export const priceOf = (p: ProductId, s: Pick<Settings, "bookPack" | "bookPrices">) => (p === "pack" ? s.bookPack.price : s.bookPrices[p]);
export const isPack = (items: readonly BookId[]) => items.length === bookIds.length;
export const orderName = (items: readonly BookId[]) => (isPack(items) ? "Complete book pack" : items.map((i) => books[i].title).join(", "));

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
export function orderUpdate(o: { number: number; status: OrderStatus; summary?: string; courier?: string | null; tracking?: string | null; message?: string | null }) {
  const n = `#${o.number}`;
  const text = {
    placed: [`We got your book order ${n}`, "We're checking your payment now. We'll let you know once it's confirmed."],
    confirmed: [`Payment confirmed for order ${n}`, "We're getting your order ready."],
    packed: [`Order ${n} is packed`, "Your order is packed and will be sent soon."],
    shipped: [`Order ${n} is on the way`, "Your order has been sent."],
    delivered: [`Order ${n} was delivered`, "Your order has been delivered. All the best with your preparation."],
    cancelled: [`Order ${n} was cancelled`, "Your order was cancelled."],
  }[o.status];
  const courier = o.status === "shipped" ? [o.courier && `Courier: ${o.courier}`, o.tracking && `Tracking number: ${o.tracking}`].filter(Boolean).join("\n") : "";
  return { title: text[0], body: [text[1], o.summary, courier, o.message].filter(Boolean).join("\n\n") };
}
