"use client";

import { CalendarPlus, CirclePause, CirclePlay, KeyRound, LogOut, Pencil } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Field } from "@/components/product/field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { sendStudentReset, setAccess, setProgram, signOutStudentDevice } from "@/lib/actions/admin";
import { useAction, useSynced } from "@/lib/hooks/use-action";
import type { AccountStatus } from "@/lib/types";

type Dlg = null | "suspend" | "unsuspend" | "extend" | "program";

export function StudentActions({ id, name, status, programs, program }: { id: string; name: string; status: AccountStatus; programs: string[]; program: string }) {
  const [dlg, setDlg] = useState<Dlg>(null);
  const [current, setCurrent] = useSynced(status);
  const [reason, setReason] = useState("");
  const { pending, run } = useAction();
  const [months, setMonths] = useState("1");
  const [newProgram, setNewProgram] = useState(program);
  const close = () => setDlg(null);

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" size="sm" onClick={() => setDlg("extend")}><CalendarPlus /> Extend access</Button>
      <Button variant="secondary" size="sm" onClick={() => setDlg("program")}><Pencil /> Change program</Button>
      <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(() => sendStudentReset(id), () => toast.success("Password reset email sent", { description: `Sent to ${name}.` }))}><KeyRound /> Send reset email</Button>
      {current === "suspended" ? (
        <Button variant="secondary" size="sm" onClick={() => setDlg("unsuspend")}><CirclePlay /> Unsuspend</Button>
      ) : (
        <Button variant="destructive" size="sm" onClick={() => setDlg("suspend")}><CirclePause /> Suspend</Button>
      )}

      <Dialog open={dlg === "suspend"} onOpenChange={(o) => !o && close()}>
        <DialogContent className="sm:max-w-120">
          <DialogHeader>
            <DialogTitle>Suspend {name}?</DialogTitle>
            <DialogDescription>They&apos;ll be signed out on every device and can&apos;t log in until you unsuspend them.</DialogDescription>
          </DialogHeader>
          <Field id="suspend-reason" label="Reason (for the audit log)" required>
            <Textarea id="suspend-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Account shared across several devices." />
          </Field>
          <DialogFooter>
            <Button variant="secondary" onClick={close}>Cancel</Button>
            <Button variant="destructive" loading={pending} disabled={!reason.trim()} onClick={() => run(() => setAccess(id, "suspend", { reason }), () => { setCurrent("suspended"); setReason(""); close(); toast(`${name} suspended`); })}>Suspend {name.split(" ")[0]}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dlg === "unsuspend"} onOpenChange={(o) => !o && close()}>
        <DialogContent className="sm:max-w-120">
          <DialogHeader>
            <DialogTitle>Unsuspend {name}?</DialogTitle>
            <DialogDescription>They&apos;ll be able to log in again straight away, with the access they had before.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={close}>Cancel</Button>
            <Button loading={pending} onClick={() => run(() => setAccess(id, "unsuspend"), () => { setCurrent("approved"); close(); toast.success(`${name} can log in again`); })}>Unsuspend</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dlg === "extend"} onOpenChange={(o) => !o && close()}>
        <DialogContent className="sm:max-w-120">
          <DialogHeader>
            <DialogTitle>Extend access for {name}</DialogTitle>
            <DialogDescription>Adds time to their current expiry date, or from today if it has passed.</DialogDescription>
          </DialogHeader>
          <Field id="extend-months" label="Extend by">
            <Select value={months} onValueChange={setMonths}>
              <SelectTrigger id="extend-months" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {["1", "2", "3", "6"].map((m) => <SelectItem key={m} value={m}>{m} month{m === "1" ? "" : "s"}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <DialogFooter>
            <Button variant="secondary" onClick={close}>Cancel</Button>
            <Button loading={pending} onClick={() => run(() => setAccess(id, "extend", { months: Number(months) }), () => { close(); toast.success(`Access extended by ${months} month${months === "1" ? "" : "s"}`); })}>Extend access</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dlg === "program"} onOpenChange={(o) => !o && close()}>
        <DialogContent className="sm:max-w-120">
          <DialogHeader>
            <DialogTitle>Change target program</DialogTitle>
            <DialogDescription>This changes which cut-off their results are compared with.</DialogDescription>
          </DialogHeader>
          <Field id="new-program" label="Target program">
            <Select value={newProgram} onValueChange={setNewProgram}>
              <SelectTrigger id="new-program" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {programs.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <DialogFooter>
            <Button variant="secondary" onClick={close}>Cancel</Button>
            <Button loading={pending} onClick={() => run(() => setProgram(id, newProgram), () => { close(); toast.success(`Target program changed to ${newProgram}`); })}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function SignOutDeviceButton({ id, device }: { id: string; device: string }) {
  const [gone, setGone] = useState(false);
  const { pending, run } = useAction();
  return (
    <Button variant="ghost" size="sm" disabled={gone} loading={pending} aria-label={`Sign out ${device}`} onClick={() => run(() => signOutStudentDevice(id), () => { setGone(true); toast(`Signed out ${device}`); })}>
      <LogOut /> {gone ? "Signed out" : "Sign out"}
    </Button>
  );
}
