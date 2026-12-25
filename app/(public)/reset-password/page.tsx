import type { Metadata } from "next";

import { AuthCard } from "@/components/public/auth-card";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Choose a new password", referrer: "no-referrer" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <AuthCard title="Choose a new password" description="Use at least 8 characters. You'll need to log in again on every device.">
      <ResetForm token={token} />
    </AuthCard>
  );
}
