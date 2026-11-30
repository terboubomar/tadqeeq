import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, CheckCircle2, RefreshCw, Upload } from "lucide-react";
import { useState } from "react";

import { PlatformIcon, PlatformName } from "@/components/brand/PlatformLogo";
import { MonthPicker } from "@/components/operations/OperationsKit";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ProductName } from "@/components/ProductName";
import { PageHeader } from "@/components/workspace/PageKit";
import { count, money, percent, sar } from "@/lib/format";
import { currentOperationMonth, OPERATION_PLATFORMS, operationPlatformLabel } from "@/lib/operations/catalog";
import { operationCommissionRatio, operationCostRatio } from "@/lib/operations/details";
import { monthLabel } from "@/lib/operations/months";
import { getOperationMonth } from "@/lib/operations/operations.functions";
import {
  operationBranchWatchlist,
  operationCostPerOrder,
  operationDataHealth,
  operationOverviewTotals,
  operationSalesShares,
  WATCHLIST_MIN_ORDERS,
} from "@/lib/operations/overview";
import type { OperationPlatform, OperationPlatformMonth } from "@/lib/operations/types";
import { PRODUCTS, productPageTitle } from "@/lib/products";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/operations")({
  head: () => ({
    meta: [
      { title: productPageTitle("nabd") },
      { name: "description", content: "متابعة أداء منصات التوصيل وفتح ملفات الطلبات اليومية." },
    ],
  }),
  component: OperationsPage,
});

