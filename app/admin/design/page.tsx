import type { Metadata } from "next";

import { PageHeader } from "@/components/product/page-header";
import { DesignCatalogue } from "./catalogue";

export const metadata: Metadata = { title: "Design system" };

/** Every component in every state, light and dark side by side (styling.md §15.4, roadmap 1.2). */
export default function DesignPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Design system"
        description="Every component in every state, in light and dark. Review this page before each release. Source of truth: docs/styling.md."
      />
      <DesignCatalogue />
    </div>
  );
}
