import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard } from "@/components/public/auth-card";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Forgot password" };

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <AuthCard
      title="Reset your password"
      description="Enter the email you registered with and we'll send you a reset link."
      footer={<Link href="/login" className="font-semibold text-info hover:underline">Back to log in</Link>}
    >
      <ForgotForm linkFailed={error === "link"} />
    </AuthCard>
  );
}
