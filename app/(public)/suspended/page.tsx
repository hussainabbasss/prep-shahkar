import { CirclePause } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard, StatusIcon } from "@/components/public/auth-card";
import { LogOutButton } from "@/components/public/log-out-button";
import { Button } from "@/components/ui/button";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Account suspended" };

export default function SuspendedPage() {
  return (
    <AuthCard
      icon={<StatusIcon tone="neutral"><CirclePause /></StatusIcon>}
      title="Your account is suspended"
      description="We suspended this account because it was used on many different devices, which usually means it's being shared. If you think this is a mistake, contact us and we'll look into it."
    >
      <Button asChild variant="secondary" size="lg" className="w-full"><Link href={`mailto:${site.supportEmail}`}>Contact support</Link></Button>
      <LogOutButton />
    </AuthCard>
  );
}
