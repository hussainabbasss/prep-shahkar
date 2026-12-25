import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

import { MOCK_COOKIE, mockAccess } from "@/lib/auth/mock";
import { isMock } from "@/lib/auth/mock-flag";
import { homeFor, mayOpen } from "@/lib/auth/routes";
import { supabaseEnv } from "@/lib/supabase/env";

/** Keeps the session fresh and sends every account to the pages its status allows (overview §2, §9). */
export async function middleware(request: NextRequest, event: NextFetchEvent) {
  const path = request.nextUrl.pathname;
  const guestPage = path === "/login" || path === "/register";
  if (isMock) {
    const access = mockAccess(request.cookies.get(MOCK_COOKIE)?.value);
    if (!access) return guestPage ? NextResponse.next() : NextResponse.redirect(new URL("/login", request.url));
    return mayOpen(access, path) ? NextResponse.next() : NextResponse.redirect(new URL(homeFor(access), request.url));
  }
  const { url, publishableKey } = supabaseEnv();
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const go = (to: string, params: Record<string, string> = {}) => {
    const target = new URL(to, request.url);
    Object.entries(params).forEach(([k, v]) => target.searchParams.set(k, v));
    const redirect = NextResponse.redirect(target);
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  };
  const toLogin = (params: Record<string, string> = {}) => (guestPage ? response : go("/login", params));

  const unavailable = () => (guestPage ? response : new NextResponse("Shahkar Prep is temporarily unavailable. Please refresh in a minute.", { status: 503 }));

  const { data, error } = await supabase.auth.getClaims();
  if (error?.name === "AuthRetryableFetchError") return unavailable(); // Supabase unreachable, not logged out
  const claims = data?.claims;
  if (!claims) return toLogin(/^\/(app|admin)\//.test(path) ? { next: path } : {});

  const [profile, session] = await Promise.all([
    supabase.from("profiles").select("role, status, access_expires_at").eq("id", claims.sub).maybeSingle(),
    supabase.from("user_sessions").select("last_seen_at, revoked_at").eq("session_id", claims.session_id).maybeSingle(),
  ]);
  if (profile.error || session.error) return unavailable();
  if (!profile.data || !session.data) return toLogin(); // login was never finished
  if (session.data.revoked_at) {
    await supabase.auth.signOut({ scope: "local" });
    return toLogin({ reason: "device" });
  }

  const secret = process.env.SUPABASE_SECRET_KEY;
  if (secret && Date.now() - new Date(session.data.last_seen_at).getTime() > 5 * 60_000) {
    const admin = createClient(url, secret, { auth: { persistSession: false } });
    event.waitUntil(Promise.resolve(admin.from("user_sessions").update({ last_seen_at: new Date().toISOString() }).eq("session_id", claims.session_id)));
  }

  return mayOpen(profile.data, path) ? response : go(homeFor(profile.data));
}

export const config = {
  matcher: ["/app/:path*", "/admin/:path*", "/login", "/register", "/pending", "/resubmit", "/expired", "/suspended"],
};
