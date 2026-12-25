"use client";

import { LogOut, MoreHorizontal } from "lucide-react";
import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { LogoMark, Lockup } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { logOut } from "@/lib/auth/actions";
import type { Notification, Profile } from "@/lib/types";
import { cn } from "@/lib/utils";
import { isActive, studentNav, studentTabs } from "./nav-config";
import { NotificationsBell } from "./notifications-bell";
import { UserMenu } from "./user-menu";

/** Student panel shell: sidebar on lg+, bottom tabs below (styling.md §9.10). */
export function StudentShell({
  children,
  profile,
  notifications,
}: {
  children: React.ReactNode;
  profile: Profile;
  notifications: Notification[];
}) {
  const pathname = usePathname();
  const [more, setMore] = useState(false);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-card focus:px-4 focus:py-2">
        Skip to content
      </a>
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r bg-card lg:flex">
        <div className="flex h-16 items-center px-5">
          <Link href="/app" aria-label="Shahkar Prep home"><Lockup size={30} /></Link>
        </div>
        <nav aria-label="Student" className="scrollbar-thin flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-4">
          {studentNav.map((g) => (
            <div key={g.group || "root"} className="flex flex-col gap-1">
              {g.group && <p className="px-3 pb-1 text-overline uppercase text-muted-foreground">{g.group}</p>}
              {g.items.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex h-10 items-center gap-3 rounded-md px-3 text-body-sm font-semibold transition-colors",
                      active ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {active && <span className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-primary dark:bg-navy-300" aria-hidden />}
                    <item.icon className="size-5" aria-hidden />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="border-t p-4">
          <p className="text-caption text-muted-foreground">Access until</p>
          <p className="text-body-sm font-semibold">
            {profile.accessExpiresAt ? new Date(profile.accessExpiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "—"}
          </p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b bg-background/90 px-4 backdrop-blur md:h-16 md:px-6">
          <Link href="/app" className="lg:hidden" aria-label="Home"><LogoMark size={30} /></Link>
          <p className="hidden text-body-sm text-muted-foreground lg:block">
            Target: <span className="font-semibold text-foreground">{profile.targetProgram}</span> · Round {profile.targetRound}
          </p>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <NotificationsBell items={notifications} />
            <UserMenu name={profile.fullName} email={profile.email} profileHref="/app/profile" />
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-28 md:px-6 md:pt-8 lg:pb-12">
          {children}
        </main>

        <footer className="hidden border-t px-6 py-4 text-caption text-muted-foreground lg:block">
          Shahkar Prep · Not affiliated with IBA Karachi
        </footer>
      </div>

      {/* Mobile bottom tabs */}
      <nav aria-label="Student" className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t bg-card lg:hidden">
        <ul className="grid grid-cols-5">
          {studentTabs.map((t) => {
            const active = isActive(pathname, t.href) || (t.href === "/app/topicals" && pathname.startsWith("/app/drills"));
            return (
              <li key={t.href}>
                <Link
                  href={t.href}
                  aria-current={active ? "page" : undefined}
                  className={cn("flex h-16 flex-col items-center justify-center gap-1 text-micro font-semibold", active ? "text-primary dark:text-navy-200" : "text-muted-foreground")}
                >
                  <t.icon className={cn("size-5", active && "stroke-[2.25]")} aria-hidden />
                  {t.label}
                </Link>
              </li>
            );
          })}
          <li>
            <button onClick={() => setMore(true)} className="flex h-16 w-full flex-col items-center justify-center gap-1 text-micro font-semibold text-muted-foreground">
              <MoreHorizontal className="size-5" aria-hidden /> More
            </button>
          </li>
        </ul>
      </nav>
      <Sheet open={more} onOpenChange={setMore}>
        <SheetContent side="bottom" className="rounded-t-xl">
          <SheetHeader><SheetTitle>More</SheetTitle></SheetHeader>
          <ul className="grid grid-cols-3 gap-2 px-4 pb-6">
            {studentNav.flatMap((g) => g.items).filter((i) => !studentTabs.some((t) => t.href === i.href)).map((i) => (
              <li key={i.href}>
                <Link href={i.href} onClick={() => setMore(false)} className="flex h-20 flex-col items-center justify-center gap-2 rounded-md bg-muted text-center text-caption font-semibold">
                  <i.icon className="size-5" aria-hidden /> {i.label}
                </Link>
              </li>
            ))}
            <li>
              <form action={logOut}>
                <button type="submit" className="flex h-20 w-full flex-col items-center justify-center gap-2 rounded-md bg-muted text-caption font-semibold">
                  <LogOut className="size-5" aria-hidden /> Log out
                </button>
              </form>
            </li>
          </ul>
        </SheetContent>
      </Sheet>
    </div>
  );
}
