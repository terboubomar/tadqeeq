import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, LogOut } from "lucide-react";
import { useEffect } from "react";

import { LogoWordmark } from "@/components/brand/Logo";
import { CompanyProfileGate } from "@/components/CompanyProfileGate";
import { useWorkspaceAccess, WorkspaceAccessProvider } from "@/components/WorkspaceAccessProvider";
import { supabase } from "@/integrations/supabase/client";
import { loadSupabase } from "@/integrations/supabase/lazy-client";
import { isOpsHost } from "@/lib/ops";
import { moveSignedInPageToPlatform } from "@/lib/platform-move";
import { NOINDEX } from "@/lib/seo";
import { startDestination, SUITE_ORDER, SUITES, suiteAccess } from "@/lib/suites";

export const Route = createFileRoute("/start")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    if (isOpsHost(window.location.host)) throw redirect({ to: "/ops" });
    await moveSignedInPageToPlatform(location.href);
    const { data, error } = await (await loadSupabase()).auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  head: () => ({ meta: [NOINDEX, { title: "اختر المنصة · تدقيق" }] }),
  component: () => (
    <WorkspaceAccessProvider>
      <CompanyProfileGate>
        <StartPage />
      </CompanyProfileGate>
    </WorkspaceAccessProvider>
  ),
});

/** After signing in: subscribed clients who can open both platforms pick one; everyone else goes straight in. */
function StartPage() {
  const { context, can } = useWorkspaceAccess();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const destination = startDestination(suiteAccess({ ...context, can }));

  useEffect(() => {
    if (destination) void navigate({ to: destination, replace: true });
  }, [destination, navigate]);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut({ scope: "local" });
    void navigate({ to: "/auth", replace: true });
  }

  if (destination) {
    return <div className="min-h-[100dvh] bg-background" aria-busy="true" />;
  }

  const firstName = context.fullName?.trim().split(/\s+/)[0];

  // Deliberately plain: the company, one question, two choices. Display type follows the app's page titles.
  return (
    <div dir="rtl" className="flex min-h-[100dvh] flex-col bg-background px-4 py-4 sm:px-14 sm:py-7">
      <header className="flex items-center justify-between gap-4">
        <LogoWordmark title="تدقيق" className="h-6 text-ink sm:h-8" />
        <button
          type="button"
          onClick={() => void signOut()}
          aria-label="تسجيل الخروج"
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <LogOut className="size-4" />
          <span className="hidden sm:inline">تسجيل الخروج</span>
        </button>
      </header>

      <main className="mx-auto mt-14 w-full max-w-[560px] sm:my-auto sm:py-10">
        <section aria-labelledby="start-title" className="motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300">
          {context.workspaceName ? <p className="text-[13px] font-medium text-muted-foreground">{context.workspaceName}</p> : null}
          <h1 id="start-title" className="mt-1 font-display text-[23px] font-semibold leading-[1.4] text-ink sm:text-[30px]">
            {firstName ? `أهلاً ${firstName}، ` : "أهلاً، "}من أين تبدأ؟
          </h1>

          <ul className="mt-6 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card sm:mt-7">
            {SUITE_ORDER.map((key) => {
              const suite = SUITES[key];
              return (
                <li key={key}>
                  <Link
                    to={suite.path}
                    className="group flex items-center gap-4 px-4 py-4 transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none sm:px-6 sm:py-5"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-[16px] font-semibold leading-[1.5] text-foreground sm:text-[17px]">{suite.name}</span>
                      <span className="mt-0.5 block text-[12.5px] leading-[1.6] text-muted-foreground sm:text-[13.5px]">{suite.descriptor}</span>
                    </span>
                    <ArrowLeft className="size-[18px] shrink-0 text-muted-foreground transition-[transform,color] duration-200 group-hover:-translate-x-1 group-hover:text-ink" />
                  </Link>
                </li>
              );
            })}
          </ul>

          <p className="mt-3.5 text-[12.5px] text-muted-foreground">تقدر تتنقّل بينهما من أعلى أي صفحة.</p>
        </section>
      </main>
    </div>
  );
}
