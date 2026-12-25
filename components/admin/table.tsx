import { cn } from "@/lib/utils";

/** Admin tables: styling.md §9.11. 52px rows, overline headers on muted, numbers right-aligned + tabular. */
export function AdminTable({ children, className, label }: { children: React.ReactNode; className?: string; label?: string }) {
  return (
    <div role="region" aria-label={label ? `${label} table` : "Table"} tabIndex={0} className={cn("hidden overflow-x-auto rounded-lg border bg-card md:block", className)}>
      <table className="w-full border-collapse text-body-sm" aria-label={label}>
        {children}
      </table>
    </div>
  );
}

export function THead({ children }: { children: React.ReactNode }) {
  return <thead className="sticky top-0 z-10 bg-muted">{children}</thead>;
}

export function Th({ children, numeric, className }: { children?: React.ReactNode; numeric?: boolean; className?: string }) {
  return (
    <th
      scope="col"
      className={cn(
        "h-10 px-4 text-left align-middle text-overline whitespace-nowrap text-muted-foreground uppercase",
        numeric && "text-right",
        className,
      )}
    >
      {children}
    </th>
  );
}

export function Tr({ children, className, selected, onClick }: { children: React.ReactNode; className?: string; selected?: boolean; onClick?: () => void }) {
  return (
    <tr
      onClick={onClick}
      data-selected={selected || undefined}
      className={cn(
        "h-13 border-t transition-colors hover:bg-muted/60 data-[selected]:bg-secondary",
        onClick && "cursor-pointer",
        className,
      )}
    >
      {children}
    </tr>
  );
}

export function Td({ children, numeric, className, colSpan }: { children?: React.ReactNode; numeric?: boolean; className?: string; colSpan?: number }) {
  return (
    <td colSpan={colSpan} className={cn("px-4 py-2 align-middle", numeric && "tabular text-right", className)}>
      {children}
    </td>
  );
}

/** Stacked cards that replace the table below md. */
export function MobileList({ children, className }: { children: React.ReactNode; className?: string }) {
  return <ul className={cn("flex flex-col gap-3 md:hidden", className)}>{children}</ul>;
}

export function MobileCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return <li className={cn("flex flex-col gap-2 rounded-lg border bg-card p-4", className)}>{children}</li>;
}

export function KV({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-caption text-muted-foreground">{label}</dt>
      <dd className="text-body-sm font-semibold break-words">{children}</dd>
    </div>
  );
}
