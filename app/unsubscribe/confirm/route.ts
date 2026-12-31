import { NextResponse, type NextRequest } from "next/server";

import { optOut, validOptOut } from "@/lib/books-offer";
import { siteUrl } from "@/lib/email-template";

/** Used by our own page and by the "Unsubscribe" button email apps show. Only a POST counts, because apps open links to check them. */
export async function POST(request: NextRequest) {
  const q = request.nextUrl.searchParams, user = q.get("u");
  const done = validOptOut(user, q.get("t")) && (await optOut(user));
  return NextResponse.redirect(`${siteUrl()}/unsubscribe?${done ? "done=1" : "failed=1"}`, 303);
}
export const GET = (request: NextRequest) => NextResponse.redirect(`${siteUrl()}/unsubscribe${request.nextUrl.search}`);
