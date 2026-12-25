import type { Metadata } from "next";

import { AdminShell } from "@/components/shell/admin-shell";
import { requireAccount } from "@/lib/auth/account";
import { getAdminBadges } from "@/lib/data";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin · Shahkar Prep" } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { profile: admin } = await requireAccount("admin");
  return (
    <AdminShell badges={await getAdminBadges()} name={admin.fullName} email={admin.email}>
      {children}
    </AdminShell>
  );
}
