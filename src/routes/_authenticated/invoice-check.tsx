import { createFileRoute, Link } from "@tanstack/react-router";
import { PRODUCTS, productPageTitle } from "@/lib/products";
import { ProductName } from "@/components/ProductName";
import { AlertTriangle, CheckCircle2, History, MinusCircle, ShieldAlert, Upload } from "lucide-react";
import { useState, type ReactNode } from "react";

import { EmptyState } from "@/components/AppShell";
import { Callout, Segmented, SegmentBar } from "@/components/dash/DashKit";
import { PlatformName } from "@/components/brand/PlatformLogo";
import { PageHeader } from "@/components/workspace/PageKit";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { arabicDate, money, percent, sar } from "@/lib/format";
import { BALANCE_DIRECTION_AR, balanceDirection, statementFormula } from "@/lib/statement-of-account";
import { costReconciliation } from "@/lib/cost-reconciliation";
import type { StoredPeriod } from "@/lib/periods";
import { useSelectedPeriod } from "@/lib/use-period";
import { cn } from "@/lib/utils";
import { ALLOCATION_RULE_AR, invoiceOnlyAllocation } from "@/lib/invoice-only-allocation";
import {
  DEFAULT_TOLERANCE,
  EVIDENCE_CHIP,
  invoiceLedgerSummary,
  LEDGER_DIFFERENCE_THRESHOLD,
  ledgerNeedsReview,
  ledgerVerdict,
  type LedgerCheck,
} from "@/lib/invoice-ledger";
import { PLATFORM_COST_DEFINITION_AR, displayBranchName, vatBreakdown } from "@/lib/reporting-metrics";

export const Route = createFileRoute("/_authenticated/invoice-check")({
  head: () => ({
    meta: [
      { title: productPageTitle("mutabiq") },
      {
        name: "description",
        content: "قارن كل بند محتسب من بيانات الطلبات بالمبلغ الذي طالبت به المنصة.",
      },
      { property: "og:title", content: productPageTitle("mutabiq") },
      {
        property: "og:description",
        content: "قارن كل بند محتسب من بيانات الطلبات بالمبلغ الذي طالبت به المنصة.",
      },
    ],
  }),
  component: InvoiceCheck,
});

const RESULT_TONE = {
  good: "text-success",
  bad: "text-destructive",
  warn: "text-warning",
  muted: "text-muted-foreground",
} as const;

const RESULT_ICON = { good: CheckCircle2, bad: AlertTriangle, warn: AlertTriangle, muted: MinusCircle } as const;

/** One ledger line's verdict (src/lib/invoice-ledger.ts) with its icon. */
function ledgerResult(check: LedgerCheck): { label: string; tone: keyof typeof RESULT_TONE; icon: typeof CheckCircle2; amount?: number } {
  const verdict = ledgerVerdict(check);
  return { ...verdict, icon: RESULT_ICON[verdict.tone] };
}

function InvoiceCheck() {
  const { selected, isLoading } = useSelectedPeriod();

  if (isLoading) {
    return <p className="py-20 text-center text-sm text-muted-foreground">جارٍ التحميل…</p>;
  }
  if (!selected) {
    return <EmptyState title="لا توجد فترات محفوظة" body="ارفع ملفات الفترة لبدء المطابقة." />;
  }
  return <InvoiceCheckBody selected={selected} />;
}

const PILL_TONE = {
  good: "bg-success-soft text-success",
  bad: "bg-destructive-soft text-destructive",
  warn: "bg-warning/10 text-warning",
  muted: "bg-muted text-muted-foreground",
} as const;

const HEADER_LINK =
  "inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[13px] transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** A signed amount: "+982.22" or "−224.28", always left-to-right. */
function signed(amount: number): string {
  return (amount > 0 ? "+" : amount < 0 ? "−" : "") + money(Math.abs(amount));
}

