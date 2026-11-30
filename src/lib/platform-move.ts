import { redirect } from "@tanstack/react-router";

import { loadSupabase } from "@/integrations/supabase/lazy-client";
import { handoffUrl, isLoginHost, platformOriginFor, usesPlatformSubdomain } from "./login-host";
import { safeNextPath } from "./redirects";

type SupabaseClient = Awaited<ReturnType<typeof loadSupabase>>;

/**
 * Stops refreshing this origin's copy of the session and removes it, after it was handed to another origin. Only one
 * origin then keeps (and refreshes) the session, so a refresh on one side never invalidates the other's token.
 */
export async function forgetBrowserSession(supabase: SupabaseClient): Promise<void> {
  await supabase.auth.stopAutoRefresh();
  const storageKey = (supabase.auth as unknown as { storageKey?: string }).storageKey ?? "";
  try {
    for (const key of Object.keys(localStorage)) if (storageKey && key.startsWith(storageKey)) localStorage.removeItem(key);
  } catch {
    // Storage blocked: nothing kept here to clear.
  }
}

/**
 * Called first in a signed-in page's beforeLoad. Signed-in pages run on platform.tadqeeq.app (see login-host): on
 * login.tadqeeq.app or tadqeeq.app this opens the same page there. A session still kept on tadqeeq.app (people signed
 * in before the move) goes with it through the login handoff and is dropped here, so nobody signs in again. Anywhere
 * else (platform itself, previews, local dev) it does nothing.
 */
export async function moveSignedInPageToPlatform(href: string): Promise<void> {
  if (typeof window === "undefined") return;
  const host = window.location.host;
  const onLogin = isLoginHost(host);
  if (!onLogin && !usesPlatformSubdomain(host)) return;
  const origin = platformOriginFor(host, window.location.protocol);
  const next = safeNextPath(href) ?? "/start";
  if (onLogin) throw redirect({ href: origin + next });
  const supabase = await loadSupabase();
  const { data } = await supabase.auth.getSession();
  const session = data.session;
  if (!session) throw redirect({ href: origin + next });
  await forgetBrowserSession(supabase);
  window.location.replace(handoffUrl(origin, { accessToken: session.access_token, refreshToken: session.refresh_token, next }));
  // The browser is leaving; keep the route from rendering this page meanwhile.
  await new Promise<never>(() => undefined);
}
