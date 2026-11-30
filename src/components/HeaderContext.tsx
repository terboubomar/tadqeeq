import { Link, useNavigate } from "@tanstack/react-router";
import { Check, ChevronDown, ChevronLeft, ChevronRight, CornerDownLeft, Search, Upload } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { PlatformIcon } from "@/components/brand/PlatformLogo";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { count, money } from "@/lib/format";
import type { StoredPeriod } from "@/lib/periods";
import { PLATFORM_BRANDS, PLATFORM_KEYS, type PlatformKey } from "@/lib/platforms";
import { cn } from "@/lib/utils";

/** DD/MM/YYYY, Latin digits. */
function dmy(value: string | null | undefined): string {
  if (!value) return "—";
  const [year, month, day] = value.slice(0, 10).split("-");
  return `${day}/${month}/${year}`;
}

/** «01/10 – 31/10/2026», or with both years when the period crosses a year. */
function periodRange(period: Pick<StoredPeriod, "period_start" | "period_end">): string {
  const start = dmy(period.period_start);
  const end = dmy(period.period_end);
  if (start.slice(6) === end.slice(6)) return `${start.slice(0, 5)} – ${end}`;
  return `${start} – ${end}`;
}

/** A platform's periods, newest first (the order the menu and the arrows use). */
function newestFirst(periods: StoredPeriod[]): StoredPeriod[] {
  return [...periods].sort(
    (left, right) => (right.period_end ?? "").localeCompare(left.period_end ?? "") || right.created_at.localeCompare(left.created_at),
  );
}

const segment =
  "inline-flex h-8 min-w-0 items-center gap-1.5 rounded-[9px] px-2.5 text-[13px] transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function PathDivider() {
  return <ChevronLeft aria-hidden className="size-3.5 shrink-0 text-ink-muted max-md:hidden" />;
}

