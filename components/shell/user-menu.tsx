"use client";

import { LogOut, User } from "lucide-react";
import Link from "@/components/link";
import { startTransition } from "react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { logOut } from "@/lib/auth/actions";

export function initials(name: string) {
  return name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
}

export function UserMenu({ name, email, profileHref }: { name: string; email: string; profileHref?: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="rounded-full">
        <Avatar className="size-9">
          <AvatarFallback className="bg-secondary text-caption font-bold text-secondary-foreground">{initials(name)}</AvatarFallback>
        </Avatar>
        <span className="sr-only">, account menu for {name}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="flex flex-col">
          <span className="text-body-sm font-semibold">{name}</span>
          <span className="truncate text-caption font-normal text-muted-foreground">{email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {profileHref && (
          <DropdownMenuItem asChild>
            <Link href={profileHref}><User className="size-4" /> Profile</Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={() => startTransition(() => logOut())}>
          <LogOut className="size-4" /> Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
