"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { VISIT_PATHS } from "@/lib/visits";

/** Reports each public page someone opens, for the visitor figures on the admin dashboard. */
export function VisitCounter() {
  const path = usePathname();
  const last = useRef("");
  useEffect(() => {
    if (last.current === path) return;
    last.current = path;
    if (VISIT_PATHS.includes(path)) fetch("/visit", { method: "POST", body: path, keepalive: true }).catch(() => {});
  }, [path]);
  return null;
}
