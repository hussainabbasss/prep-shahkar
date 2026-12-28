import { ArrowLeft, Flag, Laptop, MessageSquare, Smartphone } from "lucide-react";
import type { Metadata } from "next";
import { TimeAgo } from "@/components/product/time-ago";
import Link from "@/components/link";
import { notFound } from "next/navigation";

import { SignOutDeviceButton, StudentActions } from "@/components/admin/student-actions";
import { AdminTable, KV, THead, Td, Th, Tr } from "@/components/admin/table";
import { FlagStatusBadge, StatusBadge } from "@/components/product/badges";
import { EmptyState, InlineAlert } from "@/components/product/feedback";
import { SectionTitle } from "@/components/product/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getPrograms, getStudentDetail } from "@/lib/data";
import { formatDate, formatDateTime, formatMinutes, formatMoney } from "@/lib/format";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const d = await getStudentDetail((await params).id);
  return { title: d?.student.fullName ?? "Student" };
}

const flagReason: Record<string, string> = {
  wrong_key: "Wrong answer key",
  two_correct: "Two correct options",
  typo: "Typo / unclear wording",
  explanation_wrong: "Explanation is wrong",
  rendering: "Image or maths not showing",
  other: "Other",
};

export default async function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [d, programs] = await Promise.all([getStudentDetail(id), getPrograms()]);
  if (!d) notFound();
  const s = d.student;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <Button asChild variant="ghost" size="sm" className="self-start">
          <Link href="/admin/students"><ArrowLeft /> All students</Link>
        </Button>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-h1-m md:text-h1">{s.fullName}</h1>
              <StatusBadge status={s.status === "pending" && !d.payments.some((p) => p.status === "pending") ? "unpaid" : s.status} />
            </div>
            <p className="text-body text-muted-foreground">
              {s.email} · {s.phone}
            </p>
          </div>
          <StudentActions id={s.id} name={s.fullName} status={s.status} programs={programs} program={s.targetProgram} />
        </div>
      </div>

      {d.deviceSwitches > 3 && (
        <InlineAlert tone="warning" title="Possible account sharing">
          This account has logged in {d.deviceSwitches} times in the last 7 days. Check the devices and IPs below before suspending.
        </InlineAlert>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <Card>
          <h2 className="text-h4">Profile</h2>
          <dl className="grid grid-cols-2 gap-4">
            <KV label="City">{s.city}</KV>
            <KV label="School / college">{s.institution}</KV>
            <KV label="Target program">{s.targetProgram}</KV>
            <KV label="Target round">Round {s.targetRound}</KV>
            <KV label="Referral code">{s.referralCode ?? "None"}</KV>
            <KV label="Signed up">{formatDate(s.createdAt)}</KV>
            <KV label="Approved">{formatDate(s.approvedAt)}</KV>
            <KV label="Access until">{formatDate(s.accessExpiresAt)}</KV>
            <KV label="Last login">{s.lastLoginAt ? <TimeAgo iso={s.lastLoginAt} /> : "Never"}</KV>
          </dl>
        </Card>

        <div className="flex flex-col gap-3">
          <SectionTitle>Devices</SectionTitle>
          <ul className="flex flex-col divide-y rounded-lg border bg-card">
            {d.sessions.length === 0 && <li className="px-4 py-3 text-body-sm text-muted-foreground">Not logged in anywhere.</li>}
            {d.sessions.map((sess) => {
              const Icon = /iPhone|Android/.test(sess.deviceLabel) ? Smartphone : Laptop;
              return (
                <li key={sess.id} className="flex items-center gap-3 px-4 py-3">
                  <Icon className="size-5 text-muted-foreground" aria-hidden />
                  <div className="flex flex-1 flex-col">
                    <p className="text-body-sm font-semibold">
                      {sess.deviceLabel} {sess.current && <Badge tone="info" size="sm" className="ml-1">Active now</Badge>}
                    </p>
                    <p className="tabular text-caption text-muted-foreground">IP {sess.ip} · last active <TimeAgo iso={sess.lastSeenAt} /></p>
                  </div>
                  <SignOutDeviceButton id={sess.id} device={sess.deviceLabel} />
                </li>
              );
            })}
          </ul>

          <SectionTitle className="mt-4">Payments</SectionTitle>
          <ul className="flex flex-col divide-y rounded-lg border bg-card">
            {d.payments.length === 0 && <li className="px-4 py-3 text-body-sm text-muted-foreground">No payments.</li>}
            {d.payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="flex flex-1 flex-col">
                  <p className="tabular text-body-sm font-semibold">{formatMoney(p.amount)} · {p.method}</p>
                  <p className="text-caption text-muted-foreground">
                    <span className="font-mono">{p.transactionId}</span> · {formatDateTime(p.createdAt)}
                  </p>
                  {p.rejectionReason && <p className="text-caption text-danger">{p.rejectionReason}</p>}
                </div>
                <StatusBadge status={p.status} />
              </li>
            ))}
          </ul>
        </div>
      </div>

      <section className="flex flex-col gap-3">
        <SectionTitle>Attempts and scores</SectionTitle>
        {d.attempts.length === 0 ? (
          <EmptyState icon={Laptop} title="No attempts yet" description="Attempts appear here once this student starts a test." />
        ) : (
          <AdminTable label="Attempts" className="block">
            <THead>
              <tr>
                <Th>Test</Th>
                <Th numeric>Attempt</Th>
                <Th>Date</Th>
                <Th numeric>Maths</Th>
                <Th numeric>English</Th>
                <Th numeric>Total</Th>
                <Th numeric>Time used</Th>
              </tr>
            </THead>
            <tbody>
              {d.attempts.map(({ attempt: a, test }) => (
                <Tr key={a.id}>
                  <Td className="font-semibold">{test.name}</Td>
                  <Td numeric>#{a.attemptNumber}</Td>
                  <Td className="whitespace-nowrap">{formatDateTime(a.startedAt)}</Td>
                  <Td numeric>{a.sectionScores.find((x) => x.key === "maths")?.score ?? "—"}</Td>
                  <Td numeric>{a.sectionScores.find((x) => x.key === "english")?.score ?? "—"}</Td>
                  <Td numeric className="font-bold">{a.scoreTotal} / {a.maxTotal}</Td>
                  <Td numeric>{formatMinutes(a.timeUsedSeconds)}</Td>
                </Tr>
              ))}
            </tbody>
          </AdminTable>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="flex flex-col gap-3">
          <SectionTitle>Reported questions</SectionTitle>
          {d.flags.length === 0 ? (
            <EmptyState icon={Flag} title="No reports" />
          ) : (
            <ul className="flex flex-col divide-y rounded-lg border bg-card">
              {d.flags.map((f) => (
                <li key={f.id} className="flex items-start gap-3 px-4 py-3">
                  <div className="flex flex-1 flex-col gap-0.5">
                    <p className="text-body-sm font-semibold">{flagReason[f.reason]}</p>
                    {f.comment && <p className="text-caption text-muted-foreground">“{f.comment}”</p>}
                    <p className="text-caption text-muted-foreground"><TimeAgo iso={f.createdAt} /></p>
                  </div>
                  <FlagStatusBadge status={f.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="flex flex-col gap-3">
          <SectionTitle>Feedback</SectionTitle>
          {d.feedback.length === 0 ? (
            <EmptyState icon={MessageSquare} title="No feedback" />
          ) : (
            <ul className="flex flex-col divide-y rounded-lg border bg-card">
              {d.feedback.map((f) => (
                <li key={f.id} className="flex flex-col gap-1 px-4 py-3">
                  <p className="text-caption font-bold text-muted-foreground uppercase">{f.category}</p>
                  <p className="text-body-sm">{f.message}</p>
                  {f.adminReply && <p className="text-caption text-info">Reply: {f.adminReply}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
