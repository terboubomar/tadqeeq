import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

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
  tone?: "default" | "positive" | "negative" | "gold";
  delta?: KpiDelta;
}

const VALUE_TONE: Record<NonNullable<ExecutiveKpiItem["tone"]>, string> = {
  default: "text-foreground",
  positive: "text-success",
  negative: "text-destructive",
  gold: "text-primary-text",
};

/**
 * A single divided summary strip, adapted from 21st.dev Admin Dashboard Cards.
 * Tadqeeq tokens, Arabic RTL labels, and Stripe-style tabular numerical hierarchy.
 */
export function ExecutiveKpiStrip({ items }: { items: ExecutiveKpiItem[] }) {
  return (
    <section aria-label="المؤشرات الرئيسية" className="panel grid grid-cols-2 gap-px overflow-hidden bg-border/70 xl:grid-cols-4">
      {items.map((item) => (
        <KpiCell key={item.label} item={item} />
      ))}
    </section>
  );
}

function KpiCell({ item }: { item: ExecutiveKpiItem }) {
  const tone = item.tone ?? "default";
  const delta = item.delta;
  const isFlat = delta ? Math.abs(delta.value) < 0.05 : false;
  const isGood = delta && !isFlat ? (delta.goodDirection === "up" ? delta.value > 0 : delta.value < 0) : false;

  return (
    <article className="flex min-h-[116px] min-w-0 flex-col justify-center bg-card px-4 py-4 sm:min-h-[124px] sm:px-5">
      <p className="text-[12px] font-medium leading-5 text-muted-foreground">{item.label}</p>
      <p className={cn("num mt-1.5 truncate text-[21px] font-semibold leading-8 tracking-[-0.02em] sm:text-[24px]", VALUE_TONE[tone])}>
        {item.value}
      </p>
      {delta ? (
        <p
          className={cn(
            "mt-1 flex items-center gap-1 text-[11px] font-medium leading-4",
            isFlat ? "text-muted-foreground" : isGood ? "text-success" : "text-destructive",
          )}
        >
          {isFlat ? <Minus className="size-3 shrink-0" /> : delta.value > 0 ? <ArrowUpRight className="size-3 shrink-0" /> : <ArrowDownRight className="size-3 shrink-0" />}
          <span className="truncate">{delta.label}</span>
        </p>
      ) : item.hint ? (
        <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-muted-foreground" title={item.hint}>
          {item.hint}
        </p>
      ) : null}
    </article>
  );
}
