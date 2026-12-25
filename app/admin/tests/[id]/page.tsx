import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";

import { TestBuilder } from "@/components/admin/test-builder";
import { Button } from "@/components/ui/button";
import { getTestAdmin } from "@/lib/data";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const d = await getTestAdmin((await params).id);
  return { title: d?.test.name || "New test" };
}

export default async function TestBuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const d = await getTestAdmin((await params).id);
  if (!d) notFound();
  return (
    <div className="flex flex-col gap-4">
      <Button asChild variant="ghost" size="sm" className="self-start"><Link href="/admin/tests"><ArrowLeft /> All tests</Link></Button>
      <TestBuilder test={d.test} questions={d.questions} bank={d.bank} topics={d.topics} />
    </div>
  );
}
