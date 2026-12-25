"use client";

import { Plus, Ticket, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/product/feedback";
import { Field } from "@/components/product/field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { deleteReferral, saveReferral } from "@/lib/actions/admin";
import { formatMoney } from "@/lib/format";
import { useAction, useSynced } from "@/lib/hooks/use-action";
import type { ReferralCode } from "@/lib/types";

const blank = { code: "", ambassadorName: "", commission: "" };
type Errors = Partial<Record<keyof typeof blank, string>>;

/** Create, switch off and delete ambassador codes. Each change saves straight away. */
export function ReferralCodes({ codes: initial }: { codes: ReferralCode[] }) {
  const [codes, setCodes] = useSynced(initial);
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState<Errors>({});
  const [deleting, setDeleting] = useState<ReferralCode | null>(null);
  const { pending, run } = useAction();

  const set = (key: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = key === "code" ? e.target.value.toUpperCase().replace(/\s/g, "") : e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((x) => ({ ...x, [key]: undefined }));
  };

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    const v = { code: form.code.trim(), ambassadorName: form.ambassadorName.trim(), commission: Number(form.commission) };
    const next: Errors = {
      code: !/^[A-Z0-9]{3,20}$/.test(v.code) ? "Use 3 to 20 letters and numbers." : codes.some((c) => c.code === v.code) ? `${v.code} already exists.` : undefined,
      ambassadorName: v.ambassadorName.length < 2 ? "Enter the ambassador's name." : undefined,
      commission: form.commission.trim() === "" || !Number.isInteger(v.commission) || v.commission < 0 ? "Enter whole rupees, or 0 for none." : undefined,
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    run(() => saveReferral({ ...v, active: true }), ({ id }) => {
      setCodes((xs) => [{ id, ...v, active: true, registered: 0, signups: 0, revenue: 0 }, ...xs]);
      setForm(blank);
      toast.success(`Created ${v.code}`, { description: "Students can enter it when they register." });
    });
  };

  const toggle = (r: ReferralCode, active: boolean) =>
    run(() => saveReferral({ id: r.id, code: r.code, ambassadorName: r.ambassadorName, commission: r.commission, active }), () => {
      setCodes((xs) => xs.map((x) => (x.id === r.id ? { ...x, active } : x)));
      toast(active ? `${r.code} is on` : `${r.code} is off`, { description: active ? undefined : "New students can't use it. Past sign-ups still count." });
    });

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={create} noValidate className="flex flex-col gap-4 rounded-md border p-4">
        <h3 className="text-body font-bold">Create a referral code</h3>
        <div className="grid items-start gap-4 sm:grid-cols-3">
          <Field id="ref-code" label="Code" required error={errors.code} helper="What students type, e.g. AYESHA10.">
            <Input id="ref-code" value={form.code} onChange={set("code")} maxLength={20} autoComplete="off" aria-invalid={!!errors.code || undefined} />
          </Field>
          <Field id="ref-name" label="Ambassador name" required error={errors.ambassadorName}>
            <Input id="ref-name" value={form.ambassadorName} onChange={set("ambassadorName")} maxLength={80} autoComplete="off" aria-invalid={!!errors.ambassadorName || undefined} />
          </Field>
          <Field id="ref-commission" label="Commission per sale (Rs)" required error={errors.commission} helper="Owed for each approved student.">
            <Input id="ref-commission" type="number" min={0} inputMode="numeric" value={form.commission} onChange={set("commission")} aria-invalid={!!errors.commission || undefined} />
          </Field>
        </div>
        <Button type="submit" loading={pending} className="self-start"><Plus /> Create code</Button>
      </form>

      {codes.length === 0 ? (
        <EmptyState icon={Ticket} title="No referral codes yet" description="Create one above and share it with your ambassador." />
      ) : (
        <ul className="flex flex-col divide-y rounded-md border" aria-label="Referral codes">
          {codes.map((r) => (
            <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="text-body font-bold break-all">{r.code}</p>
                <p className="text-body-sm">{r.ambassadorName} · <span className="tabular">{formatMoney(r.commission)} per sale</span></p>
                <p className="tabular text-caption text-muted-foreground">
                  {r.registered} registered · {r.signups} approved · {formatMoney(r.signups * r.commission)} owed
                </p>
              </div>
              <label className="flex min-h-11 items-center gap-2 text-body-sm">
                <Switch checked={r.active} disabled={pending} onCheckedChange={(on) => toggle(r, on)} aria-label={`${r.code} active`} />
                <span className="w-7">{r.active ? "On" : "Off"}</span>
              </label>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={`Delete ${r.code}`} className="text-danger" disabled={pending} onClick={() => setDeleting(r)}><Trash2 /></Button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent className="sm:max-w-120">
          <DialogHeader>
            <DialogTitle>{deleting?.registered ? `${deleting.code} has been used` : `Delete ${deleting?.code}?`}</DialogTitle>
            <DialogDescription>
              {deleting?.registered
                ? "Students registered with this code, so it can't be deleted. Turn it off instead: nobody new can use it, and its sign-ups stay on record."
                : "Nobody has used this code. Students won't be able to enter it any more."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setDeleting(null)}>{deleting?.registered ? "Close" : "Cancel"}</Button>
            {!deleting?.registered && (
              <Button variant="destructive" loading={pending} onClick={() => run(() => deleteReferral(deleting!.id), () => { setCodes((xs) => xs.filter((x) => x.id !== deleting!.id)); toast(`Deleted ${deleting!.code}`); setDeleting(null); })}>Delete code</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
