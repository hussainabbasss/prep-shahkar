"use client";

import { createClient as createPlainClient } from "@supabase/supabase-js";
import { Laptop, LogOut, Monitor, Moon, Smartphone, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { TimeAgo } from "@/components/product/time-ago";
import { Field } from "@/components/product/field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { signOutDevice, updateDetails } from "@/lib/auth/actions";
import type { Profile, UserSession } from "@/lib/types";
import { cn } from "@/lib/utils";
import { isMock } from "@/lib/auth/mock-flag";
import { createClient } from "@/lib/supabase/client";
import { supabaseEnv } from "@/lib/supabase/env";
import { passwordSchema } from "@/lib/validation/account";
import { useHydrated } from "@/lib/use-hydrated";

export function DetailsForm({ profile, programs }: { profile: Profile; programs: string[] }) {
  const hydrated = useHydrated();
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    try {
      const result = await updateDetails(new FormData(e.currentTarget));
      setErrors(result.ok || !result.field ? {} : { [result.field]: result.message });
      if (result.ok) toast.success("Profile saved");
      else if (!result.field) toast.error(result.message);
    } catch {
      toast.error("We couldn't reach the server. Try again.");
    }
    setSaving(false);
  };
  return (
    <form method="post" onSubmit={save} noValidate className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="p-name" label="Full name" error={errors.fullName}>
          <Input id="p-name" name="fullName" aria-invalid={!!errors.fullName || undefined} defaultValue={profile.fullName} autoComplete="name" />
        </Field>
        <Field id="p-email" label="Email" helper="Contact us to change your email.">
          <Input id="p-email" defaultValue={profile.email} disabled aria-describedby="p-email-helper" />
        </Field>
        <Field id="p-phone" label="Phone (WhatsApp)" error={errors.phone}>
          <Input id="p-phone" name="phone" aria-invalid={!!errors.phone || undefined} type="tel" defaultValue={profile.phone} autoComplete="tel" />
        </Field>
        <Field id="p-city" label="City" error={errors.city}>
          <Input id="p-city" name="city" aria-invalid={!!errors.city || undefined} defaultValue={profile.city} autoComplete="address-level2" />
        </Field>
        <Field id="p-program" label="Target program" helper="Changes which cut-off your scores are compared with.">
          <Select name="program" defaultValue={profile.targetProgram}>
            <SelectTrigger id="p-program" className="w-full" aria-describedby="p-program-helper"><SelectValue /></SelectTrigger>
            <SelectContent>
              {programs.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field id="p-round" label="Target round">
          <Select name="round" defaultValue={String(profile.targetRound)}>
            <SelectTrigger id="p-round" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[1, 2, 3].map((r) => <SelectItem key={r} value={String(r)}>Round {r}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Button type="submit" disabled={!hydrated} loading={saving} className="w-full sm:w-auto sm:self-end">Save changes</Button>
    </form>
  );
}

export function PasswordForm({ email }: { email: string }) {
  const hydrated = useHydrated();
  const [error, setError] = useState<string | undefined>();
  const [currentError, setCurrentError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const next = String(data.get("new") ?? "");
    const check = passwordSchema.safeParse(next);
    if (!check.success) return setError(check.error.issues[0].message);
    if (next !== String(data.get("confirm") ?? "")) return setError("The two new passwords don't match.");
    setError(undefined);
    setCurrentError(undefined);
    setSaving(true);
    if (isMock) {
      setSaving(false);
      form.reset();
      return void toast.success("Password changed", { description: "Mock mode: nothing was saved." });
    }
    const supabase = createClient();
    // Confirm it's really them with a throwaway sign-in that doesn't touch this device's session.
    const { url, publishableKey } = supabaseEnv();
    const checker = createPlainClient(url, publishableKey, { auth: { persistSession: false, autoRefreshToken: false, storageKey: "password-check" } });
    const { error: wrong } = await checker.auth.signInWithPassword({ email, password: String(data.get("current") ?? "") });
    if (wrong) {
      setSaving(false);
      return setCurrentError(wrong.status === 429 ? "Too many attempts. Wait a few minutes." : "That isn't your current password.");
    }
    await checker.auth.signOut({ scope: "local" });
    const { error: failed } = await supabase.auth.updateUser({ password: next });
    setSaving(false);
    if (failed) return setError(failed.code === "same_password" ? "Choose a password different from your current one." : "We couldn't change your password. Try a longer one.");
    form.reset();
    toast.success("Password changed");
  };
  return (
    <form method="post" onSubmit={save} noValidate className="flex flex-col gap-5">
      <Field id="pw-current" label="Current password" error={currentError}>
        <Input id="pw-current" name="current" type="password" autoComplete="current-password" aria-invalid={!!currentError || undefined} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="pw-new" label="New password" helper="At least 8 characters." error={error}>
          <Input id="pw-new" name="new" type="password" autoComplete="new-password" aria-invalid={!!error || undefined} aria-describedby={error ? "pw-new-error" : "pw-new-helper"} />
        </Field>
        <Field id="pw-confirm" label="Confirm new password">
          <Input id="pw-confirm" name="confirm" type="password" autoComplete="new-password" />
        </Field>
      </div>
      <Button type="submit" disabled={!hydrated} variant="secondary" loading={saving} className="w-full sm:w-auto sm:self-end">Change password</Button>
    </form>
  );
}

export function ThemePreference() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const options = [
    { value: "system", label: "System", icon: Monitor },
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
  ];
  return (
    <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-3">
      {options.map((o) => {
        const active = mounted && theme === o.value;
        return (
          <button
            key={o.value}
            role="radio"
            aria-checked={active}
            onClick={() => setTheme(o.value)}
            className={cn(
              "flex h-20 flex-col items-center justify-center gap-2 rounded-md text-body-sm font-semibold transition-colors",
              active ? "border-2 border-primary bg-secondary text-secondary-foreground dark:border-navy-300" : "border border-input bg-card hover:bg-muted",
            )}
          >
            <o.icon className="size-5" aria-hidden />
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function DevicesList({ sessions, maxDevices }: { sessions: UserSession[]; maxDevices: number }) {
  const [list, setList] = useState(sessions);
  const [target, setTarget] = useState<UserSession | null>(null);
  const signOut = async () => {
    if (!target) return;
    const result = await signOutDevice(target.id).catch(() => ({ ok: false as const, message: "We couldn't reach the server. Try again." }));
    if (!result.ok) {
      setTarget(null);
      return void toast.error(result.message);
    }
    setList((l) => l.filter((s) => s.id !== target.id));
    toast.success(`Signed out ${target.deviceLabel}`);
    setTarget(null);
  };
  return (
    <div className="flex flex-col gap-3">
      <p className="text-body-sm text-muted-foreground">
        <span className="tabular font-semibold text-foreground">{list.length} of {maxDevices}</span> devices in use. Logging in on another device signs out the one used least recently.
      </p>
      <ul className="flex flex-col divide-y rounded-md border">
        {list.map((s) => {
          const Icon = /iphone|android/i.test(s.deviceLabel) ? Smartphone : Laptop;
          return (
            <li key={s.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-md bg-muted"><Icon className="size-5 text-muted-foreground" aria-hidden /></span>
                <div>
                  <p className="flex flex-wrap items-center gap-2 text-body-sm font-semibold">
                    {s.deviceLabel}
                    {s.current && <Badge tone="success" size="sm">This device</Badge>}
                  </p>
                  <p className="tabular text-caption text-muted-foreground" suppressHydrationWarning>
                    {s.current ? "Active now" : <>Last active <TimeAgo iso={s.lastSeenAt} /></>} · IP {s.ip}
                  </p>
                </div>
              </div>
              {!s.current && (
                <Button variant="ghost" size="sm" onClick={() => setTarget(s)} className="self-start sm:self-auto">
                  <LogOut /> Sign out this device
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      <Dialog open={!!target} onOpenChange={(o) => !o && setTarget(null)}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Sign out {target?.deviceLabel}?</DialogTitle>
            <DialogDescription>That device will need to log in again. Any test in progress there keeps its saved answers.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setTarget(null)} autoFocus>Cancel</Button>
            <Button variant="destructive" onClick={signOut}>Sign out device</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
