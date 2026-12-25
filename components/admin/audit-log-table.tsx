"use client";

import { ChevronDown, ScrollText } from "lucide-react";
import { Fragment, useState } from "react";

import { EmptyState } from "@/components/product/feedback";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import type { AuditEntry } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AdminTable, MobileCard, MobileList, THead, Td, Th, Tr } from "./table";
import { FilterSelect, SearchInput, Toolbar } from "./toolbar";

function Diff({ e }: { e: AuditEntry }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {(["before", "after"] as const).map((k) => (
        <div key={k} className="flex flex-col gap-1">
          <p className="text-overline text-muted-foreground uppercase">{k}</p>
          <pre className={cn("overflow-x-auto rounded-md p-3 text-caption", k === "before" ? "bg-danger-soft" : "bg-success-soft")}>{JSON.stringify(e[k] ?? {}, null, 2)}</pre>
        </div>
      ))}
    </div>
  );
}

export function AuditLogTable({ entries }: { entries: AuditEntry[] }) {
  const [q, setQ] = useState("");
  const [entity, setEntity] = useState("all");
  const [open, setOpen] = useState<string | null>(null);
  const entities = [...new Set(entries.map((e) => e.entity))];
  const visible = entries.filter(
    (e) => (entity === "all" || e.entity === entity) && (!q.trim() || `${e.summary} ${e.action} ${e.actor} ${e.entityId}`.toLowerCase().includes(q.toLowerCase())),
  );

  return (
    <div className="flex flex-col gap-4">
      <Toolbar onClear={() => { setQ(""); setEntity("all"); }} active={!!q || entity !== "all"}>
        <SearchInput value={q} onChange={setQ} placeholder="Search actions" label="Search audit log" />
        <FilterSelect label="Entity" value={entity} onChange={setEntity} options={entities.map((x) => ({ value: x, label: x.replace("_", " ") }))} />
      </Toolbar>
      {visible.length === 0 ? (
        <EmptyState icon={ScrollText} title="No matching entries" />
      ) : (
        <>
          <AdminTable label="Audit log">
            <THead>
              <tr>
                <Th>When</Th>
                <Th>Who</Th>
                <Th>Action</Th>
                <Th>Summary</Th>
                <Th><span className="sr-only">Details</span></Th>
              </tr>
            </THead>
            <tbody>
              {visible.map((e) => {
                const hasDiff = !!(e.before || e.after);
                const expanded = open === e.id;
                return (
                  <Fragment key={e.id}>
                    <Tr>
                      <Td className="tabular whitespace-nowrap text-muted-foreground">{formatDateTime(e.createdAt)}</Td>
                      <Td className="whitespace-nowrap">{e.actor}</Td>
                      <Td><code className="rounded-xs bg-muted px-1.5 py-0.5 text-caption">{e.action}</code></Td>
                      <Td>{e.summary}</Td>
                      <Td className="text-right">
                        {hasDiff && (
                          <Button variant="ghost" size="sm" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : e.id)}>
                            Changes <ChevronDown className={cn("transition-transform", expanded && "rotate-180")} />
                          </Button>
                        )}
                      </Td>
                    </Tr>
                    {expanded && (
                      <tr className="border-t bg-muted/40">
                        <td colSpan={5} className="px-4 py-4"><Diff e={e} /></td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </AdminTable>
          <MobileList>
            {visible.map((e) => (
              <MobileCard key={e.id}>
                <p className="text-caption text-muted-foreground">{formatDateTime(e.createdAt)} · {e.actor}</p>
                <p className="text-body-sm">{e.summary}</p>
                <code className="self-start rounded-xs bg-muted px-1.5 py-0.5 text-caption">{e.action}</code>
                {(e.before || e.after) && (
                  <details>
                    <summary className="cursor-pointer text-body-sm font-semibold text-info">Changes</summary>
                    <div className="mt-2"><Diff e={e} /></div>
                  </details>
                )}
              </MobileCard>
            ))}
          </MobileList>
        </>
      )}
    </div>
  );
}
