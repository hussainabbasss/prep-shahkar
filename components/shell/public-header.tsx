"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { Lockup } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const links = [
  { id: "features", label: "Features" },
  { id: "pricing", label: "Pricing" },
  { id: "faq", label: "FAQ" },
];

const shop = { href: "/study-material", label: "Study material" };

/**
 * Public navbar: sticky; gains a border and blur once the page scrolls.
 * On the landing page it highlights the section you're reading (a pill slides between links)
 * and shows a thin reading-progress line. Smooth scrolling comes from globals.css.
 */
export function PublicHeader() {
  const pathname = usePathname();
  const onLanding = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const lockUntil = useRef(0);

  // Scroll state, scroll-spy and progress, batched per animation frame
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      setScrolled(y > 8);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (progress.current) progress.current.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
      if (!onLanding || Date.now() < lockUntil.current) return;
      const probe = window.innerHeight * 0.35;
      let current: string | null = null;
      for (const l of links) {
        const el = document.getElementById(l.id);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.top <= probe && r.bottom > probe) current = l.id;
      }
      // At the very bottom the last section wins even if it is short
      if (max > 0 && y >= max - 4) current = links[links.length - 1].id;
      setActive(current);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [onLanding]);

  // Move the pill under the active link
  useLayoutEffect(() => {
    const el = active ? linkRefs.current[active] : null;
    setPill(el ? { left: el.offsetLeft, width: el.offsetWidth } : null);
  }, [active]);

  const choose = (id: string) => {
    // While the smooth scroll runs, keep the clicked link highlighted instead of flickering through sections
    lockUntil.current = Date.now() + 900;
    setActive(id);
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-20 border-b transition-[background-color,border-color] duration-200",
        scrolled ? "border-border bg-background/80 backdrop-blur-md" : "border-transparent bg-background",
      )}
    >
      <div className="mx-auto grid h-16 max-w-page grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 md:px-6 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <Link href="/" aria-label="Shahkar Prep home" className="w-fit rounded-sm">
          <Lockup size={30} />
        </Link>

        <nav aria-label="Main" className="relative hidden items-center gap-1 lg:flex">
          <span
            aria-hidden
            className="absolute top-1/2 h-9 -translate-y-1/2 rounded-full bg-secondary transition-[left,width,opacity] duration-300 ease-out"
            style={{ left: pill?.left ?? 0, width: pill?.width ?? 0, opacity: pill ? 1 : 0 }}
          />
          {links.map((l) => (
            <Link
              key={l.id}
              ref={(el) => { linkRefs.current[l.id] = el; }}
              href={`/#${l.id}`}
              onClick={() => choose(l.id)}
              aria-current={active === l.id ? "true" : undefined}
              className={cn(
                "relative rounded-full px-4 py-2 text-body-sm font-semibold transition-colors duration-200",
                active === l.id ? "text-secondary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {l.label}
            </Link>
          ))}
          <Link
            href={shop.href}
            aria-current={pathname === shop.href ? "page" : undefined}
            className={cn(
              "relative rounded-full px-4 py-2 text-body-sm font-semibold whitespace-nowrap transition-colors duration-200",
              pathname === shop.href ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {shop.label}
          </Link>
        </nav>

        <div className="flex items-center justify-end gap-1 sm:gap-2">
          <ThemeToggle className="hidden sm:inline-flex" />
          <Link href="/login" className="hidden rounded-md px-3 py-2 text-body-sm font-semibold text-foreground transition-colors hover:text-primary sm:inline-flex dark:hover:text-navy-200">
            Log in
          </Link>
          <Button asChild size="sm"><Link href="/register">Register</Link></Button>
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
            <Menu />
          </Button>
        </div>
      </div>

      {/* Reading progress (landing page only) */}
      {onLanding && (
        <span
          ref={progress}
          aria-hidden
          className={cn(
            "absolute inset-x-0 -bottom-px h-0.5 origin-left bg-primary transition-opacity duration-200 dark:bg-navy-300",
            scrolled ? "opacity-100" : "opacity-0",
          )}
          style={{ transform: "scaleX(0)" }}
        />
      )}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-[300px] gap-0">
          <SheetHeader className="border-b">
            <SheetTitle><Lockup size={26} /></SheetTitle>
          </SheetHeader>
          <nav aria-label="Mobile" className="flex flex-col gap-1 p-4">
            {links.map((l, i) => (
              <Link
                key={l.id}
                href={`/#${l.id}`}
                onClick={() => { choose(l.id); setOpen(false); }}
                style={{ animationDelay: `${60 + i * 50}ms` }}
                className={cn(
                  "flex h-12 items-center rounded-md px-3 text-body font-semibold transition-colors hover:bg-muted motion-safe:animate-enter",
                  active === l.id && "bg-secondary text-secondary-foreground",
                )}
              >
                {l.label}
              </Link>
            ))}
            <Link
              href={shop.href}
              onClick={() => setOpen(false)}
              aria-current={pathname === shop.href ? "page" : undefined}
              style={{ animationDelay: `${60 + links.length * 50}ms` }}
              className={cn(
                "flex h-12 items-center rounded-md px-3 text-body font-semibold transition-colors hover:bg-muted motion-safe:animate-enter",
                pathname === shop.href && "bg-secondary text-secondary-foreground",
              )}
            >
              {shop.label}
            </Link>
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              style={{ animationDelay: `${60 + (links.length + 1) * 50}ms` }}
              className="flex h-12 items-center rounded-md px-3 text-body font-semibold hover:bg-muted motion-safe:animate-enter"
            >
              Log in
            </Link>
          </nav>
          <div className="mt-auto flex flex-col gap-3 border-t p-4">
            <Button asChild size="lg"><Link href="/register" onClick={() => setOpen(false)}>Register</Link></Button>
            <div className="flex items-center justify-between text-body-sm text-muted-foreground">
              Theme <ThemeToggle />
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
