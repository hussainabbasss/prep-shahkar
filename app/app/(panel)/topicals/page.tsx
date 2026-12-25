import type { Metadata } from "next";

import { PageHeader } from "@/components/product/page-header";
import { TopicalsBrowser } from "@/components/student/topicals-browser";
import { listTopicals } from "@/lib/data";

export const metadata: Metadata = { title: "Topic practice" };

export default async function TopicalsPage() {
  const rows = await listTopicals();
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Practise"
        title="Topic practice"
        description="Untimed practice, one topic at a time. You'll see the answer and the method straight after each question."
      />
      <TopicalsBrowser rows={rows} />
    </div>
  );
}
