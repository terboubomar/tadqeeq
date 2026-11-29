import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function PeriodLoadError() {
  const client = useQueryClient();
  const fetching = useIsFetching({ queryKey: ["periods"] }) > 0;
  return (
    <section role="alert" className="mx-auto flex max-w-lg flex-col items-center gap-3 py-12 text-center">
      <AlertTriangle aria-hidden="true" className="size-7 text-warning" />
      <h1 className="font-display text-lg font-bold">تعذّر تحميل الفترات</h1>
      <p className="max-w-sm text-sm leading-6 text-muted-foreground">لم نتمكن من جلب البيانات. تحقق من الاتصال ثم أعد المحاولة.</p>
      <Button variant="outline" disabled={fetching} onClick={() => void client.invalidateQueries({ queryKey: ["periods"] })}>
        <RefreshCw aria-hidden="true" className="size-4" />
        إعادة المحاولة
      </Button>
    </section>
  );
}

export function PeriodPageSkeleton() {
  return (
    <div role="status" aria-label="جارٍ تحميل الفترة" aria-busy="true" className="space-y-5">
      <div aria-hidden="true" className="space-y-3">
        <Skeleton className="h-4 w-40 motion-reduce:animate-none" />
        <Skeleton className="h-8 w-48 motion-reduce:animate-none" />
        <Skeleton className="h-4 w-64 max-w-full motion-reduce:animate-none" />
      </div>
      <div aria-hidden="true" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-28 motion-reduce:animate-none" />)}
      </div>
      <div aria-hidden="true" className="space-y-4 rounded-xl border border-border bg-card p-5">
        <Skeleton className="h-5 w-32 motion-reduce:animate-none" />
        {Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-10 w-full motion-reduce:animate-none" />)}
      </div>
    </div>
  );
}