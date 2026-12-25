import type { Metadata } from "next";

import { SettingsForm } from "@/components/admin/settings-form";
import { PageHeader } from "@/components/product/page-header";
import { requireAccount } from "@/lib/auth/account";
import { emailIsOn } from "@/lib/email";
import { getSettings, listAdmins, listReferralCodes } from "@/lib/data";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const [settings, referrals, admins, { profile }] = await Promise.all([getSettings(), listReferralCodes(), listAdmins(), requireAccount("admin")]);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Settings" description="Price, payment details, emails and defaults. Every change is logged." />
      <SettingsForm settings={settings} referrals={referrals} admins={admins} me={profile.id} emailOn={emailIsOn()} />
    </div>
  );
}
