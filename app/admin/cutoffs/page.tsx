import type { Metadata } from "next";

import { CutoffsManager } from "@/components/admin/cutoffs-manager";
import { InlineAlert } from "@/components/product/feedback";
import { PageHeader } from "@/components/product/page-header";
import { isMock } from "@/lib/auth/mock-flag";
import { getPrograms, getSettings, listCutoffs } from "@/lib/data";

export const metadata: Metadata = { title: "Cut-offs" };

export default async function CutoffsPage() {
  const [cutoffs, programs, settings] = await Promise.all([listCutoffs(), getPrograms(), getSettings()]);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Cut-offs" description="Past IBA cut-offs used by the score predictor." />
      {isMock && <InlineAlert tone="info" title="Sample values">These numbers are placeholders. Enter the real cut-offs with source links before launch.</InlineAlert>}
      <CutoffsManager cutoffs={cutoffs} programs={programs} band={settings.predictorBand} />
    </div>
  );
}
