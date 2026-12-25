import type { Metadata } from "next";

import { FeedbackInbox } from "@/components/admin/feedback-inbox";
import { PageHeader } from "@/components/product/page-header";
import { listFeedbackAdmin } from "@/lib/data";

export const metadata: Metadata = { title: "Feedback" };

export default async function FeedbackPage() {
  const rows = await listFeedbackAdmin();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Feedback" description="Bugs, requests and questions from students." />
      <FeedbackInbox rows={rows} />
    </div>
  );
}
