import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import { PlatformName } from "@/components/brand/PlatformLogo";
import { CostDefinitionNote } from "@/components/dash/CostDefinitionNote";
import { count, money, percent, sar } from "@/lib/format";
import type { StoredPeriod } from "@/lib/periods";
import { PLATFORM_COST_FORMULA_AR } from "@/lib/reporting-metrics";
import { cn } from "@/lib/utils";

const BREAKDOWN_FILLS = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "oklch(0.72 0.02 210)",
];

export interface CostBreakdownSlice {
  label: string;
  amount: number;
}

/**
 * Answer-first executive cost breakdown panel inspired by 21st.dev Charts & KPI Cards (DonutBreakdown).
 * Pairs the headline SAR cost & percentage with an interactive Recharts donut ring and tabular legend.
 */
export function CostBreakdownHero({
  periodLabel,
  platform,
  branchCount,
  totalCost,
  costPct,
  costPctChange,
  previousLabel,
  slices,
  secondaryLine,
}: {
  periodLabel: string;
  platform: StoredPeriod["platform"];
  branchCount: number;
  totalCost: number;
  costPct: number | null;
  costPctChange: number | null;
  previousLabel?: string;
  slices: CostBreakdownSlice[];
  secondaryLine?: { label: string; value: string; hint?: string }[];
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const totalSlices = slices.reduce((sum, s) => sum + s.amount, 0);
  const chartData = slices.map((slice, index) => ({
    name: slice.label,
    value: slice.amount,
    share: totalSlices > 0 ? slice.amount / totalSlices : 0,
    fill: BREAKDOWN_FILLS[index % BREAKDOWN_FILLS.length]!,
  }));
  const activeSlice = activeIndex !== null ? chartData[activeIndex] : undefined;

  const isFlat = costPctChange !== null && Math.abs(costPctChange) < 0.05;
  const isUp = costPctChange !== null && costPctChange > 0;

  return (
    <section aria-labelledby="period-headline" className="panel relative overflow-hidden">
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-l from-primary/65 via-primary/20 to-transparent" />
      <div className="grid xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        {/* Start: Answer-first headline + Donut ring */}
        <div className="flex flex-col justify-between gap-5 p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-muted-foreground">
                <span>{periodLabel}</span>
                <span>·</span>
                <PlatformName platform={platform} iconClassName="size-4 rounded" />
                <span>·</span>
                <span>
                  <span className="num">{count(branchCount)}</span> فرع
                </span>
              </p>

              <h2 id="period-headline" className="mt-2.5 font-display text-[18px] font-bold leading-snug text-foreground sm:text-[20px]">
                أخذت المنصة
                <span className="mt-1 flex flex-wrap items-baseline gap-1.5">
                  <span className="num text-[32px] font-semibold tracking-[-0.03em] text-foreground sm:text-[40px]">{money(totalCost)}</span>
                  <span className="text-[15px] font-normal text-muted-foreground">ر.س</span>
                </span>
              </h2>

              <p className="mt-1.5 text-[13.5px] text-muted-foreground">
                {costPct === null ? (
                  PLATFORM_COST_FORMULA_AR
                ) : (
                  <>
                    تمثّل <span className="num font-semibold text-foreground">{percent(costPct)}</span> من المبيعات بدون الضريبة
                  </>
                )}
              </p>

              {costPctChange !== null && previousLabel ? (
                <span
                  className={cn(
                    "mt-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold",
                    isFlat ? "bg-muted text-muted-foreground" : isUp ? "bg-destructive-soft text-destructive" : "bg-success-soft text-success",
                  )}
                >
                  {isFlat ? <Minus className="size-3.5" /> : isUp ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                  {isFlat ? "دون تغيير" : <span className="num">{Math.abs(costPctChange).toFixed(1)}</span>}
                  <span>{isFlat ? ` عن ${previousLabel}` : ` نقطة عن ${previousLabel}`}</span>
                </span>
              ) : null}
            </div>

            {chartData.length > 0 && totalSlices > 0 ? (
              <div className="relative mx-auto size-[176px] shrink-0 sm:mx-0" dir="ltr">
                <div role="img" aria-label="توزيع تكلفة المنصة حسب الفئة" className="size-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius="64%"
                        outerRadius="94%"
                        paddingAngle={2}
                        stroke="var(--color-card)"
                        strokeWidth={2}
                        startAngle={90}
                        endAngle={-270}
                        isAnimationActive={false}
                        onMouseEnter={(_, index) => setActiveIndex(index)}
                        onMouseLeave={() => setActiveIndex(null)}
                      >
                        {chartData.map((entry, index) => (
                          <Cell
                            key={entry.name}
                            fill={entry.fill}
                            fillOpacity={activeIndex === null || activeIndex === index ? 1 : 0.38}
                            style={{ cursor: "pointer", transition: "fill-opacity 180ms ease" }}
                          />
                        ))}
                      </Pie>
                      <Tooltip content={<DonutTip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-5 text-center" dir="rtl">
                  <span className="max-w-full truncate text-[10.5px] text-muted-foreground">
                    {activeSlice ? activeSlice.name : "نسبة التكلفة"}
                  </span>
                  <span className="num mt-0.5 text-[18px] font-semibold tracking-[-0.02em] text-foreground">
                    {activeSlice ? percent(activeSlice.share, 1) : costPct === null ? "—" : percent(costPct, 1)}
                  </span>
                  {activeSlice ? (
                    <span className="num mt-0.5 text-[10px] text-muted-foreground">{money(activeSlice.value)} ر.س</span>
                  ) : null}
                </div>
                <table className="sr-only">
                  <caption>توزيع تكلفة المنصة</caption>
                  <thead>
                    <tr>
                      <th scope="col">الفئة</th>
                      <th scope="col">المبلغ</th>
                      <th scope="col">الحصة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {chartData.map((entry) => (
                      <tr key={entry.name}>
                        <th scope="row">{entry.name}</th>
                        <td>{sar(entry.value)}</td>
                        <td>{percent(entry.share, 1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>

          <CostDefinitionNote />
        </div>

        {/* End: Crisp tabular breakdown list + optional secondary split */}
        <div className="flex flex-col justify-between border-t border-border bg-muted/20 p-5 sm:p-6 xl:border-s xl:border-t-0">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12.5px] font-semibold text-foreground">تفصيل تكلفة المنصة</p>
              <span className="num text-[11.5px] text-muted-foreground">الإجمالي {sar(totalSlices || totalCost)}</span>
            </div>

            {chartData.length > 0 ? (
              <ul className="mt-3.5 space-y-1.5">
                {chartData.map((entry, index) => {
                  const highlighted = activeIndex === index;
                  const dimmed = activeIndex !== null && !highlighted;
                  return (
                    <li
                      key={entry.name}
                      onMouseEnter={() => setActiveIndex(index)}
                      onMouseLeave={() => setActiveIndex(null)}
                      className={cn(
                        "space-y-1.5 rounded-xl px-2.5 py-2 transition-all duration-150",
                        highlighted ? "bg-card shadow-xs ring-1 ring-border" : "hover:bg-card/60",
                        dimmed && "opacity-60",
                      )}
                    >
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="flex min-w-0 items-center gap-2 text-[12.5px] font-medium text-foreground">
                          <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: entry.fill }} />
                          <span className="truncate">{entry.name}</span>
                        </span>
                        <span className="flex shrink-0 items-baseline gap-2">
                          <span className="num rounded-md bg-card px-1.5 py-0.5 text-[11px] text-muted-foreground ring-1 ring-border">
                            {percent(entry.share, 1)}
                          </span>
                          <span className="num text-[13px] font-semibold text-foreground">{money(entry.value)}</span>
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-border/60">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${Math.max(entry.share * 100, entry.share > 0 ? 2 : 0)}%`, background: entry.fill }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="py-6 text-center text-xs text-muted-foreground">لا توجد بنود مصنّفة لهذه الفترة.</p>
            )}
          </div>

          {secondaryLine && secondaryLine.length > 0 ? (
            <dl className="mt-5 grid grid-cols-2 gap-2.5 border-t border-border pt-4">
              {secondaryLine.map((item) => (
                <div key={item.label} className="min-w-0 rounded-xl border border-border bg-card px-3 py-2.5">
                  <dt className="truncate text-[11px] text-muted-foreground">{item.label}</dt>
                  <dd className="num mt-0.5 truncate text-[14px] font-semibold text-foreground">{item.value}</dd>
                  {item.hint ? <dd className="mt-0.5 truncate text-[10.5px] text-muted-foreground">{item.hint}</dd> : null}
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function DonutTip({ active, payload }: { active?: boolean; payload?: { payload: { name: string; value: number; share: number; fill: string } }[] }) {
  const item = active ? payload?.[0]?.payload : undefined;
  if (!item) return null;
  return (
    <div dir="rtl" className="min-w-36 rounded-xl border border-border bg-popover px-3 py-2 text-[12px] shadow-sm">
      <p className="flex items-center gap-1.5 font-semibold text-foreground">
        <span className="size-2 rounded-[3px]" style={{ background: item.fill }} />
        {item.name}
      </p>
      <p className="mt-1 flex items-center justify-between gap-4">
        <span className="text-muted-foreground">المبلغ</span>
        <span className="num font-semibold">{sar(item.value)}</span>
      </p>
      <p className="flex items-center justify-between gap-4">
        <span className="text-muted-foreground">الحصة</span>
        <span className="num text-muted-foreground">{percent(item.share, 1)}</span>
      </p>
    </div>
  );
}