/** The platform part of the header path: which platform's periods the app shows. */
export function PlatformSegment({
  active,
  periods,
  onChoose,
}: {
  active: PlatformKey;
  periods: StoredPeriod[];
  onChoose: (platform: PlatformKey) => void;
}) {
  return (
    <DropdownMenu dir="rtl">
      <DropdownMenuTrigger className={cn(segment, "max-md:hidden")} aria-label={"المنصة: " + PLATFORM_BRANDS[active].name}>
        <PlatformIcon platform={active} className="size-5 rounded-md" />
        <span className="whitespace-nowrap">{PLATFORM_BRANDS[active].name}</span>
        <ChevronDown aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60 text-start">
        {PLATFORM_KEYS.map((key) => {
          const saved = periods.filter((period) => period.platform === key).length;
          return (
            <DropdownMenuItem key={key} onSelect={() => onChoose(key)} className="gap-2 py-2">
              <PlatformIcon platform={key} className="size-5 rounded-md" />
              <span className="flex-1">{PLATFORM_BRANDS[key].name}</span>
              <span className="num text-[11px] text-muted-foreground">{saved ? `${count(saved)} فترة` : "لا توجد فترات"}</span>
              {key === active ? <Check className="size-4 text-primary-text" /> : null}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * The period part of the header path: name and dates; opens the platforms and their periods (dates, sales, orders),
 * with uploading a new period and all periods at the foot. On phones it also carries the platform icon.
 */
export function PeriodSegment({
  active,
  selected,
  periods,
  canUpload,
  onChoosePlatform,
  onSelect,
}: {
  active: PlatformKey;
  selected: StoredPeriod | null;
  periods: StoredPeriod[];
  canUpload: boolean;
  onChoosePlatform: (platform: PlatformKey) => void;
  onSelect: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const list = newestFirst(periods.filter((period) => period.platform === active));
  const name = PLATFORM_BRANDS[active].name;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={cn(segment, "flex-1 bg-background font-medium md:flex-none")}
        aria-label={selected ? `الفترة: ${selected.label}، ${periodRange(selected)}` : "الفترة"}
      >
        <PlatformIcon platform={active} className="size-5 shrink-0 rounded-md md:hidden" />
        {selected ? (
          <>
            <span className="min-w-0 truncate font-semibold">{selected.label}</span>
            <span className="num shrink-0 text-[12px] font-normal text-muted-foreground max-lg:hidden">{periodRange(selected)}</span>
          </>
        ) : (
          <span className="min-w-0 truncate text-muted-foreground">لا توجد فترات لـ{name}</span>
        )}
        <ChevronDown aria-hidden className="ms-auto size-3.5 shrink-0 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent align="start" dir="rtl" className="w-[min(470px,calc(100vw-1.5rem))] overflow-hidden p-0">
        <div role="group" aria-label="المنصة" className="grid grid-cols-3 gap-1.5 p-2.5">
          {PLATFORM_KEYS.map((key) => {
            const saved = periods.filter((period) => period.platform === key).length;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={key === active}
                onClick={() => onChoosePlatform(key)}
                className={cn(
                  "inline-flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-lg border border-border px-2 text-[12.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  key === active ? "border-ink bg-ink font-semibold text-ink-foreground" : "hover:bg-muted",
                )}
              >
                <PlatformIcon platform={key} className="size-4 shrink-0 rounded" />
                <span className="truncate">{PLATFORM_BRANDS[key].name}</span>
                <span className={cn("num text-[11px]", key === active ? "text-ink-muted" : "text-muted-foreground")}>{count(saved)}</span>
              </button>
            );
          })}
        </div>
        {list.length ? (
          <>
            <p className="px-4 pb-1 pt-1.5 text-[11px] text-muted-foreground">فترات {name}</p>
            <ul className="max-h-[min(360px,55vh)] overflow-y-auto">
              {list.map((period) => {
                const on = period.id === selected?.id;
                return (
                  <li key={period.id} className="border-t border-border/60">
                    <button
                      type="button"
                      aria-current={on ? "true" : undefined}
                      onClick={() => {
                        onSelect(period.id);
                        setOpen(false);
                      }}
                      className={cn(
                        "grid w-full grid-cols-[18px_minmax(0,1fr)_auto] items-center gap-2.5 px-4 py-2.5 text-start transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                        on && "bg-secondary/60",
                      )}
                    >
                      {on ? <Check className="size-4 text-primary-text" /> : <span />}
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-semibold">{period.label}</span>
                        <span className="num block text-[11.5px] text-muted-foreground">
                          {dmy(period.period_start)} – {dmy(period.period_end)}
                        </span>
                      </span>
                      <span className="text-end">
                        <span className="num block text-[12.5px] font-semibold">{money(period.summary.grossSales)}</span>
                        <span className="block text-[11px] text-muted-foreground">
                          مبيعات · <span className="num">{count(period.summary.orders)}</span> طلب
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <p className="border-t border-border/60 px-4 py-5 text-center text-[12.5px] text-muted-foreground">لا توجد فترات محفوظة لـ{name} بعد.</p>
        )}
        <div className="flex items-center justify-between gap-3 border-t border-border bg-surface-raised/40 px-4 py-2.5 text-[12.5px]">
          {canUpload ? (
            <Link to="/import" search={{ platform: active }} onClick={() => setOpen(false)} className="inline-flex items-center gap-1.5 font-semibold text-primary-text hover:underline">
              <Upload className="size-3.5" />
              {list.length ? `رفع فترة ${name} جديدة` : "ارفع أول فترة"}
            </Link>
          ) : (
            <span />
          )}
          <Link to="/history" onClick={() => setOpen(false)} className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
            كل الفترات
            <ChevronLeft className="size-3.5" />
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Previous / next period of the same platform. RTL: the right arrow goes back in time. */
export function PeriodSteps({
  selected,
  periods,
  onSelect,
}: {
  selected: StoredPeriod | null;
  periods: StoredPeriod[];
  onSelect: (id: string) => void;
}) {
  if (!selected) return null;
  const list = newestFirst(periods.filter((period) => period.platform === selected.platform));
  const index = list.findIndex((period) => period.id === selected.id);
  const older = index >= 0 ? list[index + 1] : undefined;
  const newer = index > 0 ? list[index - 1] : undefined;
  const step =
    "grid size-7 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-35";
  return (
    <span className="ms-0.5 flex items-center border-s border-border ps-0.5 max-md:hidden">
      <button type="button" className={step} disabled={!older} onClick={() => older && onSelect(older.id)} aria-label={older ? `الفترة السابقة: ${older.label}` : "لا توجد فترة سابقة"} title={older?.label}>
        <ChevronRight className="size-4" />
      </button>
      <button type="button" className={step} disabled={!newer} onClick={() => newer && onSelect(newer.id)} aria-label={newer ? `الفترة التالية: ${newer.label}` : "لا توجد فترة تالية"} title={newer?.label}>
        <ChevronLeft className="size-4" />
      </button>
    </span>
  );
}

export interface JumpPage {
  to: string;
  label: string;
  hint?: string;
  badge?: string;
}

/** Ctrl K / ⌘K: jump to a page or a period by typing. Only navigates; never changes data. */
export function QuickJump({
  pages,
  periods,
  onSelectPeriod,
}: {
  pages: JumpPage[];
  periods: StoredPeriod[];
  onSelectPeriod: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const sorted = useMemo(() => newestFirst(periods), [periods]);
  const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="ابحث عن صفحة أو فترة"
        aria-keyshortcuts="Control+K Meta+K"
        className="flex h-9 w-56 shrink-0 items-center gap-2 rounded-[10px] border border-input bg-card px-2.5 text-[12.5px] text-muted-foreground transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring max-xl:hidden"
      >
        <Search className="size-4 shrink-0" />
        <span className="flex-1 truncate text-start">ابحث عن صفحة أو فترة…</span>
        <kbd dir="ltr" className="rounded border border-border bg-background px-1.5 py-px font-sans text-[10.5px]">
          {mac ? "⌘K" : "Ctrl K"}
        </kbd>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <div dir="rtl">
          <CommandInput placeholder="اكتب اسم صفحة أو فترة…" />
          <CommandList className="max-h-[min(420px,60vh)]">
            <CommandEmpty>لا توجد نتيجة.</CommandEmpty>
            <CommandGroup heading="الصفحات">
              {pages.map((page) => (
                <CommandItem
                  key={page.to}
                  value={`${page.label} ${page.hint ?? ""} ${page.to}`}
                  onSelect={() => {
                    setOpen(false);
                    void navigate({ to: page.to });
                  }}
                  className="gap-2.5"
                >
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-semibold">{page.label}</span>
                    {page.hint ? <span className="ms-2 text-[12px] text-muted-foreground">{page.hint}</span> : null}
                  </span>
                  {page.badge ? <span className="rounded-full bg-destructive-soft px-2 py-0.5 text-[11px] font-semibold text-destructive">{page.badge}</span> : null}
                </CommandItem>
              ))}
            </CommandGroup>
            {sorted.length ? (
              <CommandGroup heading="الفترات">
                {sorted.map((period) => (
                  <CommandItem
                    key={period.id}
                    value={`${period.label} ${PLATFORM_BRANDS[period.platform].name} ${period.id}`}
                    onSelect={() => {
                      setOpen(false);
                      onSelectPeriod(period.id);
                    }}
                    className="gap-2.5"
                  >
                    <PlatformIcon platform={period.platform} className="size-4 shrink-0 rounded" />
                    <span className="min-w-0 flex-1 truncate">
                      {period.label}
                      <span className="num ms-2 text-[12px] text-muted-foreground">{periodRange(period)}</span>
                    </span>
                    <CornerDownLeft className="size-3.5 text-muted-foreground" aria-hidden />
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
          </CommandList>
        </div>
      </CommandDialog>
    </>
  );
}
