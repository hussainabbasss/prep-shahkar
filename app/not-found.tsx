import { SearchX } from "lucide-react";
import Link from "next/link";

import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <LogoMark size={40} />
        <span className="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground"><SearchX className="size-6" aria-hidden /></span>
        <h1 className="text-h2-m md:text-h2">We couldn&apos;t find that page</h1>
        <p className="text-body text-muted-foreground">The link may be old, or the page may have moved.</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button asChild><Link href="/app">Go to your dashboard</Link></Button>
          <Button asChild variant="secondary"><Link href="/">Home page</Link></Button>
        </div>
      </div>
    </main>
  );
}
