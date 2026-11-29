import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronDown, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";

import { NAV_ICONS } from "@/lib/nav-icons";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useId } from "react";

/**
 * The app's page building blocks (the platform redesign): page header with breadcrumb, action bar, number tiles,
 * list + detail layout, an ink-topped detail panel and collapsible sections. Drawn in the app's cream / ink / gold
 * tokens; red, amber and green are for statuses only.
 */

export interface Crumb {
  label: string;
  to?: string;
}

/** Breadcrumb, H1, subtitle and an optional end slot (counts, badges). */
export function PageHeader({
  crumbs,
  title,
  subtitle,
  aside,
}: {
  crumbs?: Crumb[];
  title: ReactNode;
  subtitle?: ReactNode;
  aside?: ReactNode;
}) {
  // The same icon as this page's sidebar entry, so the page you land on matches what you clicked.
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const Icon = NAV_ICONS[pathname];
  return (
    <header className="space-y-2">
      {crumbs?.length ? (
        <nav aria-label="مسار الصفحة" className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-muted-foreground">
          {crumbs.map((crumb, index) => (
            <span key={crumb.label} className="flex items-center gap-1.5">
              {index > 0 ? <span aria-hidden="true">›</span> : null}
              {crumb.to ? (
                <Link to={crumb.to} className="rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {crumb.label}
                </Link>
              ) : (
                <span aria-current={index === crumbs.length - 1 ? "page" : undefined} className={index === crumbs.length - 1 ? "text-foreground" : undefined}>{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>
      ) : null}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          {Icon ? (
            <span aria-hidden="true" className="mt-1 grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary-text">
              <Icon strokeWidth={1.75} className="size-5" />
            </span>
          ) : null}
          <div className="min-w-0">
            <h1 className="break-words font-display text-[1.5rem] font-bold leading-[1.5]">{title}</h1>
            {subtitle ? <div className="mt-1 break-words text-[13px] leading-6 text-muted-foreground">{subtitle}</div> : null}
          </div>
        </div>
        {aside}
      </div>
    </header>
  );
}

/** White rounded bar holding a page's commands, view switches and filters; wraps on small screens. */
export function ActionBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      role="toolbar"
      aria-label="الإجراءات"
      data-noprint
      className={cn("flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-card p-1.5", className)}
    >
      {children}
    </div>
  );
}

/** A thin divider between groups in an ActionBar. */
export function ActionDivider() {
  return <span aria-hidden="true" className="mx-1 hidden h-6 w-px bg-border sm:block" />;
}

type TileTone = "plain" | "gold" | "danger" | "success";

const tileTone: Record<TileTone, { box: string; label: string; value: string }> = {
  plain: { box: "border-border bg-card", label: "text-muted-foreground", value: "text-foreground" },
  gold: { box: "border-primary bg-primary", label: "text-primary-foreground/80", value: "text-primary-foreground" },
  danger: { box: "border-destructive/25 bg-destructive-soft", label: "text-destructive/85", value: "text-destructive" },
  success: { box: "border-success/25 bg-success-soft", label: "text-success/85", value: "text-success" },
};

export interface NumberTile {
  label: string;
  value: string;
  hint?: string;
  tone?: TileTone;
  icon?: LucideIcon;
  to?: string;
}

/** Row of number tiles; a tile with `to` is a link to the list behind the number. */
export function NumberTiles({ items, className }: { items: NumberTile[]; className?: string }) {
  return (
    <section className={cn("grid gap-3 grid-cols-2 sm:[grid-template-columns:repeat(auto-fit,minmax(180px,1fr))]", className)}>
      {items.map((item) => {
        const tone = tileTone[item.tone ?? "plain"];
        const body = (
          <>
            <span className={cn("flex items-start justify-between gap-2 text-[12.5px] leading-5", tone.label)}>
              {item.label}
              {item.icon ? <item.icon className="size-4 shrink-0 opacity-80" /> : null}
            </span>
            <span className={cn("num block break-words text-right text-[16px] font-semibold leading-7 sm:text-[22px] sm:leading-8", tone.value)}>{item.value}</span>
            {item.hint ? <span className={cn("block text-[11.5px] leading-5", tone.label)}>{item.hint}</span> : null}
          </>
        );
        const classes = cn("flex min-h-[92px] min-w-0 flex-col justify-between gap-1 rounded-xl border p-3 sm:min-h-[104px] sm:p-3.5", tone.box);
        return item.to ? (
          <Link key={item.label} to={item.to} className={cn(classes, "transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transform-none motion-reduce:transition-none")}>
            {body}
          </Link>
        ) : (
          <div key={item.label} className={classes}>
            {body}
          </div>
        );
      })}
    </section>
  );
}

/** Detail card with an ink header: an eyebrow line, a title and a headline amount. */
export function DetailPanel({
  eyebrow,
  title,
  value,
  children,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  value?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("overflow-hidden rounded-2xl border border-border bg-card", className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 bg-ink px-4 py-3 text-ink-foreground">
        <div className="min-w-0 space-y-0.5">
          {eyebrow ? <p className="text-[12px] text-ink-muted">{eyebrow}</p> : null}
          <h2 className="font-display text-[15px] font-bold leading-7">{title}</h2>
        </div>
        {value ? <p className="num text-[22px] font-semibold leading-8 text-primary">{value}</p> : null}
      </div>
      {children ? <div className="space-y-3 p-4">{children}</div> : null}
    </section>
  );
}

/** Collapsible card section; the summary stays visible in the header when it is closed. */
export function Section({
  title,
  summary,
  defaultOpen = true,
  children,
}: {
  title: string;
  summary?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <Button
        variant="ghost"
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((value) => !value)}
        className="flex h-auto w-full flex-wrap justify-start gap-2.5 whitespace-normal rounded-none px-4 py-3.5 text-start sm:px-5"
      >
        <ChevronDown aria-hidden="true" className={cn("size-4 shrink-0 text-primary-text transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none", !open && "rotate-90")} />
        <span className="min-w-0 flex-1 break-words font-display text-[15px] font-bold">{title}</span>
        {summary ? <span className="ms-auto max-w-full break-words text-[12.5px] font-normal text-muted-foreground">{summary}</span> : null}
      </Button>
      <div id={contentId} hidden={!open} className={open ? "border-t border-border/70" : undefined}>{open ? children : null}</div>
    </section>
  );
}
