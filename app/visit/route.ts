import { randomUUID } from "node:crypto";

import { NextResponse, type NextRequest } from "next/server";

import { isMock } from "@/lib/auth/mock-flag";
import { allow, clientIp } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { VISIT_PATHS, VISITOR_COOKIE, VISITOR_ID } from "@/lib/visits";

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit/i;

/** Counts one page view. Always answers 204: a visitor never needs to know if counting failed. */
export async function POST(request: NextRequest) {
  const done = new NextResponse(null, { status: 204 });
  const path = (await request.text()).slice(0, 80);
  const site = request.headers.get("sec-fetch-site");
  const loggedIn = request.cookies.getAll().some((c) => /^sb-.+-auth-token(\.\d+)?$/.test(c.name));
  if (isMock || loggedIn || (site && site !== "same-origin") || !VISIT_PATHS.includes(path) || BOT.test(request.headers.get("user-agent") ?? "bot")) return done;
  // Generous, because a whole campus can share one address.
  if (!(await allow(`visit:${await clientIp()}`, 300, 60))) return done;

  const known = request.cookies.get(VISITOR_COOKIE)?.value;
  const visitor = known && VISITOR_ID.test(known) ? known : randomUUID();
  const { error } = await createAdminClient().rpc("record_view", { p_visitor: visitor, p_path: path });
  if (error) console.error("visit not counted:", error.message);
  else done.cookies.set(VISITOR_COOKIE, visitor, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 31_536_000 });
  return done;
}
