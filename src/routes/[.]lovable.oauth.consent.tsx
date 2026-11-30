import { createFileRoute, redirect, type ErrorComponentProps } from "@tanstack/react-router";
import { useState } from "react";

import { LogoWordmark } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { loadSupabase } from "@/integrations/supabase/lazy-client";
import { approveAssistantLink } from "@/lib/assistant-link.functions";
import { getEmailCodeStatus } from "@/lib/email-signin.functions";
import { moveSignedInPageToPlatform } from "@/lib/platform-move";
import { consentNeedsSignInStep, EMAIL_CODE_REQUIRED_MESSAGE, MFA_REQUIRED_MESSAGE } from "@/lib/mfa";

type OAuthResult = { data: { redirect_url?: string; redirect_to?: string; client?: { name?: string } } | null; error: { message: string } | null };
type OAuthApi = {
  getAuthorizationDetails: (id: string) => Promise<OAuthResult>;
  approveAuthorization: (id: string) => Promise<OAuthResult>;
  denyAuthorization: (id: string) => Promise<OAuthResult>;
};
const oauth = async () => ((await loadSupabase()).auth as unknown as { oauth: OAuthApi }).oauth;

export const Route = createFileRoute("/.lovable/oauth/consent")({
  ssr: false,
  head: () => ({ meta: [{ title: "ربط تطبيق · تدقيق" }, { name: "robots", content: "noindex" }] }),
  validateSearch: (s: Record<string, unknown>) => ({
    authorization_id: typeof s["authorization_id"] === "string" ? s["authorization_id"] : "",
  }),
  beforeLoad: async ({ search, location }) => {
    if (!search.authorization_id) throw new Error("Missing authorization_id");
    // Approving runs where the session is kept: platform.tadqeeq.app once the platform subdomain is live.
    await moveSignedInPageToPlatform(location.pathname + location.searchStr);
    const supabase = await loadSupabase();
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/auth", search: { next: location.pathname + location.searchStr } });
    // Claude / ChatGPT tokens skip both code checks, so approving one needs the authenticator code (accounts that use
    // it) and, for password sign-ins, the emailed code. If the email-code check fails, approval waits.
    const { data: levels } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    const emailCode = await getEmailCodeStatus().catch(() => null);
    if (consentNeedsSignInStep(levels, emailCode)) throw redirect({ to: "/auth", search: { next: location.pathname + location.searchStr } });
  },
  loader: async ({ location }) => {
    const id = new URLSearchParams(location.search).get("authorization_id")!;
    const { data, error } = await (await oauth()).getAuthorizationDetails(id);
    if (error) throw new Error(error.message);
    const immediate = data?.redirect_url ?? data?.redirect_to;
    if (immediate && !data?.client) throw redirect({ href: immediate });
    return data;
  },
  component: Consent,
  errorComponent: ({ error }: ErrorComponentProps) => (
    <main dir="rtl" className="grid min-h-screen place-items-center p-6 text-sm">تعذّر تحميل طلب الربط: {String(error instanceof Error ? error.message : error)}</main>
  ),
});

function Consent() {
  const details = Route.useLoaderData();
  const { authorization_id } = Route.useSearch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const name = details?.client?.name ?? "تطبيق خارجي";

  async function decide(approve: boolean) {
    setBusy(true);
    if (approve) {
      // The server records the approval only after checking both sign-in codes; without that record the
      // assistant's token is refused (migration 0067).
      try {
        await approveAssistantLink({ data: { authorizationId: authorization_id } });
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : "تعذّر اعتماد الربط.";
        if (message === MFA_REQUIRED_MESSAGE || message === EMAIL_CODE_REQUIRED_MESSAGE) {
          window.location.href = `/auth?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
          return;
        }
        setBusy(false);
        setError(message);
        return;
      }
    }
    const { data, error } = approve
      ? await (await oauth()).approveAuthorization(authorization_id)
      : await (await oauth()).denyAuthorization(authorization_id);
    const target = data?.redirect_url ?? data?.redirect_to;
    if (error || !target) {
      setBusy(false);
      setError(error?.message ?? "لم يُرجع الخادم رابط المتابعة.");
      return;
    }
    window.location.href = target;
  }

  return (
    <main dir="rtl" className="grid min-h-screen place-items-center bg-background px-4">
      <div className="panel w-full max-w-md p-7 text-center">
        <LogoWordmark aria-label="تدقيق" className="mx-auto mb-5 h-9 text-ink" />
        <h1 className="font-display text-xl font-bold">ربط {name} بحسابك في تدقيق</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">سيتمكن {name} من قراءة فترات الفواتير والفروع في مساحة عملك نيابةً عنك.</p>
        <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-xs leading-5 text-muted-foreground">
          وافق فقط إذا بدأت هذا الربط بنفسك من مساعدك الذكي. لا يطلب تدقيق أبداً كلمة مرور حساباتك في تطبيقات التوصيل.
        </p>
        {error ? <p role="alert" className="mt-3 text-sm text-destructive">{error}</p> : null}
        <div className="mt-6 flex gap-3">
          <Button className="flex-1" disabled={busy} onClick={() => decide(true)}>موافقة</Button>
          <Button className="flex-1" variant="outline" disabled={busy} onClick={() => decide(false)}>رفض</Button>
        </div>
      </div>
    </main>
  );
}
