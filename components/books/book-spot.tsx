"use client";

import { X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { BOOKS_COOKIE } from "@/lib/books";
import { useHydrated } from "@/lib/use-hydrated";

/**
 * Shows the big book card above `children`, or the small one below them once the big one is closed. Swapped here
 * rather than by the server so it's instant; the cookie makes the server start with the right one next time.
 */
export function BookSpot({ big, small, closed: startClosed, userId, children }: { big: React.ReactNode; small: React.ReactNode; closed: boolean; userId: string; children: React.ReactNode }) {
  const hydrated = useHydrated();
  const [closed, setClosed] = useState(startClosed);
  const close = () => {
    document.cookie = `${BOOKS_COOKIE}=${userId}; path=/; max-age=31536000; samesite=lax`;
    setClosed(true);
  };
  return (
    <>
      {!closed && (
        <div className="relative">
          {big}
          <Button variant="ghost" size="icon" aria-label="Make the book pack card smaller" disabled={!hydrated} onClick={close} className="absolute top-2 right-2 z-20 bg-card/80 hover:bg-card"><X /></Button>
        </div>
      )}
      {children}
      {closed && small}
    </>
  );
}
