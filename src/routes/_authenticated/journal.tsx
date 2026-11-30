import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Check, ChevronsUpDown, Layers, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { EmptyState } from "@/components/AppShell";
import {
  AccountsButton,
  AccountsDialog,
  CostCentersButton,
  CostCentersDialog,
  EntryNotes,
  EntryTable,
} from "@/components/journal/JournalEntryDialog";
import { SendJournalsButtons } from "@/components/integrations/SendJournalsButton";
import { ACCOUNTING_PROVIDER_KEYS, ACCOUNTING_PROVIDERS } from "@/components/integrations/providers";
import { useIntegrationStatus } from "@/components/integrations/use-integration-status";
import { journalEntryKey, sentForEntry, useSentJournals, type SentJournal } from "@/components/integrations/sent-status";
import { ExportJournalsMenu } from "@/components/journal/ExportJournalsMenu";
import { isBalanced, TREATMENT_NOTE, type BranchJournal } from "@/components/journal/journal-export";
import { useJournalAccounts } from "@/components/journal/use-journal-accounts";
import { useJournalCostCenters } from "@/components/journal/use-journal-cost-centers";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/workspace/PageKit";
import { listBranchRegistry, resolveBranchName } from "@/lib/branch-registry";
import { displayBranchName } from "@/lib/reporting-metrics";
import { arabicDate, money } from "@/lib/format";
import { costCenterKey, type JournalPlatform } from "@/lib/journal-cost-centers";
import { branchJournalEntry, periodJournalEntry, type JournalEntry } from "@/lib/journal-entries";
import { useSelectedPeriod } from "@/lib/use-period";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/journal")({
  head: () => ({
    meta: [
      { title: "القيود المحاسبية · تدقيق" },
      { name: "description", content: "قيد محاسبي مستقل لكل فرع من نتيجة التدقيق، جاهز للتصدير إلى نظامك المحاسبي." },
      { property: "og:title", content: "القيود المحاسبية · تدقيق" },
      { property: "og:description", content: "قيد محاسبي مستقل لكل فرع من نتيجة التدقيق، جاهز للتصدير إلى نظامك المحاسبي." },
    ],
  }),
  component: JournalPage,
});

/** "all" is the period's combined entry; a number is the branch's position in the period. */
type Selection = "all" | number;

function lineAmount(entry: JournalEntry, key: string, side: "debit" | "credit"): number {
  return entry.lines.find((line) => line.account.key === key)?.[side] ?? 0;
}

function JournalPage() {
  const { selected, isLoading } = useSelectedPeriod();
  const { data: registry = [] } = useQuery({ queryKey: ["branch-registry"], queryFn: listBranchRegistry });
  const accounts = useJournalAccounts();
  const costCenters = useJournalCostCenters(selected?.platform);
  const journals = useMemo<BranchJournal[]>(() => {
    if (!selected) return [];
    return selected.branches.map((branch) => {
      const name = resolveBranchName(registry, selected.platform, branch.branchId, branch.branch) ?? displayBranchName(branch.branch);
      const key = costCenterKey(branch);
      return {
        branch: name,
        entry: branchJournalEntry(selected, { ...branch, branch: name }, accounts),
        costCenterKey: key,
        costCenter: costCenters[key],
      };
    });
  }, [selected, registry, accounts, costCenters]);
  const combined = useMemo(() => (selected ? periodJournalEntry(selected, accounts) : null), [selected, accounts]);

  if (isLoading) {
    return <p className="py-20 text-center text-sm text-muted-foreground">جارٍ التحميل…</p>;
  }
  if (!selected || !combined) {
    return <EmptyState title="لا توجد فترات محفوظة" body="ارفع ملفات الفترة لعرض القيود المحاسبية." />;
  }
  return (
    <JournalReport
      title={selected.label}
      platform={selected.platform}
      periodKey={selected.lineage_id ?? selected.id}
      periodEnd={selected.period_end}
      journals={journals}
      combined={combined}
    />
  );
}

