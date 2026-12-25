import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { getAttemptForTaking } from "@/lib/data";
import { ExamClient } from "./exam-client";

export const metadata: Metadata = { title: "Test in progress" };

/**
 * Test-taking screen (overview §5.3, styling.md §10). Shared by every test type.
 * No sidebar, banners or notifications here (rule R9).
 */
export default async function AttemptPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  const data = await getAttemptForTaking(attemptId);
  if (!data) notFound();
  if (data.attempt.status !== "in_progress" || !data.test) redirect(`/app/attempt/${attemptId}/result`);
  return <ExamClient {...data} test={data.test} />;
}
