"use client";

import { Bell } from "lucide-react";
import { useState } from "react";

import { TimeAgo } from "@/components/product/time-ago";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { markNotificationsRead } from "@/lib/actions/student";
import type { Notification } from "@/lib/types";
import { cn } from "@/lib/utils";

export function NotificationsBell({ items }: { items: Notification[] }) {
  const [seen, setSeen] = useState(false);
  const unread = seen ? 0 : items.filter((n) => !n.readAt).length;
  return (
    <Popover onOpenChange={(open) => { if (open && unread) { setSeen(true); void markNotificationsRead().catch(() => setSeen(false)); } }}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} className="relative">
          <Bell />
          {unread > 0 && (
            <span className="tabular absolute top-1.5 right-1.5 grid size-4 place-items-center rounded-full bg-danger text-micro font-bold text-white">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <p className="border-b px-4 py-3 text-body-sm font-bold">Notifications</p>
        {items.length === 0 && <p className="px-4 py-6 text-center text-body-sm text-muted-foreground">Nothing yet. Replies and updates show up here.</p>}
        <ul className="max-h-96 overflow-y-auto">
          {items.map((n) => (
            <li key={n.id} className={cn("flex gap-3 border-b px-4 py-3 last:border-0", !n.readAt && "bg-secondary/60")}>
              <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.readAt ? "bg-transparent" : "bg-info")} aria-hidden />
              <div className="flex flex-col gap-0.5">
                <p className="text-body-sm font-semibold">{n.title}</p>
                <p className="text-caption text-muted-foreground">{n.body}</p>
                <p className="text-caption text-muted-foreground"><TimeAgo iso={n.createdAt} /></p>
              </div>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