/** The report body: the period's answer (ready, balanced, sent), the list of entries and the chosen entry. */
function JournalReport({
  title,
  platform,
  periodKey,
  periodEnd,
  journals,
  combined,
}: {
  title: string;
  platform: JournalPlatform;
  periodKey: string;
  periodEnd: string | null;
  journals: BranchJournal[];
  combined: JournalEntry;
}) {
  const [selection, setSelection] = useState<Selection>(journals.length ? 0 : "all");
  const [editing, setEditing] = useState(false);
  const [editingCenters, setEditingCenters] = useState(false);
  const current = selection === "all" ? null : journals[selection];
  const shown = current?.entry ?? combined;
  const { data: sent = [] } = useSentJournals(periodKey);
  const { data: integrations } = useIntegrationStatus();
  const connected = ACCOUNTING_PROVIDER_KEYS.filter((provider) => integrations?.[provider]);
  const currentSent = current ? sentForEntry(sent, journalEntryKey(current)) : [];
  const unbalanced = journals.filter((journal) => !isBalanced(journal.entry)).length;
  const progress = connected.map((provider) => {
    const keys = new Set(sent.filter((row) => row.provider === provider).map((row) => row.entryKey));
    const pending = journals.filter((journal) => !keys.has(journalEntryKey(journal)));
    return { provider, done: journals.length - pending.length, pending };
  });

  return (
    <div className="space-y-5">
      <PageHeader
        crumbs={[{ label: "الرئيسية", to: "/dashboard" }, { label: "التقارير" }, { label: "القيود المحاسبية" }]}
        title="القيود المحاسبية"
        subtitle={title + " · قيد مستقل لكل فرع."}
        aside={
          <div data-noprint className="flex flex-wrap items-center gap-1.5 empty:hidden">
            <AccountsButton onClick={() => setEditing(true)} />
            <CostCentersButton onClick={() => setEditingCenters(true)} />
          </div>
        }
      />

      <section aria-labelledby="journal-answer" className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-center lg:gap-8">
          <div className="min-w-0">
            <p className="text-[13px] text-muted-foreground">قيود الفترة</p>
            <h2 id="journal-answer" className="mt-1 text-[22px] font-bold leading-snug sm:text-[24px]">
              <span className="num">{journals.length}</span> {journals.length === 1 ? "قيد جاهز" : "قيود جاهزة"} ·{" "}
              {unbalanced ? (
                <span className="text-destructive">
                  <span className="num">{unbalanced}</span> غير متوازن
                </span>
              ) : (
                <span className="text-success">كلها متوازنة</span>
              )}
            </h2>
            <p className="mt-1 text-[12.5px] text-muted-foreground">
              {unbalanced ? "راجع الفروع المعلّمة قبل التصدير." : "صدّرها إلى Excel أو أرسلها مباشرة إلى نظامك المحاسبي."}
            </p>
            <div data-noprint className="mt-3.5 flex flex-wrap items-center gap-2">
              <SendJournalsButtons
                periodKey={periodKey}
                platform={platform}
                periodEnd={periodEnd}
                journals={journals}
                firstNumber={1}
                className="w-full sm:w-auto"
              />
              <ExportJournalsMenu title={title} journals={journals} firstNumber={1} label="تصدير كل الفروع" variant={connected.length ? "outline" : "default"} className="w-full sm:w-auto" />
            </div>
          </div>
          {progress.length ? (
            <ul className="min-w-0 space-y-4">
              {progress.map(({ provider, done, pending }) => (
                <li key={provider}>
                  <p className="flex items-center justify-between gap-3 text-[12px] text-muted-foreground">
                    <span>أُرسل إلى {ACCOUNTING_PROVIDERS[provider].name}</span>
                    <span>
                      <span className="num font-semibold text-foreground">{done}</span> من <span className="num">{journals.length}</span>
                    </span>
                  </p>
                  <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-muted">
                    <span className="h-full rounded-full bg-success" style={{ width: `${journals.length ? (done / journals.length) * 100 : 0}%` }} />
                  </div>
                  {pending.length ? (
                    <p className="mt-1.5 text-[11.5px] leading-5 text-muted-foreground">
                      لم تُرسل بعد: {pending.slice(0, 4).map((journal) => journal.branch).join("، ")}
                      {pending.length > 4 ? ` و${pending.length - 4} أخرى` : ""}
                    </p>
                  ) : (
                    <p className="mt-1.5 flex items-center gap-1 text-[11.5px] text-success">
                      <Check className="size-3.5" /> كل الفروع أُرسلت
                    </p>
                  )}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <dl className="grid grid-cols-1 gap-px border-t border-border bg-border sm:grid-cols-3">
          {[
            { label: "إيراد المبيعات", value: money(lineAmount(combined, "sales_revenue", "credit")), hint: "صافي المبيعات بدون الضريبة" },
            { label: "المستحق من المنصة", value: money(lineAmount(combined, "platform_receivable", "debit")), hint: "مجموع ذمم الفروع" },
            unbalanced
              ? { label: "قيود غير متوازنة", value: String(unbalanced), hint: "راجع الفروع المعلّمة", tone: "text-destructive" }
              : { label: "المدين = الدائن", value: money(combined.totalDebit), hint: "كل القيود متوازنة", tone: "text-success" },
          ].map((figure) => (
            <div key={figure.label} className="min-w-0 bg-card px-5 py-3 sm:px-6">
              <dt className="text-[11.5px] text-muted-foreground">{figure.label}</dt>
              <dd className={cn("num mt-0.5 text-[16px] font-semibold", figure.tone)}>{figure.value}</dd>
              <dd className="text-[11px] text-muted-foreground">{figure.hint}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)]">
        <div className="lg:hidden">
          <BranchPicker journals={journals} combined={combined} selection={selection} onSelect={setSelection} sent={sent} />
        </div>
        <EntryList
          journals={journals}
          combined={combined}
          selection={selection}
          onSelect={setSelection}
          sent={sent}
          trackSent={connected.length > 0}
        />

        <section aria-labelledby="journal-entry" className="min-w-0 overflow-hidden rounded-xl border border-border bg-card">
          <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
            <div className="min-w-0 space-y-0.5">
              <h2 id="journal-entry" className="flex flex-wrap items-center gap-2 font-display text-[16px] font-bold">
                {current ? current.branch : "قيد الفترة لكل الفروع"}
                {current ? (
                  <span className="rounded-full bg-surface-raised px-2 py-0.5 font-sans text-[11px] font-medium text-muted-foreground">
                    قيد <span className="num">{(selection as number) + 1}</span>
                  </span>
                ) : null}
              </h2>
              <p className="text-[12.5px] text-muted-foreground">{shown.description}</p>
              {shown.date || current?.costCenter || currentSent.length ? (
                <p className="flex flex-wrap gap-1.5 pt-1.5 text-[11.5px]">
                  {shown.date ? (
                    <span className="rounded-full border border-border px-2.5 py-0.5 text-muted-foreground">
                      بتاريخ <span className="text-foreground">{arabicDate(shown.date)}</span>
                    </span>
                  ) : null}
                  {current?.costCenter ? (
                    <span className="rounded-full border border-border px-2.5 py-0.5 text-muted-foreground">
                      مركز التكلفة <span className="num text-foreground">{current.costCenter}</span>
                    </span>
                  ) : null}
                  {currentSent.map((row) => (
                    <SentPill key={row.provider} row={row} />
                  ))}
                </p>
              ) : null}
            </div>
            {current ? (
              <div data-noprint className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                <ExportJournalsMenu
                  title={title + " · " + current.branch}
                  journals={[current]}
                  firstNumber={(selection as number) + 1}
                  label="تصدير قيد الفرع"
                  variant="outline"
                  className="w-full sm:w-auto"
                />
                <SendJournalsButtons
                  periodKey={periodKey}
                  platform={platform}
                  periodEnd={periodEnd}
                  journals={[current]}
                  firstNumber={(selection as number) + 1}
                  className="w-full sm:w-auto"
                />
              </div>
            ) : null}
          </header>
          <div className="space-y-3 p-4 sm:p-5">
            {current ? null : (
              <p className="rounded-xl bg-surface-raised px-3 py-2 text-[12px] leading-6 text-muted-foreground">
                مجموع قيود الفروع للمراجعة. اختر فرعاً لتصدير قيده وحده.
              </p>
            )}
            <EntryTable entry={shown} />
            <EntryNotes notes={shown.notes} />
            <p className="text-[11.5px] leading-5 text-muted-foreground">{TREATMENT_NOTE}</p>
          </div>
        </section>
      </div>

      <AccountsDialog open={editing} onClose={() => setEditing(false)} />
      <CostCentersDialog open={editingCenters} platform={platform} journals={journals} onClose={() => setEditingCenters(false)} />
    </div>
  );
}

/** From lg up: every entry in a list beside the chosen one, with the amount owed and whether it is balanced and sent. */
function EntryList({
  journals,
  combined,
  selection,
  onSelect,
  sent,
  trackSent,
}: {
  journals: BranchJournal[];
  combined: JournalEntry;
  selection: Selection;
  onSelect: (selection: Selection) => void;
  sent: SentJournal[];
  trackSent: boolean;
}) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const rows = journals
    .map((journal, index) => ({ journal, index }))
    .filter(({ journal, index }) => !needle || journal.branch.toLowerCase().includes(needle) || String(index + 1) === needle);
  const row = "flex w-full items-center gap-2.5 px-3.5 py-2.5 text-start transition-colors hover:bg-secondary/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";
  return (
    <section aria-label="قيود الفروع" className="hidden overflow-hidden rounded-xl border border-border bg-card lg:block">
      <div className="border-b border-border p-3">
        <label className="relative block">
          <span className="sr-only">ابحث عن فرع</span>
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث عن فرع…" className="h-9 ps-9" />
        </label>
      </div>
      <ul className="max-h-[70vh] divide-y divide-border/60 overflow-y-auto">
        {needle ? null : (
          <li>
            <button type="button" aria-current={selection === "all" ? "true" : undefined} onClick={() => onSelect("all")} className={cn(row, selection === "all" && "bg-secondary/60")}>
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-raised">
                <Layers className="size-3.5 text-primary-text" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold">كل الفروع (مجمّع)</span>
                <span className="block text-[11.5px] text-muted-foreground">
                  مستحق <span className="num">{money(lineAmount(combined, "platform_receivable", "debit"))}</span> · للمراجعة
                </span>
              </span>
            </button>
          </li>
        )}
        {rows.map(({ journal, index }) => {
          const balanced = isBalanced(journal.entry);
          const sentTo = sentForEntry(sent, journalEntryKey(journal));
          const on = selection === index;
          return (
            <li key={index}>
              <button type="button" aria-current={on ? "true" : undefined} onClick={() => onSelect(index)} className={cn(row, on && "bg-secondary/60")}>
                <span className="num grid size-6 shrink-0 place-items-center rounded-full bg-surface-raised text-[11px] text-muted-foreground">{index + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold">{journal.branch}</span>
                  <span className={cn("block text-[11.5px]", balanced ? "text-muted-foreground" : "text-destructive")}>
                    {balanced ? "مستحق " : "غير متوازن · "}
                    <span className="num">{money(lineAmount(journal.entry, "platform_receivable", "debit"))}</span>
                  </span>
                </span>
                {!balanced ? (
                  <span className="shrink-0 rounded-full bg-destructive-soft px-2 py-0.5 text-[11px] font-semibold text-destructive">راجع</span>
                ) : sentTo.length ? (
                  <span
                    className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success"
                    title={"أُرسل إلى " + sentTo.map((item) => ACCOUNTING_PROVIDERS[item.provider].name).join("، ")}
                  >
                    <Check className="size-3" /> أُرسل
                  </span>
                ) : trackSent ? (
                  <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">لم يُرسل</span>
                ) : null}
              </button>
            </li>
          );
        })}
        {needle && !rows.length ? <li className="px-4 py-8 text-center text-[12.5px] text-muted-foreground">لا يوجد فرع بهذا الاسم.</li> : null}
      </ul>
    </section>
  );
}

/** Drop-down list of the entries (combined + every branch) with a search box, like a validation list in Excel. */
function BranchPicker({
  journals,
  combined,
  selection,
  onSelect,
  sent,
}: {
  journals: BranchJournal[];
  combined: JournalEntry;
  selection: Selection;
  onSelect: (selection: Selection) => void;
  sent: SentJournal[];
}) {
  const [open, setOpen] = useState(false);
  const current = selection === "all" ? null : journals[selection];
  const choose = (value: Selection) => {
    onSelect(value);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-label="اختر الفرع"
          className="flex h-9 w-full min-w-0 items-center gap-2 rounded-lg border border-border bg-card px-3 text-start text-[13px] hover:border-primary/60 sm:w-[320px]"
        >
          {current ? (
            <span className="grid size-5 shrink-0 place-items-center rounded-full bg-surface-raised text-[10.5px] text-muted-foreground">
              <span className="num">{(selection as number) + 1}</span>
            </span>
          ) : (
            <Layers className="size-4 shrink-0 text-primary-text" />
          )}
          <span className="min-w-0 flex-1 truncate font-medium">{current ? current.branch : "كل الفروع (مجمّع)"}</span>
          <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent dir="rtl" align="start" className="w-[var(--radix-popover-trigger-width)] min-w-[280px] p-0">
        <Command>
          <CommandInput placeholder="ابحث عن فرع…" />
          <CommandList>
            <CommandEmpty>لا يوجد فرع بهذا الاسم.</CommandEmpty>
            <CommandGroup>
              <PickerItem
                value="كل الفروع مجمع"
                active={selection === "all"}
                onSelect={() => choose("all")}
                title="كل الفروع (مجمّع)"
                amount={lineAmount(combined, "platform_receivable", "debit")}
                balanced={isBalanced(combined)}
              />
              {journals.map((journal, index) => (
                <PickerItem
                  key={index}
                  value={index + 1 + " " + journal.branch}
                  active={selection === index}
                  onSelect={() => choose(index)}
                  number={index + 1}
                  title={journal.branch}
                  amount={lineAmount(journal.entry, "platform_receivable", "debit")}
                  balanced={isBalanced(journal.entry)}
                  sentTo={sentForEntry(sent, journalEntryKey(journal)).map((row) => ACCOUNTING_PROVIDERS[row.provider].name)}
                />
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function PickerItem({
  value,
  active,
  onSelect,
  number,
  title,
  amount,
  balanced,
  sentTo = [],
}: {
  value: string;
  active: boolean;
  onSelect: () => void;
  number?: number;
  title: string;
  amount: number;
  balanced: boolean;
  /** Systems this entry was already sent to. */
  sentTo?: string[];
}) {
  return (
    <CommandItem value={value} onSelect={onSelect} className="gap-2.5 py-2">
      <Check className={cn("size-4 shrink-0 text-primary-text", active ? "opacity-100" : "opacity-0")} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          {number ? <span className="num text-[11px] text-muted-foreground">{number}</span> : null}
          <span className="truncate text-[13px] font-medium">{title}</span>
          {sentTo.length ? (
            <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-success" title={`أُرسل إلى ${sentTo.join("، ")}`}>
              <Check className="size-3.5" />
              أُرسل
            </span>
          ) : null}
        </span>
        <span className={cn("block text-[11.5px]", balanced ? "text-muted-foreground" : "text-destructive")}>
          {balanced ? "مستحق " : "غير متوازن · "}
          <span className="num">{money(amount)}</span>
        </span>
      </span>
    </CommandItem>
  );
}

/** One system the entry was sent to: when, with the reference, the entry's number there and who sent it on hover. */
function SentPill({ row }: { row: SentJournal }) {
  const details = [`المرجع ${row.reference}`, `رقم القيد ${row.externalId}`, row.sentBy ? `أرسله ${row.sentBy}` : ""].filter(Boolean).join(" · ");
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 text-success" title={details}>
      <Check className="size-3.5" />
      أُرسل إلى {ACCOUNTING_PROVIDERS[row.provider].name} · {arabicDate(row.sentAt)}
    </span>
  );
}