function OperationsPage() {
  const [month, setMonth] = useState(currentOperationMonth);
  const query = useQuery({
    queryKey: ["operation-month", month],
    queryFn: () => getOperationMonth({ data: { month } }),
  });
  const overview = query.data;
  const platforms = overview?.platforms ?? [];
  const totals = operationOverviewTotals(platforms);
  const hasData = totals.orderCount > 0 || totals.grossSales > 0;

  return (
    <div className="space-y-5">
      <PageHeader
        crumbs={[{ label: "الرئيسية", to: "/dashboard" }, { label: "العمليات" }, { label: PRODUCTS.nabd.name }]}
        title={<ProductName product="nabd" />}
        subtitle="نظرة سريعة على تكلفة كل منصة. افتح المنصة لمراجعة الملفات والطلبات بالتفصيل."
        aside={<MonthPicker month={month} onChange={setMonth} />}
      />

      {query.isError ? (
        <div className="flex items-start gap-3 rounded-xl border border-destructive/25 bg-destructive-soft p-4 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <div className="flex-1">
            {query.error instanceof Error ? query.error.message : "تعذّر تحميل العمليات."}
          </div>
          <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
            <RefreshCw className="size-3.5" /> إعادة المحاولة
          </Button>
        </div>
      ) : null}

      {overview && overview.imports.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-border bg-card px-5 py-6">
          <h2 className="font-display text-[15px] font-bold">لا توجد ملفات في {monthLabel(month)}</h2>
          <ol className="mt-3 list-inside list-decimal space-y-1.5 text-[12.5px] leading-6 text-muted-foreground">
            <li>صدّر ملف الطلبات اليومي من بوابة كل منصة (يوم لكل ملف).</li>
            <li>افتح المنصة أدناه واسحب ملفات الأيام دفعة واحدة؛ يُقرأ تاريخ كل ملف تلقائياً.</li>
            <li>تابع التغطية في التقويم، والمؤشرات والفروع والطلبات بعد الرفع.</li>
          </ol>
        </section>
      ) : null}

      <MonthAnswer platforms={platforms} totals={totals} hasData={hasData} month={month} />

      <section className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div>
            <h2 className="font-display text-[15px] font-bold">المنصات</h2>
            <p className="mt-0.5 text-[12px] text-muted-foreground">افتح المنصة للرفع والمراجعة.</p>
          </div>
          {query.isFetching ? (
            <Spinner className="size-4 text-muted-foreground" />
          ) : null}
        </div>

        <div className="divide-y divide-border">
          {OPERATION_PLATFORMS.map((platform) => {
            const row = overview?.platforms.find((item) => item.platform === platform.id);
            const costRatio = operationCostRatio(row?.chargesToDate ?? 0, row?.grossSales ?? 0);
            const commissionRatio = operationCommissionRatio(
              row?.commissionAmount ?? 0,
              row?.grossSales ?? 0,
            );
            return (
              <Link
                key={platform.id}
                to="/operations/$platform"
                params={{ platform: platform.id }}
                search={{ month }}
                className="group grid grid-cols-2 gap-x-4 gap-y-3.5 px-4 py-5 transition-colors hover:bg-muted/35 sm:grid-cols-[minmax(220px,1.25fr)_repeat(5,minmax(96px,0.6fr))_auto] sm:items-center sm:gap-4 sm:px-5"
              >
                <div className="col-span-2 flex min-w-0 items-center gap-3 sm:col-span-1">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-border bg-background">
                    <PlatformIcon platform={platform.id} className="size-7 rounded-lg" />
                  </span>
                  <span className="min-w-0">
                    <span className="font-display text-[15px] font-bold">
                      <PlatformName platform={platform.id} />
                    </span>
                    <span className="mt-0.5 block truncate text-[11.5px] text-muted-foreground">
                      {platform.description}
                    </span>
                  </span>
                </div>
                {row?.coveredDays ? (
                  <>
                    <Metric label="المبيعات" value={sar(row.grossSales)} />
                    <Metric label="تكلفة المنصة" value={percent(costRatio)} />
                    <Metric
                      label="التكلفة لكل طلب"
                      value={row.orderCount ? sar(operationCostPerOrder(row.chargesToDate, row.orderCount)) : "—"}
                    />
                    <Metric label="نسبة العمولة" value={percent(commissionRatio)} />
                    <Coverage row={row} daysInMonth={overview?.daysInMonth ?? 30} />
                  </>
                ) : (
                  <p className="col-span-2 flex flex-wrap items-center gap-2.5 text-[12.5px] text-muted-foreground sm:col-span-5">
                    <span className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 font-semibold text-foreground transition-colors group-hover:border-primary">
                      <Upload className="size-4 shrink-0 text-primary-text" />
                      ارفع ملفات الأيام
                    </span>
                    لا توجد ملفات في {monthLabel(month)}.
                  </p>
                )}
                <ArrowLeft className="hidden size-4 text-muted-foreground transition-transform group-hover:-translate-x-1 sm:block" />
              </Link>
            );
          })}
        </div>
      </section>

      {hasData ? <BranchWatchlist platforms={platforms} month={month} /> : null}

      <p className="text-[11px] text-muted-foreground">
        مؤشرات تشغيلية مبنية على الملفات المرفوعة وليست بديلاً عن الفاتورة الرسمية.
      </p>
    </div>
  );
}

const PLATFORM_COLORS: Record<OperationPlatform, string> = {
  hungerstation: "var(--color-chart-1)",
  keeta: "var(--color-chart-2)",
  jahez: "var(--color-chart-3)",
};

const shortDate = (date: string) => date.slice(8, 10) + "/" + date.slice(5, 7);

/**
 * The month in one card: platform cost (amount, share of sales, per order) with each platform's share of sales beside
 * it, the three other month figures under it, and a line on missing or incomplete files that make the numbers low.
 */
