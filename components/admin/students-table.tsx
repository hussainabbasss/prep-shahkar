"use client";

import { Download, Users } from "lucide-react";
import { TimeAgo } from "@/components/product/time-ago";
import Link from "@/components/link";
import { useMemo, useState } from "react";

import { StatusBadge } from "@/components/product/badges";
import { EmptyState } from "@/components/product/feedback";
import { Button } from "@/components/ui/button";
import { formatShortDate } from "@/lib/format";
import type { Profile } from "@/lib/types";
import { AdminTable, MobileCard, MobileList, THead, Td, Th, Tr } from "./table";
import { FilterSelect, SearchInput, Toolbar } from "./toolbar";

type Row = { student: Profile; attempts: number; unpaid: boolean };
/** "unpaid" is a pending student who hasn't sent a payment yet. */
const statusOf = (r: Row) => (r.unpaid ? "unpaid" as const : r.student.status);

const statuses = ["unpaid", "pending", "approved", "rejected", "suspended", "expired"] as const;

export function StudentsTable({ rows, programs }: { rows: Row[]; programs: string[] }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [program, setProgram] = useState("all");
  const [city, setCity] = useState("all");
  const [round, setRound] = useState("all");
  const [ref, setRef] = useState("all");

  const cities = useMemo(() => [...new Set(rows.map((r) => r.student.city).filter(Boolean))].sort(), [rows]);
  const codes = useMemo(() => [...new Set(rows.map((r) => r.student.referralCode).filter(Boolean) as string[])], [rows]);

  const visible = rows.filter((r) => {
    const s = r.student;
    const text = q.trim().toLowerCase();
    return (
      (!text || [s.fullName, s.email, s.phone].some((v) => v.toLowerCase().includes(text))) &&
      (status === "all" || statusOf(r) === status) &&
      (program === "all" || s.targetProgram === program) &&
      (city === "all" || s.city === city) &&
      (round === "all" || String(s.targetRound) === round) &&
      (ref === "all" || s.referralCode === ref)
    );
  });

  const active = !!q || [status, program, city, round, ref].some((v) => v !== "all");
  const clear = () => {
    setQ(""); setStatus("all"); setProgram("all"); setCity("all"); setRound("all"); setRef("all");
  };

  const exportCsv = () => {
    const header = ["Name", "Email", "Phone", "City", "Institution", "Program", "Round", "Status", "Referral", "Signed up", "Access until"];
    const lines = visible.map(({ student: s, unpaid }) =>
      [s.fullName, s.email, s.phone, s.city, s.institution, s.targetProgram, s.targetRound, unpaid ? "not paid" : s.status, s.referralCode ?? "", s.createdAt.slice(0, 10), s.accessExpiresAt?.slice(0, 10) ?? ""]
        // A leading = + - @ would run as a formula in Excel, so those cells are marked as text.
        .map((v) => `"${String(v).replace(/^(?=[=+\-@\t\r])/, "'").replace(/"/g, '""')}"`)
        .join(","),
    );
    const blob = new Blob(["\uFEFF" + [header.join(","), ...lines].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "shahkar-prep-students.csv";
    a.click();
  };

  return (
    <div className="flex flex-col gap-4">
      <Toolbar onClear={clear} active={active}>
        <SearchInput value={q} onChange={setQ} placeholder="Name, email or phone" label="Search students" />
        <FilterSelect label="Status" value={status} onChange={setStatus} options={statuses.map((s) => ({ value: s, label: s === "unpaid" ? "Not paid" : s[0].toUpperCase() + s.slice(1) }))} />
        <FilterSelect label="Program" value={program} onChange={setProgram} options={programs.map((p) => ({ value: p, label: p }))} />
        <FilterSelect label="City" value={city} onChange={setCity} options={cities.map((c) => ({ value: c, label: c }))} />
        <FilterSelect label="Round" value={round} onChange={setRound} options={["1", "2", "3"].map((r) => ({ value: r, label: `Round ${r}` }))} className="md:w-36" />
        <FilterSelect label="Referral" value={ref} onChange={setRef} options={codes.map((c) => ({ value: c, label: c }))} className="md:w-40" />
        <Button variant="secondary" size="md" className="md:ml-auto" onClick={exportCsv}>
          <Download /> Export CSV
        </Button>
      </Toolbar>

      <p className="tabular text-body-sm text-muted-foreground" aria-live="polite">
        {visible.length} of {rows.length} students
      </p>

      {visible.length === 0 ? (
        <EmptyState icon={Users} title="No students match" description="Try fewer filters." action={<Button variant="secondary" onClick={clear}>Clear filters</Button>} />
      ) : (
        <>
          <AdminTable label="Students">
            <THead>
              <tr>
                <Th>Student</Th>
                <Th>Status</Th>
                <Th>Program</Th>
                <Th numeric>Round</Th>
                <Th>City</Th>
                <Th>Referral</Th>
                <Th numeric>Attempts</Th>
                <Th>Signed up</Th>
                <Th>Last login</Th>
              </tr>
            </THead>
            <tbody>
              {visible.map(({ student: s, attempts, unpaid }) => (
                <Tr key={s.id}>
                  <Td>
                    <Link href={`/admin/students/${s.id}`} className="flex flex-col rounded-xs hover:underline">
                      <span className="font-semibold">{s.fullName}</span>
                      <span className="text-caption text-muted-foreground">{s.email}</span>
                    </Link>
                  </Td>
                  <Td><StatusBadge status={unpaid ? "unpaid" : s.status} /></Td>
                  <Td>{s.targetProgram}</Td>
                  <Td numeric>{s.targetRound}</Td>
                  <Td>{s.city}</Td>
                  <Td>{s.referralCode ?? <span className="text-muted-foreground">—</span>}</Td>
                  <Td numeric>{attempts}</Td>
                  <Td className="whitespace-nowrap">{formatShortDate(s.createdAt)}</Td>
                  <Td className="whitespace-nowrap text-muted-foreground">{s.lastLoginAt ? <TimeAgo iso={s.lastLoginAt} /> : "Never"}</Td>
                </Tr>
              ))}
            </tbody>
          </AdminTable>
          <MobileList>
            {visible.map(({ student: s, unpaid }) => (
              <MobileCard key={s.id}>
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/admin/students/${s.id}`} className="flex flex-col">
                    <span className="font-semibold">{s.fullName}</span>
                    <span className="text-caption text-muted-foreground">{s.email}</span>
                  </Link>
                  <StatusBadge status={unpaid ? "unpaid" : s.status} />
                </div>
                <p className="text-body-sm text-muted-foreground">{s.targetProgram} · Round {s.targetRound} · {s.city}</p>
              </MobileCard>
            ))}
          </MobileList>
        </>
      )}
    </div>
  );
}
