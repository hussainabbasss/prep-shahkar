"use client";

import { Menu } from "lucide-react";
import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { Lockup } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { adminNav, isActive, type AdminBadges } from "./nav-config";
import { UserMenu } from "./user-menu";

/** Admin shell: navy-900 sidebar so it's obvious you're in admin mode (styling.md §9.10). */
function AdminNav({ badges, onNavigate }: { badges: AdminBadges; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="scrollbar-thin-dark flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-4">
      {adminNav.map((g) => (
        <div key={g.group || "root"} className="flex flex-col gap-1">
          {g.group && <p className="px-3 pb-1 text-overline uppercase text-admin-sidebar-muted">{g.group}</p>}
          {g.items.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-10 items-center gap-3 rounded-md px-3 text-body-sm font-semibold transition-colors focus-visible:outline-amber-400",
                  active ? "bg-admin-sidebar-active text-white" : "text-admin-sidebar-muted hover:bg-white/5 hover:text-white",
                )}
              >
                {active && <span className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-amber-400" aria-hidden />}
                <item.icon className="size-5" aria-hidden />
                <span className="flex-1">{item.label}</span>
                {item.badge && badges[item.badge] > 0 ? (
                  <span className="tabular rounded-full bg-white/10 px-2 py-0.5 text-caption font-bold text-white">{badges[item.badge]}<span className="sr-only"> waiting</span></span>
                ) : null}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

export function AdminShell({ children, name, email, badges }: { children: React.ReactNode; name: string; email: string; badges: AdminBadges }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col bg-admin-sidebar text-admin-sidebar-foreground lg:flex">
        <div className="flex h-16 items-center gap-2 px-5">
          <Lockup size={28} variant="reversed" />
          <span className="rounded-xs bg-amber-400 px-1.5 py-0.5 text-micro font-extrabold tracking-wider text-neutral-900 uppercase">Admin</span>
        </div>
        <AdminNav badges={badges} />
      </aside>
      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b bg-background/90 px-4 backdrop-blur md:h-16 md:px-6">
          <div className="flex items-center gap-2 lg:hidden">
            <Button variant="ghost" size="icon" aria-label="Open menu" onClick={() => setOpen(true)}><Menu /></Button>
            <span className="rounded-xs bg-amber-400 px-1.5 py-0.5 text-micro font-extrabold tracking-wider text-neutral-900 uppercase">Admin</span>
          </div>
          <p className="hidden text-body-sm text-muted-foreground lg:block">Shahkar Prep admin</p>
          <div className="flex items-center gap-1">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex"><Link href="/app">View student app</Link></Button>
            <ThemeToggle />
            <UserMenu name={name} email={email} />
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 md:px-6 md:py-8">{children}</main>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 border-0 bg-admin-sidebar p-0 text-admin-sidebar-foreground">
          <SheetTitle className="flex h-16 items-center px-5"><Lockup size={28} variant="reversed" /></SheetTitle>
          <AdminNav badges={badges} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
    </div>
  );
}
