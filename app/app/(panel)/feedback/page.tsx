import { MessageSquare, MessageSquareReply } from "lucide-react";
import type { Metadata } from "next";

import { EmptyState } from "@/components/product/feedback";
import { PageHeader, SectionTitle } from "@/components/product/page-header";
import { FeedbackForm } from "@/components/student/feedback-form";
import { feedbackCategories } from "@/components/student/labels";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { listMyFeedback } from "@/lib/data";
import { formatDate } from "@/lib/format";
import type { FeedbackStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Feedback" };

const statusBadge: Record<FeedbackStatus, { tone: "info" | "warning" | "success"; label: string }> = {
  new: { tone: "info", label: "Received" },
  in_progress: { tone: "warning", label: "In progress" },
  resolved: { tone: "success", label: "Resolved" },
};

export default async function FeedbackPage() {
  const items = await listMyFeedback();
  return (
    <div className="flex flex-col gap-8">
      <PageHeader eyebrow="Account" title="Feedback" description="Found a bug, want a feature or have a payment question? Tell us here." />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card className="self-start">
          <h2 className="text-h4">Send feedback</h2>
          <FeedbackForm />
        </Card>
        <section aria-labelledby="past" className="flex flex-col gap-4">
          <SectionTitle><span id="past">Your feedback</span></SectionTitle>
          {items.length === 0 ? (
            <EmptyState icon={MessageSquare} title="Nothing sent yet" description="Your messages and our replies will appear here." />
          ) : (
            <ul className="flex flex-col gap-4">
              {items.map((f) => (
                <li key={f.id} className="flex flex-col gap-3 rounded-lg border bg-card p-4 md:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-overline uppercase text-muted-foreground">
                      {feedbackCategories.find((c) => c.value === f.category)?.label} · {formatDate(f.createdAt)}
                    </p>
                    <Badge tone={statusBadge[f.status].tone} size="sm">{statusBadge[f.status].label}</Badge>
                  </div>
                  <p className="text-body">{f.message}</p>
                  {f.adminReply && (
                    <div className="flex gap-3 rounded-md bg-muted p-3">
                      <MessageSquareReply className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
                      <div>
                        <p className="text-body-sm font-semibold">Reply from Shahkar Prep</p>
                        <p className="text-body-sm">{f.adminReply}</p>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