function InvoiceCheckBody({ selected }: { selected: StoredPeriod }) {
  const [view, setView] = useState<"all" | "flagged">("all");
  const flaggedOnly = view === "flagged";

  const ledger = invoiceLedgerSummary(selected);
  const { checks, hasOfficialControl, keetaExcelOnly, totalDiff, flaggedCount, flaggedPresent, missingCount, invoiceOnlyCount, matchedCount } = ledger;
  const needsReview = ledgerNeedsReview;
  const visibleChecks = flaggedOnly ? checks.filter(needsReview) : checks;
  const overClaimed = totalDiff > DEFAULT_TOLERANCE;
  const vat = vatBreakdown(selected);
  const underClaimed = totalDiff < -DEFAULT_TOLERANCE;

  const lineSummary =
    flaggedCount > 0 ? flaggedCount + " بند يحتاج مراجعة من " + checks.length : checks.length + " بند · كلها مطابقة";

  const statusBar = (
    <SegmentBar
      segments={[
        { key: "ok", label: "مطابق", value: matchedCount, display: String(matchedCount), color: "var(--color-success)" },
        { key: "flag", label: "يحتاج مراجعة", value: flaggedPresent, display: String(flaggedPresent), color: "var(--color-destructive)" },
        { key: "missing", label: "لم يُقرأ", value: missingCount, display: String(missingCount), color: "var(--color-ink-muted)" },
        { key: "inv", label: "من الفاتورة فقط", value: invoiceOnlyCount, display: String(invoiceOnlyCount), color: "var(--color-primary)" },
      ]}
    />
  );

  const figures = [
    {
      label: keetaExcelOnly ? "Invoice amount حسب Invoice Details" : "إجمالي الفاتورة شامل الضريبة",
      value: keetaExcelOnly ? sar(selected.invoice?.keetaExcelInvoiceAmount ?? 0) : sar(selected.invoice?.totalIncVat ?? 0),
      hint: keetaExcelOnly ? "من ورقة Invoice Details" : selected.invoice?.invoiceNo ? "فاتورة رقم " + selected.invoice.invoiceNo : "حسب ملف PDF",
    },
    ...(vat
      ? [
          {
            label: "رسوم المنصة (بدون الضريبة)",
            value: sar(vat.totalChargesExVat),
            hint: vat.source === "invoice" ? "حسب الفاتورة" : "محتسبة من بيانات الطلبات",
          },
          {
            label: "ضريبة القيمة المضافة 15%",
            value: sar(vat.vat15Pct),
            hint: vat.source === "invoice" ? "حسب الفاتورة" : "محتسبة: 15% من الرسوم",
          },
          { label: "رسوم المنصة (شامل الضريبة)", value: sar(vat.totalChargesIncVat), hint: "لا تقارنها بأرقام «بدون الضريبة»" },
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        crumbs={[{ label: "الرئيسية", to: "/dashboard" }, { label: "التدقيق" }, { label: PRODUCTS.mutabiq.name }]}
        title={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              <ProductName product="mutabiq" />
            </span>
            {hasOfficialControl ? (
              <span
                className={cn(
                  "rounded-full px-3 py-0.5 font-sans text-[12px] font-semibold",
                  flaggedCount ? "bg-destructive-soft text-destructive" : "bg-success-soft text-success",
                )}
              >
                {flaggedCount ? "بفروقات" : "مطابقة"}
              </span>
            ) : null}
          </span>
        }
        subtitle={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {selected.label} · {arabicDate(selected.period_start)} — {arabicDate(selected.period_end)} ·
            <PlatformName platform={selected.platform} iconClassName="size-4 rounded" />
          </span>
        }
        aside={
          <nav aria-label="روابط مُطابِق" data-noprint className="flex flex-wrap items-center gap-1.5">
            <Link to="/exceptions" className={HEADER_LINK}>
              <ShieldAlert className="size-4 text-primary-text" />
              <span>{"الاستثناءات في «" + PRODUCTS.radar.name + "»"}</span>
            </Link>
            <Link to="/history" className={HEADER_LINK}>
              <History className="size-4 text-primary-text" />
              الفترات السابقة
            </Link>
            <Link
              to="/import"
              className={cn(HEADER_LINK, "border-transparent bg-primary font-semibold text-primary-foreground hover:bg-primary/90")}
            >
              <Upload className="size-4" />
              رفع فترة
            </Link>
          </nav>
        }
      />

      {!hasOfficialControl ? (
        <>
          <Callout tone="warning" icon={AlertTriangle} title="لم تُرفق فاتورة لهذه الفترة">
            {selected.platform === "keeta"
              ? "تمت مطابقة التسوية داخلياً مع Order Summary فقط. هذا الملف لا يحتوي Invoice Details ولم تُرفق فاتورة PDF."
              : selected.platform === "jahez"
                ? "تمت إعادة بناء صافي المطعم والفاتورة من CSV. أرفق فاتورة جاهز PDF لإضافة المطابقة الضريبية الرسمية."
                : "الأرقام أدناه محتسبة من بيانات الطلبات فقط. أعد رفع الفترة مع ملف الفاتورة (PDF) لإظهار الفروقات."}
          </Callout>
          {checks.length ? (
            <section aria-label="حالة البنود" className="rounded-xl border border-border bg-card p-5">
              <h2 className="mb-3 text-[13px] font-semibold">
                حالة البنود <span className="ms-2 font-normal text-muted-foreground">{lineSummary}</span>
              </h2>
              {statusBar}
            </section>
          ) : null}
        </>
      ) : (
        <section aria-labelledby="mutabiq-verdict" className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:gap-8">
            <div className="min-w-0">
              <h2 id="mutabiq-verdict" className="text-[13px] text-muted-foreground">
                {overClaimed ? "المنصة طالبت بأكثر من المحتسب" : underClaimed ? "المطالبة أقل من المحتسب" : "فرق المطالبة ضمن هامش التسامح"}
              </h2>
              <p className={cn("mt-1 flex flex-wrap items-baseline gap-1.5", overClaimed ? "text-destructive" : "text-success")}>
                <span className="num text-[30px] font-bold leading-tight tracking-[-0.02em] sm:text-[34px]" dir="ltr">
                  {signed(totalDiff)}
                </span>
                <span className="text-[16px] font-semibold">ر.س</span>
              </p>
              <p className="mt-1.5 text-[13px] leading-6">
                {lineSummary}
                {overClaimed ? <span className="text-muted-foreground"> · راجع البنود المعلَّمة وافتح استثناءً لكل فرق.</span> : null}
              </p>
            </div>
            {checks.length ? (
              <div className="min-w-0">
                <p className="mb-2.5 text-[12.5px] font-semibold">حالة البنود</p>
                {statusBar}
              </div>
            ) : null}
          </div>
          <dl className="grid grid-cols-2 gap-px border-t border-border bg-border lg:grid-cols-4">
            {figures.map((figure) => (
              <div key={figure.label} className="min-w-0 bg-card px-4 py-3 sm:px-6">
                <dt className="text-[11.5px] leading-5 text-muted-foreground">{figure.label}</dt>
                <dd className="num mt-0.5 break-words text-[15px] font-semibold sm:text-[16px]">{figure.value}</dd>
                <dd className="text-[11px] leading-5 text-muted-foreground">{figure.hint}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section aria-labelledby="mutabiq-ledger" className="overflow-hidden rounded-xl border border-border bg-card">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <h2 id="mutabiq-ledger" className="font-display text-[15px] font-bold">
            دفتر المطابقة
          </h2>
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: "all", label: `كل البنود (${checks.length})` },
              { value: "flagged", label: `غير المطابقة (${flaggedCount})` },
            ]}
          />
        </header>
        {/* Phones: one block per line instead of a table that would need sideways scrolling. */}
        <ul className="divide-y divide-border/60 sm:hidden">
          {visibleChecks.map((check) => {
            const result = ledgerResult(check);
            return (
              <li key={check.code ?? check.label} className={cn("px-4 py-3", result.tone === "bad" && "bg-destructive/[0.03]")}>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[13.5px] font-semibold leading-6">{check.label}</p>
                  <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold", PILL_TONE[result.tone])}>{result.label}</span>
                </div>
                <dl className="mt-1.5 grid grid-cols-3 gap-2 text-[12.5px]">
                  <div>
                    <dt className="text-[11px] text-muted-foreground">المحتسب</dt>
                    <dd className="num">{check.evidence === "invoice_only" ? "—" : money(check.computed)}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-muted-foreground">الفاتورة</dt>
                    <dd className={check.invoiced === undefined ? "text-muted-foreground" : "num"}>
                      {check.invoiced === undefined ? "لم يُقرأ" : money(check.invoiced)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-muted-foreground">الفرق</dt>
                    <dd className={cn("font-bold", result.amount !== undefined ? RESULT_TONE[result.tone] : "text-muted-foreground")}>
                      {result.amount !== undefined ? (
                        <span className="num" dir="ltr">
                          {signed(result.amount)}
                        </span>
                      ) : (
                        "—"
                      )}
                    </dd>
                  </div>
                </dl>
              </li>
            );
          })}
          {hasOfficialControl && !flaggedOnly && checks.length ? (
            <li className="flex items-center justify-between bg-surface-raised/40 px-4 py-3 text-[13.5px] font-bold">
              <span>صافي فرق المطالبة</span>
              <span className={cn("num", overClaimed ? "text-destructive" : "text-success")} dir="ltr">
                {signed(totalDiff)}
              </span>
            </li>
          ) : null}
        </ul>
        <div data-scroll className="hidden overflow-x-auto sm:block">
          <table className="w-full min-w-[680px] text-[13.5px]">
            <thead className="bg-surface-raised/40">
              <tr className="text-[11.5px] text-muted-foreground">
                <th className="border-b border-border px-5 py-2.5 text-start font-semibold">البند</th>
                <th className="w-[140px] border-b border-border px-4 py-2.5 text-start font-semibold">المحتسب</th>
                <th className="w-[140px] border-b border-border px-4 py-2.5 text-start font-semibold">الفاتورة</th>
                <th className="w-[130px] border-b border-border px-4 py-2.5 text-start font-semibold">الفرق</th>
                <th className="w-[190px] border-b border-border px-5 py-2.5 text-start font-semibold">النتيجة</th>
              </tr>
            </thead>
            <tbody>
              {visibleChecks.map((check) => {
                const result = ledgerResult(check);
                return (
                  <tr key={check.code ?? check.label} className={cn("align-top", result.tone === "bad" && "bg-destructive/[0.03]")}>
                    <td className="border-b border-border/60 px-5 py-3">
                      {check.hint ? (
                        <details className="group">
                          <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-2 gap-y-1 font-semibold leading-6 [&::-webkit-details-marker]:hidden">
                            {check.label}
                            {EVIDENCE_CHIP[check.evidence ?? "data"] ? (
                              <span className="rounded-full bg-muted px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground">
                                {EVIDENCE_CHIP[check.evidence ?? "data"]}
                              </span>
                            ) : null}
                            <span
                              aria-label="كيف يُحسب؟"
                              title="كيف يُحسب؟"
                              className="grid size-[18px] place-items-center rounded-full border border-border text-[11px] font-medium text-muted-foreground transition-colors group-open:border-primary group-open:text-primary-text hover:text-foreground"
                            >
                              ؟
                            </span>
                          </summary>
                          <p className="mt-1 max-w-md text-xs leading-6 text-muted-foreground">{check.hint}</p>
                        </details>
                      ) : (
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold leading-6">
                          {check.label}
                          {EVIDENCE_CHIP[check.evidence ?? "data"] ? (
                            <span className="rounded-full bg-muted px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground">
                              {EVIDENCE_CHIP[check.evidence ?? "data"]}
                            </span>
                          ) : null}
                        </p>
                      )}
                    </td>
                    <td className="whitespace-nowrap border-b border-border/60 px-4 py-3">
                      <span className="num">{check.evidence === "invoice_only" ? "—" : money(check.computed)}</span>
                    </td>
                    <td className="whitespace-nowrap border-b border-border/60 px-4 py-3">
                      {check.invoiced === undefined ? (
                        <span className="text-xs text-muted-foreground">لم يُقرأ</span>
                      ) : (
                        <span className="num">{money(check.invoiced)}</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap border-b border-border/60 px-4 py-3">
                      {result.amount !== undefined ? (
                        <span className={cn("num font-bold", RESULT_TONE[result.tone])} dir="ltr">
                          {signed(result.amount)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="border-b border-border/60 px-5 py-3">
                      <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold", PILL_TONE[result.tone])}>
                        <result.icon className="size-3.5 shrink-0" />
                        {result.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            {hasOfficialControl && !flaggedOnly && checks.length ? (
              <tfoot>
                <tr className="bg-surface-raised/40 font-bold">
                  <td className="px-5 py-3">صافي فرق المطالبة</td>
                  <td />
                  <td />
                  <td className="whitespace-nowrap px-4 py-3">
                    <span className={cn("num", overClaimed ? "text-destructive" : "text-success")} dir="ltr">
                      {signed(totalDiff)}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-[12px] font-medium text-muted-foreground">{lineSummary}</td>
                </tr>
              </tfoot>
            ) : null}
          </table>
        </div>
        {!visibleChecks.length ? <p className="px-5 py-8 text-center text-sm text-muted-foreground">لا توجد بنود غير مطابقة.</p> : null}
        <p className="border-t border-border/70 px-4 py-2.5 text-[11.5px] leading-6 text-muted-foreground sm:px-5">
          الفرق = الفاتورة − المحتسب، ويظهر فقط إذا زاد على {LEDGER_DIFFERENCE_THRESHOLD} ر.س.
        </p>
      </section>

      <InvoiceDetails period={selected} keetaExcelOnly={keetaExcelOnly} />
    </div>
  );
}

type DetailTab = { value: string; label: string; body: ReactNode };

/** Everything else about the invoice, one tab each: printed lines, statement, cost-to-invoice, raw lines, rates used. */
function InvoiceDetails({ period, keetaExcelOnly }: { period: StoredPeriod; keetaExcelOnly: boolean }) {
  const candidates: Array<DetailTab | null> = [
    period.invoice?.lineDetails?.length ? { value: "lines", label: "سطور الفاتورة", body: <InvoiceLinesPanel period={period} /> } : null,
    period.invoice?.statementOfAccount ? { value: "statement", label: "كشف حساب الشهر", body: <StatementPanel period={period} /> } : null,
    costReconciliation(period) ? { value: "reconciliation", label: "من نسبة التكلفة إلى الفاتورة", body: <CostReconciliationPanel period={period} /> } : null,
    {
      value: "printed",
      label: keetaExcelOnly ? "الضوابط الرسمية كما وردت في Excel" : "بنود الفاتورة كما وردت",
      body: <PrintedLinesPanel period={period} />,
    },
    { value: "basis", label: "أساس الاحتساب", body: <BasisPanel period={period} /> },
  ];
  const tabs = candidates.filter((tab): tab is DetailTab => tab !== null);

  return (
    <section aria-label="تفاصيل الفاتورة" className="overflow-hidden rounded-xl border border-border bg-card">
      <Tabs defaultValue={tabs[0]!.value} dir="rtl">
        <TabsList className="flex h-auto w-full justify-start gap-1 overflow-x-auto rounded-none border-b border-border bg-transparent p-0 px-3">
          {tabs.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="-mb-px shrink-0 rounded-none border-b-2 border-transparent px-2.5 py-3 text-[13px] font-medium text-muted-foreground shadow-none data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-foreground data-[state=active]:shadow-none"
            >
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map((tab) => (
          <TabsContent key={tab.value} value={tab.value} className="mt-0">
            {tab.body}
          </TabsContent>
        ))}
      </Tabs>
    </section>
  );
}

function PrintedLinesPanel({ period }: { period: StoredPeriod }) {
  const lines = period.invoice?.lines ?? [];
  return (
    <div className="p-5">
      {lines.length ? (
        <ul className="space-y-2 text-sm">
          {lines.map((line) => (
            <li key={line.label} className="flex items-center justify-between gap-3 border-b border-border/50 pb-2">
              <span className="text-muted-foreground">{line.label}</span>
              <span className="num font-semibold">{money(line.amount)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">لم تُقرأ أي بنود أو ضوابط رسمية إضافية.</p>
      )}
    </div>
  );
}

function BasisPanel({ period: selected }: { period: StoredPeriod }) {
  return (
    <div className="p-5">
      <dl className="max-w-2xl space-y-2 text-sm">
            {selected.platform === "jahez" ? (
              <>
                <Row label="Order Amount" value={sar(selected.summary.grossSales)} />
                <Row
                  label="Restaurant Amount"
                  value={sar(selected.summary.jahezReportedRestaurantAmount ?? selected.summary.netSales)}
                />
                <Row
                  label="عمولة جاهز شامل الضريبة"
                  value={sar(selected.summary.jahezCommissionInclVat ?? 0)}
                />
                <Row
                  label="Payment Fees"
                  value={sar(selected.summary.jahezPaymentFeesExVat ?? 0)}
                />
                <Row
                  label="Payment Fees VAT"
                  value={sar(selected.summary.jahezPaymentFeesVat ?? 0)}
                />
                <Row
                  label="Delivery Offer المخصوم"
                  value={sar(selected.summary.jahezDeliveryOfferInclVat ?? 0)}
                />
                {(selected.summary.jahezCompensationTransactions ?? 0) > 0 ? (
                  <>
                    <Row
                      label="تعويضات مخصومة"
                      value={sar(selected.summary.jahezCompensationDebit ?? 0)}
                    />
                    <Row
                      label="تعويضات مضافة"
                      value={sar(selected.summary.jahezCompensationCredit ?? 0)}
                    />
                    <Row
                      label="صافي أثر التعويضات"
                      value={sar(selected.summary.jahezCompensationNetImpact ?? 0)}
                    />
                    <Row
                      label="صافي المطعم بعد التعويضات"
                      value={sar(
                        selected.summary.jahezAdjustedRestaurantAmount ??
                          selected.summary.jahezReportedRestaurantAmount ??
                          selected.summary.netSales,
                      )}
                    />
                  </>
                ) : null}
              </>
            ) : (
              <>
                <Row label="نسبة العمولة الفعلية" value={percent(selected.summary.commissionPct)} />
                <Row
                  label="نسبة العقد المستخدمة"
                  value={
                    selected.summary.bankRateSource === "manual" && selected.summary.bankRate > 0
                      ? percent(selected.summary.bankRate)
                      : "لم تُدخل"
                  }
                />
                <Row
                  label="النسبة المستنتجة من الفاتورة"
                  value={
                    (selected.summary.invoiceImpliedBankRate ?? 0) > 0
                      ? percent(selected.summary.invoiceImpliedBankRate ?? 0)
                      : "غير متاحة"
                  }
                />
                <Row
                  label="النسبة المطبّقة بالحساب"
                  value={
                    selected.summary.bankRate > 0
                      ? percent(selected.summary.bankRate)
                      : "غير محددة"
                  }
                />
                <Row label="أساس رسوم البطاقات الناجحة" value={sar(selected.summary.ccSuccess)} />
                <Row label="أساس رسوم المحافظ" value={sar(selected.summary.walletFeeBase ?? 0)} />
                <Row label="رسوم المحافظ المحتسبة" value={sar(selected.summary.walletFee ?? 0)} />
                <Row
                  label="صافي مدفوعات البطاقات المحصلة"
                  value={sar(selected.summary.netBankCards ?? selected.summary.ccSuccess)}
                />
                <Row label="مدفوعات بطاقات مرتجعة" value={sar(selected.summary.ccRejected)} />
                {(selected.summary.totalCollections ?? 0) > 0 ? (
                  <Row
                    label="إجمالي التحصيلات المعاد احتسابه"
                    value={sar(selected.summary.totalCollections ?? 0)}
                  />
                ) : null}
                <Row label="حملات التوصيل المجاني" value={sar(selected.summary.rdfCampaigns)} />
                <Row label="تعويضات العملاء" value={sar(selected.summary.compensation)} />
                <Row label="رسوم العروض السريعة" value={sar(selected.summary.jokerFees)} />
                <Row label="رسوم وقت الانتظار" value={sar(selected.summary.waitingTimeFees)} />
                {selected.summary.invoiceOnlyExtras ? (
                  <Row
                    label="بنود مأخوذة من الفاتورة"
                    value={sar(selected.summary.invoiceOnlyExtras)}
                  />
                ) : null}
                {selected.invoice?.cpc ? (
                  <Row label="فاتورة الإعلانات CPC (شامل الضريبة)" value={sar(selected.invoice.cpc)} />
                ) : null}
              </>
            )}
      </dl>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border/50 pb-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="num font-semibold">{value}</dd>
    </div>
  );
}

const RECONCILIATION_SIGN = { start: "", less: "−", plus: "+", total: "=", residual: "−", info: "" } as const;

/** From the charges behind platform cost % to the platform's invoice, line by line, with anything left over named. */
function CostReconciliationPanel({ period }: { period: StoredPeriod }) {
  const reconciliation = costReconciliation(period);
  if (!reconciliation) return null;
  const closes = Math.abs(reconciliation.residual) < 0.01;
  return (
    <div className="max-w-3xl space-y-3 p-5">
        <p className="text-[12.5px] text-muted-foreground">{closes ? "لا فرق غير مفسّر" : `فرق ${sar(reconciliation.residual)}`}</p>
        <table className="w-full border-collapse text-[13px]">
          <tbody>
            {reconciliation.lines.map((line) => (
              <tr
                key={line.label}
                className={cn(
                  "border-b border-border/50",
                  line.kind === "total" && "font-semibold",
                  line.kind === "residual" && "text-warning",
                  line.kind === "info" && "text-muted-foreground",
                )}
              >
                <td className="w-5 py-2 align-top">
                  <span className="num font-semibold">{RECONCILIATION_SIGN[line.kind]}</span>
                </td>
                <td className="py-2 pe-3">
                  {line.label}
                  {line.note ? <span className="mt-0.5 block text-[11.5px] font-normal text-muted-foreground">{line.note}</span> : null}
                </td>
                <td className="whitespace-nowrap py-2 text-end align-top">
                  <span className="num">{sar(line.amount)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {closes ? (
          <p className="flex items-center gap-1.5 text-[12.5px] text-success">
            <CheckCircle2 className="size-4" /> كل الفرق بين الرقمين مفسَّر ببنود محفوظة في التدقيق.
          </p>
        ) : null}
        <p className="text-[11.5px] leading-5 text-muted-foreground">{PLATFORM_COST_DEFINITION_AR}</p>
    </div>
  );
}

/** A balance as printed, with who owes whom in words. */
function BalanceRow({ label, value }: { label: string; value: number }) {
  const direction = balanceDirection(value);
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border/50 pb-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-end">
        <span className="num block font-semibold">{sar(value)}</span>
        <span className={cn("mt-0.5 block text-[11.5px] font-medium", direction === "platform_owes" ? "text-success" : direction === "restaurant_owes" ? "text-primary-text" : "text-muted-foreground")}>
          {BALANCE_DIRECTION_AR[direction]}
        </span>
      </dd>
    </div>
  );
}

const UNIT_LABELS = { orders: "طلب", sar_base: "أساس ر.س", count: "عدد" } as const;

/** Every summary row of the invoice as printed: what was counted, at what rate, for how much. */
function InvoiceLinesPanel({ period }: { period: StoredPeriod }) {
  const lines = period.invoice?.lineDetails ?? [];
  const compensation = lines.find((line) => line.key === "customer_compensation");
  const recalculated = period.platform === "hungerstation" ? period.summary.compensation : undefined;
  const compensationDiff =
    compensation && typeof recalculated === "number" ? Math.round((recalculated - compensation.amount) * 100) / 100 : null;
  const flashDeals = lines.find((line) => line.key === "flash_deals");
  const flashRecalculated = period.platform === "hungerstation" ? period.summary.jokerFees : undefined;
  const flashDiff =
    flashDeals && typeof flashRecalculated === "number" ? Math.round((flashRecalculated - flashDeals.amount) * 100) / 100 : null;

  return (
    <div>
      <p className="px-4 pt-3 text-[12px] text-muted-foreground">{lines.length + " سطر · الكمية والمعدل والمبلغ"}</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px] text-[13px]">
          <thead className="bg-surface-raised text-[11.5px] text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5 text-start font-semibold">السطر</th>
              <th className="px-4 py-2.5 text-right font-semibold">الكمية</th>
              <th className="px-4 py-2.5 text-right font-semibold">متوسط المعدل</th>
              <th className="px-4 py-2.5 text-right font-semibold">المبلغ (بدون الضريبة)</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => (
              <tr key={line.key} className="border-t border-border/70">
                <td className="px-4 py-2.5 font-medium">{line.label}</td>
                <td className="px-4 py-2.5 text-right">
                  {line.quantity === null ? (
                    "—"
                  ) : (
                    <span className="inline-flex items-baseline gap-1.5">
                      <span className="num">{line.unit === "sar_base" ? money(line.quantity) : line.quantity.toLocaleString("en-US")}</span>
                      {line.unit ? <span className="text-[11px] text-muted-foreground">{UNIT_LABELS[line.unit]}</span> : null}
                    </span>
                  )}
                </td>
                <td className="px-4 py-2.5 text-right">
                  {line.avgRate === null ? (
                    "—"
                  ) : (
                    <span className="num">{line.rateKind === "percent" ? line.avgRate + "%" : money(line.avgRate)}</span>
                  )}
                </td>
                <td className="px-4 py-2.5 text-right">
                  <span className="num font-semibold">{money(line.amount)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-1.5 border-t border-border/70 px-4 py-3 text-[12px] leading-6 text-muted-foreground">
        {compensation && compensationDiff !== null ? (
          <p>
            تعويضات العملاء: الفاتورة <span className="num">{money(compensation.amount)}</span> · المحتسب من ورقة Compensated Orders
            (شامل الضريبة ÷ 1.15) <span className="num">{money(recalculated ?? 0)}</span> · الفرق{" "}
            <span className="num">{compensationDiff.toFixed(2)}</span>
            {Math.abs(compensationDiff) <= 0.01 ? " (ضمن هامش التقريب)" : ""}
          </p>
        ) : null}
        {flashDeals && flashDiff !== null ? (
          <p>
            رسوم العروض السريعة: الفاتورة <span className="num">{money(flashDeals.amount)}</span> · المحتسب من عمود Flash Deals Fee في ملف
            الطلبات <span className="num">{money(flashRecalculated ?? 0)}</span> · الفرق <span className="num">{flashDiff.toFixed(2)}</span>
            {Math.abs(flashDiff) <= 0.01 ? " (ضمن هامش التقريب)" : ""}
          </p>
        ) : null}
      </div>
      <AllocationTable period={period} />
    </div>
  );
}

/** Where each invoice-only charge sits and by which rule, adding up to the invoice-only total. */
function AllocationTable({ period }: { period: StoredPeriod }) {
  const allocation = invoiceOnlyAllocation(period);
  if (!allocation.rows.length) return null;
  return (
    <div className="border-t border-border/70">
      <p className="px-4 pt-3 text-[12.5px] font-semibold">توزيع بنود الفاتورة فقط على الفروع</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px] text-[12.5px]">
          <thead className="text-[11.5px] text-muted-foreground">
            <tr>
              <th className="px-4 py-2 text-start font-semibold">الفرع</th>
              <th className="px-4 py-2 text-start font-semibold">البند</th>
              <th className="px-4 py-2 text-start font-semibold">قاعدة التوزيع</th>
              <th className="px-4 py-2 text-right font-semibold">المبلغ (بدون الضريبة)</th>
            </tr>
          </thead>
          <tbody>
            {allocation.rows.map((row, index) => (
              <tr key={(row.branch ?? "") + row.label + index} className="border-t border-border/70">
                <td className="px-4 py-2 font-medium">{row.branch ? displayBranchName(row.branch) : "غير موزّع"}</td>
                <td className="px-4 py-2">{row.label}</td>
                <td className="px-4 py-2 text-muted-foreground">{ALLOCATION_RULE_AR[row.rule]}</td>
                <td className="px-4 py-2 text-right">
                  <span className="num">{money(row.amount)}</span>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="text-[12px]">
            <tr className="border-t border-border">
              <td colSpan={3} className="px-4 py-2">
                على الفروع <span className="num">{money(allocation.allocated)}</span> + غير موزّع{" "}
                <span className="num">{money(allocation.unallocated)}</span>
              </td>
              <td className="px-4 py-2 text-right">
                <span className="num font-semibold">{money(allocation.total)}</span>
              </td>
            </tr>
            {allocation.invoiceTotal !== null ? (
              <tr>
                <td colSpan={4} className="px-4 pb-3 text-muted-foreground">
                  {Math.abs(allocation.residual ?? 0) < 0.01 ? (
                    <>يطابق إجمالي البنود المأخوذة من الفاتورة <span className="num">{money(allocation.invoiceTotal)}</span>.</>
                  ) : (
                    <>
                      إجمالي البنود المأخوذة من الفاتورة <span className="num">{money(allocation.invoiceTotal)}</span> · فرق غير موزّع{" "}
                      <span className="num">{money(allocation.residual ?? 0)}</span>
                    </>
                  )}
                </td>
              </tr>
            ) : null}
          </tfoot>
        </table>
      </div>
    </div>
  );
}

/** «Simple SOA of the Month»: kept apart from the commission total; the advertising invoice checked against the CPC invoice. */
function StatementPanel({ period }: { period: StoredPeriod }) {
  const soa = period.invoice?.statementOfAccount;
  if (!soa) return null;
  const cpc = period.invoice?.cpc;
  const advertising = soa.advertisingServicesInvoice;
  const verified = typeof advertising === "number" && typeof cpc === "number" && Math.abs(advertising - cpc) < 0.01;
  // The balances (third item) also say who owes whom.
  const rows: Array<[string, number | undefined, boolean?]> = [
    ["الرصيد الافتتاحي (دفعة مقدمة + مستحق سابق)", soa.openingBalance, true],
    ["فاتورة العمولة (شامل الضريبة)", soa.commissionInvoice],
    ["فاتورة الخدمات الإعلانية (شامل الضريبة)", advertising],
    ["فاتورة أقساط القرض", soa.loanInstallmentInvoice],
    ["إجمالي المبيعات الإلكترونية", soa.totalOnlineSales],
    ["صافي الرصيد الشهري المستحق", soa.netMonthlyDueBalance, true],
  ];
  const formula = statementFormula(soa);
  return (
    <div className="max-w-3xl space-y-3 p-5">
        <p className="text-[12.5px] text-muted-foreground">كما ورد في الفاتورة · منفصل عن إجمالي العمولة</p>
        <dl className="space-y-2 text-sm">
          {rows.map(([label, value, balance]) =>
            typeof value === "number" ? (
              balance ? (
                <BalanceRow key={label} label={label} value={value} />
              ) : (
                <Row key={label} label={label} value={sar(value)} />
              )
            ) : null,
          )}
        </dl>
        {formula ? (
          <div className="rounded-lg bg-muted/50 p-3.5">
            <h3 className="text-[12.5px] font-semibold">كيف يُحسب الرصيد الختامي</h3>
            <p className="mt-0.5 text-[11.5px] text-muted-foreground">الرصيد الافتتاحي + الفواتير − ما حصّلته المنصة = الرصيد الختامي</p>
            <dl className="mt-2.5 space-y-1.5 text-[12.5px]">
              {formula.terms.map((term) => (
                <div key={term.label} className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">
                    <span className="num me-1.5 inline-block w-3 text-center font-semibold text-foreground">{term.sign > 0 ? "+" : "−"}</span>
                    {term.label}
                  </dt>
                  <dd className="num">{sar(term.amount)}</dd>
                </div>
              ))}
              <div className="flex items-center justify-between gap-3 border-t border-border pt-1.5 font-semibold">
                <dt>
                  <span className="num me-1.5 inline-block w-3 text-center">=</span>
                  الرصيد الختامي المحسوب
                </dt>
                <dd className="num">{sar(formula.computed)}</dd>
              </div>
            </dl>
            {formula.matches ? (
              <p className="mt-2 flex items-center gap-1.5 text-[12px] text-success">
                <CheckCircle2 className="size-4" /> يطابق صافي الرصيد المطبوع في الكشف.
              </p>
            ) : (
              <p className="mt-2 flex items-center gap-1.5 text-[12px] text-warning">
                <AlertTriangle className="size-4" /> يختلف عن الرصيد المطبوع بمقدار <span className="num">{sar(formula.difference)}</span>: بند في الكشف لم يُقرأ من الفاتورة.
              </p>
            )}
          </div>
        ) : null}
        {typeof advertising === "number" ? (
          verified ? (
            <p className="flex items-center gap-1.5 text-[12.5px] text-success">
              <CheckCircle2 className="size-4" /> فاتورة الخدمات الإعلانية مطابقة لفاتورة CPC المرفوعة لهذه الفترة.
            </p>
          ) : (
            <p className="flex items-center gap-1.5 text-[12.5px] text-warning">
              <AlertTriangle className="size-4" /> لم يتم التحقق من فاتورة الخدمات الإعلانية: ارفع فاتورة CPC لهذه الفترة لمطابقتها.
            </p>
          )
        ) : null}
        <p className="text-[11.5px] leading-5 text-muted-foreground">
          إشارة الرصيد كما في كشف المنصة: الموجب مستحق على المطعم للمنصة، والسالب مستحق من المنصة للمطعم.
          فاتورة الخدمات الإعلانية لا تُضاف إلى إجمالي العمولة أو رسوم المنصة.
        </p>
    </div>
  );
}
