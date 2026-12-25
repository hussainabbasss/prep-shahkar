import { CalendarClock } from "lucide-react";
import type { Metadata } from "next";

import { InlineAlert } from "@/components/product/feedback";
import { PageHeader } from "@/components/product/page-header";
import { DetailsForm, DevicesList, PasswordForm, ThemePreference } from "@/components/student/profile-forms";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { getProfilePage } from "@/lib/data";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Profile" };

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card className="gap-5">
      <div className="flex flex-col gap-1">
        <CardTitle as="h2">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </div>
      {children}
    </Card>
  );
}

export default async function ProfilePage() {
  const { profile, sessions, programs, settings } = await getProfilePage();
  const daysLeft = profile.accessExpiresAt
    ? Math.ceil((new Date(profile.accessExpiresAt).getTime() - Date.now()) / 86400000)
    : null;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader eyebrow="Account" title="Profile" />

      <div className="flex items-center gap-4 rounded-lg border bg-card p-4 md:p-5">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground">
          <CalendarClock className="size-5" aria-hidden />
        </span>
        <div className="flex-1">
          <p className="text-body-sm text-muted-foreground">Access until</p>
          <p className="text-h4">{profile.accessExpiresAt ? formatDate(profile.accessExpiresAt) : "No end date"}</p>
        </div>
        {daysLeft !== null && <p className="tabular text-body-sm text-muted-foreground">{daysLeft} days left</p>}
      </div>
      {daysLeft !== null && daysLeft <= 14 && (
        <InlineAlert tone="warning" title="Your access ends soon">Renew before it expires to keep your history and progress.</InlineAlert>
      )}

      <Section title="Your details">
        <DetailsForm profile={profile} programs={programs} />
      </Section>
      <Section title="Active devices" description={`You can be logged in on up to ${settings.maxDevices} devices at a time.`}>
        <DevicesList sessions={sessions} maxDevices={settings.maxDevices} />
      </Section>
      <Section title="Appearance" description="System follows your phone or computer setting.">
        <ThemePreference />
      </Section>
      <Section title="Password">
        <PasswordForm email={profile.email} />
      </Section>
    </div>
  );
}
