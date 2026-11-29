import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { useId } from "react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";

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

/**
 * Top 4-column executive KPI strip inspired by 21st.dev Charts & KPI Cards (Layro) and Stat Card.
 * Built in Tadqeeq's OKLCH tokens, RTL layout, and Stripe-inspired tabular numeral hierarchy.
 */
export function ExecutiveKpiStrip({ items }: { items: ExecutiveKpiItem[] }) {
  return (
    <section aria-label="المؤشرات الرئيسية" className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <KpiSparkCard key={item.label} item={item} />
      ))}
    </section>
  );
}

function KpiSparkCard({ item }: { item: ExecutiveKpiItem }) {
  const uid = useId().replace(/:/g, "");
  const Icon = item.icon;
  const tone = item.tone ?? "default";
  const sparkData = item.spark && item.spark.length >= 2 ? item.spark.map((v, i) => ({ i, v })) : null;
  const stroke = item.sparkColor ?? "var(--color-primary)";

  const delta = item.delta;
  const isFlat = delta ? Math.abs(delta.value) < 0.05 : false;
  const isGood = delta && !isFlat ? (delta.goodDirection === "up" ? delta.value > 0 : delta.value < 0) : false;

  return (
    <article className="panel group flex flex-col justify-between gap-3 p-4 transition-colors duration-200 hover:border-primary/35 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[12.5px] font-medium leading-5 text-muted-foreground">{item.label}</p>
        <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", ICON_TONE[tone])}>
          <Icon className="size-4" />
        </span>
      </div>

      <div className="flex items-end justify-between gap-3">
        <p className={cn("num min-w-0 truncate text-[22px] font-semibold leading-none tracking-[-0.025em] sm:text-[25px]", VALUE_TONE[tone])}>
          {item.value}
        </p>
        {sparkData ? (
          <div aria-hidden className="h-9 w-20 shrink-0" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sparkData} margin={{ top: 2, right: 1, left: 1, bottom: 1 }}>
                <defs>
                  <linearGradient id={`kpi-${uid}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={stroke} stopOpacity={0.22} />
                    <stop offset="100%" stopColor={stroke} stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <Area type="monotone" dataKey="v" stroke={stroke} strokeWidth={1.75} fill={`url(#kpi-${uid})`} dot={false} isAnimationActive={false} />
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