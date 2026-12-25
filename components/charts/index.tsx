"use client";

/**
 * Charts: styling.md §11. Maths = chart-1 (navy), English = chart-2 (amber), comparison = chart-5.
 * Horizontal gridlines only, caption-size axis text, cut-off as a labelled dashed line.
 */
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type Series = { key: string; label: string; color: 1 | 2 | 3 | 4 | 5; dashed?: boolean };

const c = (n: number) => `var(--chart-${n})`;
const axis = { fontSize: 12, fill: "var(--muted-foreground)", fontFamily: "var(--font-jakarta)" };

type TipItem = { dataKey?: string | number; name?: string; value?: number | string; color?: string };
function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: TipItem[]; label?: string | number }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-body-sm shadow-md">
      <p className="mb-1 font-semibold">{label}</p>
      {payload.map((p) => (
        <p key={String(p.dataKey)} className="tabular flex items-center gap-2 text-muted-foreground">
          <span className="size-2 rounded-full" style={{ background: p.color }} aria-hidden />
          {p.name}: <span className="font-semibold text-foreground">{p.value}</span>
        </p>
      ))}
    </div>
  );
}

export function TrendChart({
  data,
  xKey,
  series,
  height = 260,
  reference,
  yDomain,
  summary,
}: {
  data: Record<string, string | number>[];
  xKey: string;
  series: Series[];
  height?: number;
  reference?: { value: number; label: string };
  yDomain?: [number | "auto", number | "auto"];
  summary: string; // text alternative for screen readers (§11)
}) {
  return (
    <figure className="w-full">
      <figcaption className="sr-only">{summary}</figcaption>
      <div style={{ height }} aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart accessibilityLayer={false} data={data} margin={{ top: 12, right: 16, bottom: 0, left: -12 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey={xKey} tick={axis} tickLine={false} axisLine={{ stroke: "var(--border)" }} />
            <YAxis tick={axis} tickLine={false} axisLine={false} domain={yDomain ?? ["auto", "auto"]} width={44} />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: "var(--border)" }} />
            {series.length > 1 && <Legend iconType="circle" iconSize={8} wrapperStyle={{ ...axis, paddingTop: 8 }} />}
            {reference && (
              <ReferenceLine
                y={reference.value}
                stroke="var(--foreground)"
                strokeDasharray="5 4"
                strokeWidth={1.5}
                label={{ value: reference.label, position: "insideTopRight", ...axis, fill: "var(--foreground)" }}
              />
            )}
            {series.map((s) => (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.label}
                stroke={c(s.color)}
                strokeWidth={2.5}
                strokeDasharray={s.dashed ? "4 4" : undefined}
                dot={{ r: 3.5, fill: c(s.color), strokeWidth: 0 }}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}

export function BarsChart({
  data,
  xKey,
  series,
  height = 260,
  stacked = false,
  horizontal = false,
  summary,
  yDomain,
  categoryWidth = 120,
}: {
  data: Record<string, string | number>[];
  xKey: string;
  series: Series[];
  height?: number;
  stacked?: boolean;
  horizontal?: boolean;
  summary: string;
  yDomain?: [number, number];
  categoryWidth?: number;
}) {
  return (
    <figure className="w-full">
      <figcaption className="sr-only">{summary}</figcaption>
      <div style={{ height }} aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart accessibilityLayer={false} data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 8, right: 16, bottom: 0, left: horizontal ? 0 : -12 }}>
            <CartesianGrid vertical={horizontal} horizontal={!horizontal} stroke="var(--border)" />
            {horizontal ? (
              <>
                <XAxis type="number" tick={axis} tickLine={false} axisLine={false} domain={yDomain} />
                <YAxis type="category" dataKey={xKey} tick={axis} tickLine={false} axisLine={false} width={categoryWidth} />
              </>
            ) : (
              <>
                <XAxis dataKey={xKey} tick={axis} tickLine={false} axisLine={{ stroke: "var(--border)" }} />
                <YAxis tick={axis} tickLine={false} axisLine={false} width={44} domain={yDomain} />
              </>
            )}
            <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)" }} />
            {series.length > 1 && <Legend iconType="circle" iconSize={8} wrapperStyle={{ ...axis, paddingTop: 8 }} />}
            {series.map((s, i) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                fill={c(s.color)}
                stackId={stacked ? "a" : undefined}
                radius={stacked ? (i === series.length - 1 ? [4, 4, 0, 0] : 0) : horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]}
                maxBarSize={horizontal ? 18 : 36}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
