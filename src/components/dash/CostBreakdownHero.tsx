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
  "var(--color-chart-5)",
];

export interface CostBreakdownSlice {
  label: string;
  amount: number;
}

/** Answer-first platform cost with a restrained donut and a readable tabular breakdown. */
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
    <section aria-labelledby="period-headline" className="panel overflow-hidden">
      <div className="grid xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="flex flex-col justify-between gap-5 p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted-foreground">
                <span>{periodLabel}</span>
                <PlatformName platform={platform} iconClassName="size-4 rounded" />
                <span>
                  <span className="num">{count(branchCount)}</span> فرع
                </span>
              </p>

              <h2 id="period-headline" className="mt-3 font-display text-[16px] font-bold leading-snug text-foreground">
                إجمالي تكلفة المنصة
                <span className="mt-1 flex flex-wrap items-baseline gap-1.5">
                  <span className="num text-[30px] font-semibold tracking-[-0.025em] text-foreground sm:text-[36px]">{money(totalCost)}</span>
                  <span className="text-[14px] font-normal text-muted-foreground">ر.س</span>
                </span>
              </h2>

              <p className="mt-1.5 text-[13px] text-muted-foreground">
                {costPct === null ? (
                  PLATFORM_COST_FORMULA_AR
                ) : (
                  <>
                    تمثّل <span className="num font-semibold text-foreground">{percent(costPct)}</span> من المبيعات بدون الضريبة
                  </>
                )}
              </p>

              {costPctChange !== null && previousLabel ? (
                <p
                  className={cn(
                    "mt-2 flex items-center gap-1 text-[12px] font-medium",
                    isFlat ? "text-muted-foreground" : isUp ? "text-destructive" : "text-success",
                  )}
                >
                  {isFlat ? <Minus className="size-3.5" /> : isUp ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                  {isFlat ? "دون تغيير" : <span className="num">{Math.abs(costPctChange).toFixed(1)}</span>}
                  <span>{isFlat ? ` عن ${previousLabel}` : ` نقطة عن ${previousLabel}`}</span>
                </p>
              ) : null}
            </div>

            {chartData.length > 0 && totalSlices > 0 ? (
              <div className="relative mx-auto size-[148px] shrink-0 sm:mx-0" dir="ltr">
                <div role="img" aria-label="توزيع تكلفة المنصة حسب الفئة" className="size-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius="66%"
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
                            fillOpacity={activeIndex === null || activeIndex === index ? 1 : 0.35}
                            style={{ cursor: "pointer", transition: "fill-opacity 160ms ease-out" }}
                          />
                        ))}
                      </Pie>
                      <Tooltip content={<DonutTip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center" dir="rtl">
                  <span className="max-w-full truncate text-[10px] text-muted-foreground">
                    {activeSlice ? activeSlice.name : "نسبة التكلفة"}
                  </span>
                  <span className="num mt-0.5 text-[17px] font-semibold tracking-[-0.02em] text-foreground">
                    {activeSlice ? percent(activeSlice.share, 1) : costPct === null ? "—" : percent(costPct, 1)}
                  </span>
                  {activeSlice ? <span className="num mt-0.5 text-[10px] text-muted-foreground">{money(activeSlice.value)} ر.س</span> : null}
                </div>
                <table className="sr-only">
                  <caption>توزيع تكلفة المنصة</caption>
                  <thead>
                    <tr><th scope="col">الفئة</th><th scope="col">المبلغ</th><th scope="col">الحصة</th></tr>
                  </thead>
                  <tbody>
                    {chartData.map((entry) => (
                      <tr key={entry.name}><th scope="row">{entry.name}</th><td>{sar(entry.value)}</td><td>{percent(entry.share, 1)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>

          <CostDefinitionNote />
        </div>

        <div className="flex flex-col justify-center border-t border-border p-5 sm:p-6 xl:border-s xl:border-t-0">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[13px] font-semibold text-foreground">تفصيل التكلفة</h3>
            <span className="num text-[11px] text-muted-foreground">{sar(totalSlices || totalCost)}</span>
          </div>

          {chartData.length > 0 ? (
            <ul className="mt-3 divide-y divide-border/70">
              {chartData.map((entry, index) => (
                <li
                  key={entry.name}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseLeave={() => setActiveIndex(null)}
                  className={cn(
                    "flex items-center justify-between gap-3 px-1 py-2.5 transition-colors duration-150",
                    activeIndex === index ? "text-foreground" : "hover:bg-muted/30",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2 text-[12.5px] font-medium">
                    <span className="size-2 shrink-0 rounded-[2px]" style={{ background: entry.fill }} />
                    <span className="truncate">{entry.name}</span>
                  </span>
                  <span className="flex shrink-0 items-baseline gap-3">
                    <span className="num text-[11px] text-muted-foreground">{percent(entry.share, 1)}</span>
                    <span className="num min-w-20 text-end text-[13px] font-semibold">{money(entry.value)}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-xs text-muted-foreground">لا توجد بنود مصنّفة لهذه الفترة.</p>
          )}

          {secondaryLine && secondaryLine.length > 0 ? (
            <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-border pt-4">
              {secondaryLine.map((item) => (
                <div key={item.label} className="min-w-0">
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
    <div dir="rtl" className="min-w-36 rounded-lg border border-border bg-popover px-3 py-2 text-[12px] shadow-sm">
      <p className="flex items-center gap-1.5 font-semibold text-foreground">
        <span className="size-2 rounded-[2px]" style={{ background: item.fill }} />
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
