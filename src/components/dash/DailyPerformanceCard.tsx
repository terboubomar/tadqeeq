import { useId, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { Segmented } from "@/components/dash/DashKit";
import { count, money, percent, sar, short } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface DailyPoint {
  date: string;
  sales: number;
  cost: number;
  rest: number;
}

const DAILY_COST_FILL = "var(--color-chart-1)";
const DAILY_REST_FILL = "oklch(0.66 0.02 230)";

/**
 * Switchable daily sales & cost chart inspired by 21st.dev Progress Metric Card & Layro Charts.
 * Supports Stacked Bars and Smooth Area progression, plus a peak-day executive footer strip.
 */
export function DailyPerformanceCard({
  title,
  salesLabel,
  costLabel,
  data,
  salesTotal,
  costTotal,
  dayCount,
  busiestDay,
  className,
}: {
  title: string;
  salesLabel: string;
  costLabel: string;
  data: DailyPoint[];
  salesTotal: number;
  costTotal: number;
  dayCount: number;
  busiestDay?: { label: string; orders: number } | null;
  className?: string;
}) {
  const [mode, setMode] = useState<"bars" | "area">("bars");
  const uid = useId().replace(/:/g, "");
  const dailyAvg = dayCount > 0 ? salesTotal / dayCount : 0;

  return (
    <section className={cn("panel flex flex-col overflow-hidden", className)}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
        <div className="min-w-0">
          <h2 className="text-[14px] font-bold text-foreground">{title}</h2>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">
            <span className="num">{count(dayCount)}</span> يوم مسجّل في الفترة
          </p>
        </div>
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: "bars", label: "أعمدة" },
            { value: "area", label: "منحنى" },
          ]}
        />
      </header>

      <div className="flex-1 p-5">
        <div role="img" aria-label={title} className="h-64 xl:h-72" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            {mode === "bars" ? (
              <BarChart data={data} margin={{ top: 6, right: 4, left: 0, bottom: 0 }} barCategoryGap="20%">
                <CartesianGrid stroke="var(--color-border)" strokeOpacity={0.65} vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                  tickLine={false}
                  axisLine={{ stroke: "var(--color-border)" }}
                  minTickGap={14}
                />
                <YAxis
                  tickFormatter={(value: number) => short(value)}
                  tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                  width={44}
                />
                <Tooltip content={<DailyTip salesLabel={salesLabel} costLabel={costLabel} />} cursor={{ fill: "var(--color-muted)", fillOpacity: 0.55 }} />
                {dailyAvg > 0 ? (
                  <ReferenceLine
                    y={dailyAvg}
                    stroke="var(--color-muted-foreground)"
                    strokeDasharray="4 4"
                    strokeOpacity={0.65}
                    strokeWidth={1}
                  />
                ) : null}
                <Bar dataKey="cost" stackId="day" fill={DAILY_COST_FILL} stroke="var(--color-card)" strokeWidth={1} maxBarSize={22} isAnimationActive={false} />
                <Bar
                  dataKey="rest"
                  stackId="day"
                  fill={DAILY_REST_FILL}
                  stroke="var(--color-card)"
                  strokeWidth={1}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={22}
                  isAnimationActive={false}
                />
              </BarChart>
            ) : (
              <AreaChart data={data} margin={{ top: 6, right: 4, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id={`sales-${uid}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-chart-2)" stopOpacity={0.18} />
                    <stop offset="100%" stopColor="var(--color-chart-2)" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id={`cost-${uid}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={DAILY_COST_FILL} stopOpacity={0.28} />
                    <stop offset="100%" stopColor={DAILY_COST_FILL} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--color-border)" strokeOpacity={0.65} vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                  tickLine={false}
                  axisLine={{ stroke: "var(--color-border)" }}
                  minTickGap={14}
                />
                <YAxis
                  tickFormatter={(value: number) => short(value)}
                  tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                  width={44}
                />
                <Tooltip content={<DailyTip salesLabel={salesLabel} costLabel={costLabel} />} cursor={{ stroke: "var(--color-border)" }} />
                {dailyAvg > 0 ? (
                  <ReferenceLine
                    y={dailyAvg}
                    stroke="var(--color-muted-foreground)"
                    strokeDasharray="4 4"
                    strokeOpacity={0.65}
                    strokeWidth={1}
                  />
                ) : null}
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="var(--color-chart-2)"
                  strokeWidth={2}
                  fill={`url(#sales-${uid})`}
                  dot={false}
                  activeDot={{ r: 4, stroke: "var(--color-card)", strokeWidth: 2 }}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="cost"
                  stroke={DAILY_COST_FILL}
                  strokeWidth={2}
                  fill={`url(#cost-${uid})`}
                  dot={false}
                  activeDot={{ r: 4, stroke: "var(--color-card)", strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[11.5px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-[3px]" style={{ background: DAILY_COST_FILL }} />
            {costLabel}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-[3px]" style={{ background: mode === "bars" ? DAILY_REST_FILL : "var(--color-chart-2)" }} />
            {mode === "bars" ? `باقي ${salesLabel}` : salesLabel}
          </span>
          {dailyAvg > 0 ? (
            <span className="flex items-center gap-1.5">
              <span className="w-3.5 border-t border-dashed border-muted-foreground/80" />
              المتوسط اليومي
            </span>
          ) : null}
        </div>

        <table className="sr-only">
          <caption>{title}</caption>
          <thead>
            <tr>
              <th scope="col">اليوم</th>
              <th scope="col">{salesLabel}</th>
              <th scope="col">{costLabel}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((point) => (
              <tr key={point.date}>
                <th scope="row">{point.date}</th>
                <td>{sar(point.sales)}</td>
                <td>{sar(point.cost)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <footer className="grid grid-cols-2 gap-px border-t border-border bg-border sm:grid-cols-4">
        <FooterStat label={salesLabel} value={sar(salesTotal)} />
        <FooterStat label="متوسط يومي" value={sar(dayCount ? salesTotal / dayCount : 0)} />
        <FooterStat label={costLabel} value={sar(costTotal)} tone="negative" />
        <FooterStat
          label="ذروة الطلبات"
          value={busiestDay ? `${count(busiestDay.orders)} طلب` : "—"}
          hint={busiestDay ? busiestDay.label : undefined}
        />
      </footer>
    </section>
  );
}

function FooterStat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "negative" }) {
  return (
    <div className="min-w-0 bg-muted/25 px-3.5 py-2.5">
      <p className="truncate text-[11px] text-muted-foreground">{label}</p>
      <p className={cn("num mt-0.5 truncate text-[13px] font-semibold", tone === "negative" ? "text-destructive" : "text-foreground")}>
        {value}
        {hint ? <span className="ms-1.5 font-normal text-muted-foreground">({hint})</span> : null}
      </p>
    </div>
  );
}

function DailyTip({
  active,
  payload,
  salesLabel,
  costLabel,
}: {
  active?: boolean;
  payload?: { payload: DailyPoint }[];
  salesLabel: string;
  costLabel: string;
}) {
  const point = active ? payload?.[0]?.payload : undefined;
  if (!point) return null;
  return (
    <div dir="rtl" className="min-w-44 rounded-xl border border-border bg-popover px-3 py-2 text-[12px] shadow-sm">
      <p className="num font-medium text-muted-foreground">{point.date}</p>
      <p className="mt-1.5 flex justify-between gap-4">
        <span className="text-muted-foreground">{salesLabel}</span>
        <span className="num font-semibold">{money(point.sales)}</span>
      </p>
      <p className="mt-0.5 flex justify-between gap-4">
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <span className="size-2 rounded-[3px]" style={{ background: DAILY_COST_FILL }} />
          {costLabel}
        </span>
        <span className="num font-semibold">{money(point.cost)}</span>
      </p>
      <p className="mt-1 flex justify-between gap-4 border-t border-border/70 pt-1 text-muted-foreground">
        <span>النسبة من المبيعات</span>
        <span className="num font-medium text-foreground">{percent(point.sales ? point.cost / point.sales : 0, 1)}</span>
      </p>
    </div>
  );
}