function MonthAnswer({
  platforms,
  totals,
  hasData,
  month,
}: {
  platforms: OperationPlatformMonth[];
  totals: ReturnType<typeof operationOverviewTotals>;
  hasData: boolean;
  month: string;
}) {
  const shares = operationSalesShares(platforms);
  const health = operationDataHealth(platforms);
  const perOrder = operationCostPerOrder(totals.charges, totals.orderCount);
  return (
    <section aria-labelledby="nabd-answer" className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-center lg:gap-8">
        <div className="min-w-0">
          <h2 id="nabd-answer" className="text-[13px] text-muted-foreground">
            تكلفة المنصات حتى الآن
          </h2>
          <p className="mt-1 flex flex-wrap items-baseline gap-1.5 text-primary-text">
            <span className="num text-[28px] font-bold leading-tight tracking-[-0.02em] sm:text-[32px]">{money(totals.charges)}</span>
            <span className="text-[15px] font-semibold">ر.س</span>
          </p>
          <p className="mt-1 text-[13px]">
            <span className="num font-semibold">{percent(operationCostRatio(totals.charges, totals.grossSales))}</span> من المبيعات
            {hasData && perOrder != null ? (
              <>
                {" · "}
                <span className="num">{sar(perOrder)}</span> لكل طلب
              </>
            ) : null}
          </p>
        </div>
        {shares.length ? (
          <div className="min-w-0">
            <p className="text-[12.5px] font-semibold">حصة كل منصة من المبيعات</p>
            <div className="mt-2.5 flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-muted" role="img" aria-label="حصة كل منصة من المبيعات">
              {shares.map((row) => (
                <span
                  key={row.platform}
                  title={`${operationPlatformLabel(row.platform)} · ${percent(row.share, 1)} · ${sar(row.grossSales)}`}
                  style={{ width: `${row.share * 100}%`, background: PLATFORM_COLORS[row.platform] }}
                  className="h-full"
                />
              ))}
            </div>
            <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5">
              {shares.map((row) => (
                <li key={row.platform} className="flex items-center gap-1.5 text-[12px]">
                  <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: PLATFORM_COLORS[row.platform] }} />
                  <span className="text-muted-foreground">{operationPlatformLabel(row.platform)}</span>
                  <span className="num font-semibold">{percent(row.share, 1)}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
      <dl className="grid grid-cols-1 gap-px border-t border-border bg-border sm:grid-cols-3">
        <AnswerFigure label="إجمالي المبيعات" value={money(totals.grossSales)} />
        <AnswerFigure
          label="صافي التحويل حتى الآن"
          value={money(totals.settlement)}
          hint={
            !hasData
              ? undefined
              : totals.forecastSettlement != null
                ? `المتوقع لنهاية الشهر ${sar(totals.forecastSettlement)}`
                : "التوقع لنهاية الشهر يظهر بعد رفع الأيام الناقصة"
          }
        />
        <AnswerFigure label="الطلبات المسجلة" value={count(totals.orderCount)} />
      </dl>
      {hasData ? (
        health.length ? (
          <div className="flex items-start gap-2.5 border-t border-border bg-warning/10 px-5 py-3 text-[12px] leading-6 sm:px-6">
            <AlertTriangle className="mt-1 size-4 shrink-0 text-warning" aria-hidden />
            <div className="min-w-0">
              <p>
                <span className="font-semibold">بيانات ناقصة: </span>
                {health.map((row, index) => (
                  <span key={row.platform}>
                    {index ? " · " : ""}
                    <Link to="/operations/$platform" params={{ platform: row.platform }} search={{ month }} className="font-semibold underline-offset-4 hover:underline">
                      {operationPlatformLabel(row.platform)}
                    </Link>
                    {row.missingDays.length ? (
                      <>
                        {" "}
                        {row.missingDays.length === 1 ? "يوم ناقص" : `${count(row.missingDays.length)} أيام ناقصة`} (<span dir="ltr">{row.missingDays.join("، ")}</span>)
                      </>
                    ) : null}
                    {row.incompleteDays.length ? (
                      <>
                        {row.missingDays.length ? "، " : " "}
                        {row.incompleteDays.length === 1 ? "ملف غير مكتمل" : `${count(row.incompleteDays.length)} ملفات غير مكتملة`} (
                        <span dir="ltr">{row.incompleteDays.map(shortDate).join("، ")}</span>)
                      </>
                    ) : null}
                  </span>
                ))}
              </p>
              <p className="text-[11px] text-muted-foreground">
                الأيام الناقصة توقف التوقع لنهاية الشهر، والملفات غير المكتملة تُظهر التكلفة أقل من الحقيقة. أعد تصديرها وارفعها من صفحة المنصة.
              </p>
            </div>
          </div>
        ) : (
          <p className="flex items-center gap-2 border-t border-border px-5 py-2.5 text-[12px] text-success sm:px-6">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden />
            ملفات الشهر مكتملة: لا أيام ناقصة ولا ملفات صُدّرت قبل التسوية.
          </p>
        )
      ) : null}
    </section>
  );
}

function AnswerFigure({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="min-w-0 bg-card px-5 py-3 sm:px-6">
      <dt className="text-[11.5px] text-muted-foreground">{label}</dt>
      <dd className="num mt-0.5 text-[16px] font-semibold">{value}</dd>
      {hint ? <dd className="text-[11px] text-muted-foreground">{hint}</dd> : null}
    </div>
  );
}

/** How much of the month a platform's files cover: uploaded, incomplete, and what to look at. */
function Coverage({ row, daysInMonth }: { row: OperationPlatformMonth; daysInMonth: number }) {
  const incomplete = row.days.filter((day) => day.incomplete).length;
  const missing = row.forecastMissingDays.length;
  const last = row.days.reduce((latest, day) => (day.date > latest ? day.date : latest), "");
  const share = (value: number) => `${Math.min(100, (value / Math.max(daysInMonth, 1)) * 100)}%`;
  return (
    <div className="col-span-2 min-w-0 sm:col-span-1">
      <p className="text-[10.5px] text-muted-foreground">
        التغطية · <span className="num">{count(row.coveredDays)}</span> / <span className="num">{count(daysInMonth)}</span>
      </p>
      <div aria-hidden className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-muted">
        <span className="h-full bg-success" style={{ width: share(row.coveredDays - incomplete) }} />
        <span className="h-full bg-warning" style={{ width: share(incomplete) }} />
      </div>
      <p className={cn("mt-1 text-[10.5px]", missing ? "text-destructive" : "text-muted-foreground")}>
        {missing
          ? missing === 1
            ? "يوم ناقص"
            : missing === 2
              ? "يومان ناقصان"
              : `${count(missing)} أيام ناقصة`
          : incomplete
            ? incomplete === 1
              ? "ملف غير مكتمل"
              : `${count(incomplete)} ملفات غير مكتملة`
            : last
              ? `مكتملة حتى ${shortDate(last)}`
              : `${count(row.orderCount)} طلب`}
      </p>
    </div>
  );
}

/** The branches where platforms take the largest share of sales this month. */
function BranchWatchlist({ platforms, month }: { platforms: OperationPlatformMonth[]; month: string }) {
  const rows = operationBranchWatchlist(platforms);
  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <h2 className="font-display text-[15px] font-bold">فروع تحت المراقبة</h2>
      <p className="mt-0.5 text-[11.5px] text-muted-foreground">
        أعلى نسبة تكلفة منصة من مبيعات الفرع، للفروع التي لديها {count(WATCHLIST_MIN_ORDERS)} طلب أو أكثر.
      </p>
      {rows.length ? (
        <ol className="mt-3 grid gap-x-8 sm:grid-cols-2 [&>li]:border-b [&>li]:border-border">
          {rows.map((row, index) => (
            <li key={row.platform + row.key}>
              <Link
                to="/operations/$platform"
                params={{ platform: row.platform }}
                search={{ month }}
                className="flex items-center gap-3 py-2.5 hover:bg-muted/35"
              >
                <span className="num grid size-6 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-semibold">{index + 1}</span>
                <PlatformIcon platform={row.platform} className="size-6 shrink-0 rounded-md" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-semibold">{row.name}</span>
                  <span className="block text-[11px] text-muted-foreground">
                    {operationPlatformLabel(row.platform)} · {count(row.orderCount)} طلب · {sar(row.grossSales)}
                  </span>
                </span>
                <span className="num text-[14px] font-semibold text-destructive">{percent(row.costRatio, 1)}</span>
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-3 text-[12px] text-muted-foreground">
          لا توجد فروع كافية للمقارنة بعد. تفصيل الفروع يظهر للملفات المرفوعة بعد إضافته؛ أعد رفع ملفات الشهر لعرضه.
        </p>
      )}
    </section>
  );
}

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[10.5px] text-muted-foreground">{label}</p>
      <p className="num mt-1 text-[14px] font-semibold">{value}</p>
      {hint ? <p className="mt-0.5 text-[10.5px] text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
