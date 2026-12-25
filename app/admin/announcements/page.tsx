import type { Metadata } from "next";

import { AnnouncementsManager } from "@/components/admin/announcements-manager";
import { PageHeader } from "@/components/product/page-header";
import { listAnnouncements } from "@/lib/data";

export const metadata: Metadata = { title: "Announcements" };

export default async function AnnouncementsPage() {
  const items = await listAnnouncements();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Announcements" description="Banners on the student dashboard. Never shown during a timed test." />
      <AnnouncementsManager items={items} />
    </div>
  );
}
