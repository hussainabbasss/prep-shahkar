"use client";

import { Save, UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { LogoMark } from "@/components/brand/logo";
import { Field } from "@/components/product/field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { saveSettings, setAdmin } from "@/lib/actions/admin";
import { formatMoney } from "@/lib/format";
import { useAction } from "@/lib/hooks/use-action";
import type { Profile, ReferralCode, Settings } from "@/lib/types";
import { ReferralCodes } from "./referral-codes";

const SECTIONS = [
  ["pricing", "Price and access"],
  ["books", "Books"],
  ["payments", "Payment accounts"],
  ["referrals", "Referral codes"],
  ["emails", "Email templates"],
  ["rounds", "Test dates"],
  ["defaults", "Test defaults"],
  ["admins", "Admin users"],
] as const;

const METHODS = ["JazzCash", "Easypaisa", "Bank transfer"] as const;
const toText = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, String(v)])) as Record<keyof T, string>;
const num = (s: string) => (s.trim() === "" ? NaN : Number(s));

function Section({ id, title, description, children }: { id: string; title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card id={id} className="scroll-mt-24 gap-5">
      <div>
        <h2 className="text-h4">{title}</h2>
        {description && <p className="text-body-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </Card>
  );
}

export function SettingsForm({ settings, referrals, admins, me, emailOn }: { settings: Settings; referrals: ReferralCode[]; admins: Profile[]; me: string; emailOn: boolean }) {
  const [price, setPrice] = useState(String(settings.price));
  const [singles, setSingles] = useState({ maths: String(settings.bookPrices.maths), english: String(settings.bookPrices.english), mock: String(settings.bookPrices.mock) });
  const [books, setBooks] = useState({ price: String(settings.bookPack.price), fullPrice: String(settings.bookPack.fullPrice), open: settings.bookPack.open });
  const [months, setMonths] = useState(String(settings.accessMonths));
  const [devices, setDevices] = useState(String(settings.maxDevices));
  const [refund, setRefund] = useState(settings.refundText);
  const [accounts, setAccounts] = useState(METHODS.map((method) => settings.paymentAccounts.find((a) => a.method === method) ?? { method, title: "", number: "" }));
  const [rounds, setRounds] = useState(settings.roundDates);
  const [tpl, setTpl] = useState<"approval" | "rejection">("approval");
  const [templates, setTemplates] = useState(settings.emailTemplates);
  const [defaults, setDefaults] = useState(toText(settings.testDefaults));

  const { pending, run } = useAction();

  const save = () =>
    run(() => saveSettings({
      price: num(price), bookPack: { price: num(books.price), fullPrice: num(books.fullPrice), open: books.open }, bookPrices: { maths: num(singles.maths), english: num(singles.english), mock: num(singles.mock) }, accessMonths: num(months), maxDevices: num(devices), refundText: refund, roundDates: rounds, emailTemplates: templates,
      paymentAccounts: accounts.filter((a) => a.title.trim() || a.number.trim()),
      testDefaults: { minutes: num(defaults.minutes), maths: num(defaults.maths), english: num(defaults.english), correct: num(defaults.correct), wrong: num(defaults.wrong), skipped: num(defaults.skipped) },
    }), ({ changed }) => (changed ? toast.success("Settings saved", { description: "Changes are recorded in the audit log." }) : toast("Nothing to save", { description: "These settings are already saved." })));

  const preview = templates[tpl].body
    .replaceAll("{name}", "Ayesha")
    .replaceAll("{expiry}", "2 June 2027")
    .replaceAll("{reason}", "The transaction ID doesn't match the screenshot.");

  return (
    <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
      <nav aria-label="Settings sections" className="hidden self-start lg:sticky lg:top-24 lg:block">
        <ul className="flex flex-col gap-1">
          {SECTIONS.map(([id, label]) => (
            <li key={id}><a href={`#${id}`} className="block rounded-md px-3 py-2 text-body-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground">{label}</a></li>
          ))}
        </ul>
      </nav>

      <div className="flex flex-col gap-6">
        <Section id="pricing" title="Price and access" description="Shown on the landing page and registration form.">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field id="s-price" label="Price (Rs)" helper={`Shown as ${formatMoney(Number(price) || 0)}`}>
              <Input id="s-price" type="number" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} />
            </Field>
            <Field id="s-months" label="Access period (months)" helper="Counted from approval.">
              <Input id="s-months" type="number" inputMode="numeric" value={months} onChange={(e) => setMonths(e.target.value)} />
            </Field>
            <Field id="s-devices" label="Devices per account" helper="A new login signs out the oldest.">
              <Input id="s-devices" type="number" inputMode="numeric" value={devices} onChange={(e) => setDevices(e.target.value)} />
            </Field>
          </div>
          <Field id="s-refund" label="Refund policy text" helper="Shown on the landing page, registration form and terms.">
            <Textarea id="s-refund" rows={2} value={refund} onChange={(e) => setRefund(e.target.value)} />
          </Field>
        </Section>

        <Section id="books" title="Books" description="The printed books sold on the Study material page and in the student panel. Prices include delivery.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="s-book-price" label="Book pack price (Rs)" helper="For all three together.">
              <Input id="s-book-price" type="number" inputMode="numeric" value={books.price} onChange={(e) => setBooks({ ...books, price: e.target.value })} />
            </Field>
            <Field id="s-book-full" label="Pack price before discount (Rs)" helper="Shown crossed out to students. Same as the pack price means no discount.">
              <Input id="s-book-full" type="number" inputMode="numeric" value={books.fullPrice} onChange={(e) => setBooks({ ...books, fullPrice: e.target.value })} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {([["maths", "Maths textbook (Rs)"], ["english", "English textbook (Rs)"], ["mock", "Mock test (Rs)"]] as const).map(([k, label]) => (
              <Field key={k} id={`s-book-${k}`} label={label}>
                <Input id={`s-book-${k}`} type="number" inputMode="numeric" value={singles[k]} onChange={(e) => setSingles({ ...singles, [k]: e.target.value })} />
              </Field>
            ))}
          </div>
          <label className="flex items-center gap-3 text-body-sm font-semibold"><Switch checked={books.open} onCheckedChange={(open) => setBooks({ ...books, open })} /> People can order books</label>
        </Section>

        <Section id="payments" title="Payment accounts" description="Where students send money. Leave a method empty to hide it. Registration stays closed until at least one is filled in.">
          <ul className="flex flex-col gap-4">
            {accounts.map((a, i) => (
              <li key={a.method} className="grid gap-3 rounded-md border p-4 sm:grid-cols-[140px_minmax(0,1fr)_minmax(0,1fr)]">
                <p className="self-center text-body-sm font-bold">{a.method}</p>
                <Field id={`acc-title-${i}`} label="Account title">
                  <Input id={`acc-title-${i}`} value={a.title} onChange={(e) => setAccounts((xs) => xs.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
                </Field>
                <Field id={`acc-num-${i}`} label={a.method === "Bank transfer" ? "IBAN" : "Account number"}>
                  <Input id={`acc-num-${i}`} value={a.number} onChange={(e) => setAccounts((xs) => xs.map((x, j) => (j === i ? { ...x, number: e.target.value } : x)))} className="tabular" />
                </Field>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="referrals" title="Referral codes" description="Ambassadors earn a commission on each approved student. Changes here save straight away.">
          <ReferralCodes codes={referrals} />
        </Section>

        <Section id="emails" title="Email templates" description={`Variables: {name}, {expiry}, {reason}. The logo, button and a box with the access date or reason are added for you.${emailOn ? "" : " Email isn't set up yet, so these aren't being sent."}`}>
          <Tabs value={tpl} onValueChange={(v) => setTpl(v as "approval" | "rejection")}>
            <TabsList className="h-11">
              <TabsTrigger value="approval" className="h-9 px-4">Approval</TabsTrigger>
              <TabsTrigger value="rejection" className="h-9 px-4">Rejection</TabsTrigger>
            </TabsList>
          <TabsContent value={tpl} className="mt-6 grid gap-6 xl:grid-cols-2">
            <div className="flex flex-col gap-4">
              <Field id="tpl-subject" label="Subject">
                <Input id="tpl-subject" value={templates[tpl].subject} onChange={(e) => setTemplates((t) => ({ ...t, [tpl]: { ...t[tpl], subject: e.target.value } }))} />
              </Field>
              <Field id="tpl-body" label="Message">
                <Textarea id="tpl-body" rows={9} value={templates[tpl].body} onChange={(e) => setTemplates((t) => ({ ...t, [tpl]: { ...t[tpl], body: e.target.value } }))} />
              </Field>
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-overline text-muted-foreground uppercase">Preview</p>
              {/* Emails are always light (styling.md §12), so the preview is too */}
              <div className="overflow-hidden rounded-md border border-neutral-200 bg-neutral-25 text-neutral-900">
                <div className="flex items-center gap-2 border-b border-neutral-100 bg-white px-5 py-4">
                  <LogoMark size={24} />
                  <span className="text-body font-extrabold text-navy-700">Shahkar <span className="font-medium">Prep</span></span>
                </div>
                <div className="flex flex-col gap-3 bg-white px-5 py-5">
                  <p className="text-h4">{templates[tpl].subject}</p>
                  <p className="text-body-sm whitespace-pre-line text-neutral-700">{preview}</p>
                  <span className="self-start rounded-md bg-navy-700 px-4 py-2.5 text-body-sm font-semibold text-white">{tpl === "approval" ? "Log in" : "Resubmit payment"}</span>
                </div>
                <p className="px-5 py-3 text-caption text-neutral-500">Shahkar Prep · Not affiliated with IBA Karachi</p>
              </div>
            </div>
          </TabsContent>
          </Tabs>
        </Section>

        <Section id="rounds" title="Test dates" description="Students see a countdown to their round. Leave a date empty until IBA announces it.">
          <div className="grid gap-4 sm:grid-cols-3">
            {([1, 2, 3] as const).map((r) => (
              <Field key={r} id={`round-${r}`} label={`Round ${r}`}>
                <Input id={`round-${r}`} type="date" value={rounds[r] ?? ""} onChange={(e) => setRounds((x) => ({ ...x, [r]: e.target.value || null }))} />
              </Field>
            ))}
          </div>
        </Section>

        <Section id="defaults" title="Test defaults" description="Used when you create a new mock. Matches the IBA pattern.">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field id="d-min" label="Duration (minutes)"><Input id="d-min" type="number" value={defaults.minutes} onChange={(e) => setDefaults((d) => ({ ...d, minutes: e.target.value }))} /></Field>
            <Field id="d-maths" label="Maths questions"><Input id="d-maths" type="number" value={defaults.maths} onChange={(e) => setDefaults((d) => ({ ...d, maths: e.target.value }))} /></Field>
            <Field id="d-english" label="English questions"><Input id="d-english" type="number" value={defaults.english} onChange={(e) => setDefaults((d) => ({ ...d, english: e.target.value }))} /></Field>
            <Field id="d-correct" label="Marks for correct"><Input id="d-correct" type="number" value={defaults.correct} onChange={(e) => setDefaults((d) => ({ ...d, correct: e.target.value }))} /></Field>
            <Field id="d-wrong" label="Marks for wrong" helper="0 = no negative marking"><Input id="d-wrong" type="number" value={defaults.wrong} onChange={(e) => setDefaults((d) => ({ ...d, wrong: e.target.value }))} /></Field>
            <Field id="d-skipped" label="Marks for skipped"><Input id="d-skipped" type="number" value={defaults.skipped} onChange={(e) => setDefaults((d) => ({ ...d, skipped: e.target.value }))} /></Field>
          </div>
        </Section>

        <AdminUsers admins={admins} me={me} />

        <div className="sticky bottom-0 z-10 -mx-4 flex justify-end border-t bg-background/95 px-4 py-3 backdrop-blur md:-mx-6 md:px-6">
          <Button loading={pending} onClick={save}><Save /> Save settings</Button>
        </div>
      </div>
    </div>
  );
}

function AdminUsers({ admins, me }: { admins: Profile[]; me: string }) {
  const [email, setEmail] = useState("");
  const [removing, setRemoving] = useState<Profile | null>(null);
  const { pending, run } = useAction();
  return (
    <Section id="admins" title="Admin users" description="Admins can approve payments, see revenue and edit everything.">
      <ul className="flex flex-col divide-y rounded-md border">
        {admins.map((a) => (
          <li key={a.id} className="flex items-center gap-3 px-4 py-3">
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="text-body-sm font-semibold">{a.fullName}</p>
              <p className="truncate text-caption text-muted-foreground">{a.email}</p>
            </div>
            {a.id === me ? <Badge tone="info" size="sm">You</Badge> : <Button variant="ghost" size="sm" className="text-danger" onClick={() => setRemoving(a)}>Remove<span className="sr-only"> {a.fullName}</span></Button>}
          </li>
        ))}
      </ul>
      <form className="flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={(e) => { e.preventDefault(); run(() => setAdmin(email, true), () => { toast.success(`${email.trim()} is now an admin`); setEmail(""); }); }}>
        <Field id="admin-email" label="Make someone an admin" helper="They need to have registered first." className="flex-1">
          <Input id="admin-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Their account email" />
        </Field>
        <Button type="submit" variant="secondary" loading={pending} disabled={!email.trim()} className="sm:mb-6"><UserPlus /> Make admin</Button>
      </form>
      <Dialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <DialogContent className="sm:max-w-120">
          <DialogHeader>
            <DialogTitle>Remove {removing?.fullName} as an admin?</DialogTitle>
            <DialogDescription>They&apos;ll lose access to the admin panel straight away. Their account stays.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setRemoving(null)}>Cancel</Button>
            <Button variant="destructive" loading={pending} onClick={() => run(() => setAdmin(removing!.email, false), () => { toast(`${removing!.fullName} is no longer an admin`); setRemoving(null); })}>Remove admin</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Section>
  );
}
