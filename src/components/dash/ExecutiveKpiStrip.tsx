import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { useId } from "react";
import { Area, AreaChart, ResponsiveContainer, Tooltip } from "recharts";

import { cn } from "@/lib/utils";

export interface KpiDelta {
  /** Signed numeric change; 0 renders neutral. */
  value: number;
  /** Formatted text next to the arrow, e.g. "1.4 نقطة عن أغسطس". */
  label: string;
  /** Which direction is good news for this metric. */
  goodDirection: "up" | "down";
}

export interface ExecutiveKpiItem {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  tone?: "default" | "positive" | "negative" | "gold";
  delta?: KpiDelta;
  /** Optional series for a compact sparkline beside the figure. */
  spark?: number[];
  /** Optional labels matching `spark` for hover tooltips. */
  sparkLabels?: string[];
  /** Optional formatter for sparkline hover values. */
  sparkFormat?: (v: number) => string;
  /** Chart stroke token for the sparkline. */
  sparkColor?: string;
}

const VALUE_TONE: Record<NonNullable<ExecutiveKpiItem["tone"]>, string> = {
  default: "text-foreground",
  positive: "text-success",
  negative: "text-destructive",
  gold: "text-primary-text",
};

const ICON_TONE: Record<NonNullable<ExecutiveKpiItem["tone"]>, string> = {
  default: "bg-secondary text-primary-text",
  positive: "bg-success-soft text-success",
  negative: "bg-destructive-soft text-destructive",
  gold: "bg-secondary text-primary-text",
};

const TOP_BAR_TONE: Record<NonNullable<ExecutiveKpiItem["tone"]>, string> = {
  default: "from-border/80 via-border/30 to-transparent",
  positive: "from-success/55 via-success/15 to-transparent",
  negative: "from-destructive/55 via-destructive/15 to-transparent",
  gold: "from-primary/70 via-primary/20 to-transparent",
};

/**
 * Top 4-column executive KPI strip inspired by 21st.dev Charts & KPI Cards (Layro) and Stat Card.
 * Built in Tadqeeq's OKLCH tokens, RTL layout, and Stripe-inspired tabular numeral hierarchy.
 */
export function ExecutiveKpiStrip({ items }: { items: ExecutiveKpiItem[] }) {
  return (
    <section aria-label="المؤشرات الرئيسية" className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item, idx) => (
        <KpiSparkCard key={item.label} item={item} index={idx} />
      ))}
    </section>
  );
}

function KpiSparkCard({ item, index }: { item: ExecutiveKpiItem; index: number }) {
  const uid = useId().replace(/:/g, "");
  const Icon = item.icon;
  const tone = item.tone ?? "default";
  const sparkData =
    item.spark && item.spark.length >= 2
      ? item.spark.map((v, i) => ({ i, v, label: item.sparkLabels?.[i] ?? "" }))
      : null;
  const stroke = item.sparkColor ?? "var(--color-primary)";

  const delta = item.delta;
  const isFlat = delta ? Math.abs(delta.value) < 0.05 : false;
  const isGood = delta && !isFlat ? (delta.goodDirection === "up" ? delta.value > 0 : delta.value < 0) : false;

  return (
    <article
      className="panel group relative flex flex-col justify-between gap-3 overflow-hidden p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm sm:p-5"
      style={{ animationDelay: `${index * 45}ms` }}
    >
      <span aria-hidden className={cn("pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-l", TOP_BAR_TONE[tone])} />

      <div className="flex items-start justify-between gap-3">
        <p className="text-[12.5px] font-medium leading-5 text-muted-foreground">{item.label}</p>
        <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg transition-transform duration-200 group-hover:scale-105", ICON_TONE[tone])}>
          <Icon className="size-4" />
        </span>
      </div>

      <div className="flex items-end justify-between gap-3">
        <p className={cn("num min-w-0 truncate text-[22px] font-semibold leading-none tracking-[-0.025em] sm:text-[25px]", VALUE_TONE[tone])}>
          {item.value}
        </p>
        {sparkData ? (
          <div className="h-10 w-22 shrink-0" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sparkData} margin={{ top: 3, right: 2, left: 2, bottom: 2 }}>
                <defs>
                  <linearGradient id={`kpi-${uid}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={stroke} stopOpacity={0.24} />
                    <stop offset="100%" stopColor={stroke} stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                {item.sparkFormat ? (
                  <Tooltip
                    cursor={{ stroke: "var(--color-border)", strokeWidth: 1 }}
                    content={({ active, payload }) => {
                      const pt = active ? (payload?.[0]?.payload as { v: number; label: string } | undefined) : undefined;
                      if (!pt) return null;
                      return (
                        <div dir="rtl" className="rounded-lg border border-border bg-popover px-2 py-1 text-[10.5px] shadow-sm">
                          {pt.label ? <span className="text-muted-foreground">{pt.label} · </span> : null}
                          <span className="num font-semibold text-foreground">{item.sparkFormat!(pt.v)}</span>
                        </div>
                      );
                    }}
                  />
                ) : null}
                <Area
                  type="monotone"
                  dataKey="v"
                  stroke={stroke}
                  strokeWidth={1.85}
                  fill={`url(#kpi-${uid})`}
                  dot={false}
                  activeDot={{ r: 3, stroke: "var(--color-card)", strokeWidth: 1.5, fill: stroke }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : null}
      </div>

      <div className="flex min-h-[22px] flex-wrap items-center gap-1.5">
        {delta ? (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
              isFlat ? "bg-muted text-muted-foreground" : isGood ? "bg-success-soft text-success" : "bg-destructive-soft text-destructive",
            )}
          >
            {isFlat ? <Minus className="size-3" /> : delta.value > 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
            <span>{delta.label}</span>
          </span>
        ) : item.hint ? (
          <p className="line-clamp-1 text-[11.5px] leading-4 text-muted-foreground" title={item.hint}>
            {item.hint}
          </p>
        ) : null}
      </div>
    </article>
  );
}