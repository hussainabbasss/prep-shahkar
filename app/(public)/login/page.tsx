import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard } from "@/components/public/auth-card";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ reason?: string; next?: string }> }) {
  const { reason, next } = await searchParams;
  return (
    <AuthCard
      title="Log in"
      description="Welcome back. Pick up where you left off."
      footer={<>New here? <Link href="/register" className="font-semibold text-info hover:underline">Register</Link></>}
    >
      <LoginForm reason={reason} next={next} />
    </AuthCard>
  );
}
