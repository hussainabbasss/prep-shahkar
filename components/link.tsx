"use client";

import NextLink from "next/link";
import { useState } from "react";

/**
 * Link for the signed-in panels. Next normally loads every visible link's page in the background, and these pages
 * are built per person, so one page view cost a dozen more and saves queued behind them. This loads a page
 * ahead only when someone points at, focuses or touches its link.
 */
export default function Link({ onMouseEnter, onFocus, onTouchStart, ...props }: React.ComponentProps<typeof NextLink>) {
  const [near, setNear] = useState(false);
  return (
    <NextLink
      {...props}
      prefetch={near ? null : false}
      onMouseEnter={(e) => { setNear(true); onMouseEnter?.(e); }}
      onFocus={(e) => { setNear(true); onFocus?.(e); }}
      onTouchStart={(e) => { setNear(true); onTouchStart?.(e); }}
    />
  );
}
