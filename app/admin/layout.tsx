import type { Metadata } from "next";

import { after } from "next/server";

import { AdminShell } from "@/components/shell/admin-shell";
import { requireAccount } from "@/lib/auth/account";
import { isMock } from "@/lib/auth/mock-flag";
import { getAdminBadges } from "@/lib/data";
import { allow } from "@/lib/rate-limit";
import { syncMail } from "@/lib/support-mail";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin · Shahkar Prep" } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { profile: admin } = await requireAccount("admin");
  // Checks for new mail behind the page, at most once a minute, so the count in the menu keeps up.
  if (!isMock) after(async () => { if (await allow("mail-sync", 1, 60)) await syncMail(); });
  return (
    <AdminShell badges={await getAdminBadges()} name={admin.fullName} email={admin.email}>
      {children}
    </AdminShell>
  );
}
