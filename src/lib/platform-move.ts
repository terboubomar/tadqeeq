import { redirect } from "@tanstack/react-router";

import { loadSupabase } from "@/integrations/supabase/lazy-client";
import { handoffUrl } from "./login-host";
import { platformOriginFor, usesPlatformSubdomain } from "./platform-host";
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
 * Called first in a signed-in page's beforeLoad. On tadqeeq.app (once the platform subdomain is live) it opens the
 * same page on platform.tadqeeq.app: a session still kept here is handed over with it (and dropped here), otherwise
 * the page simply moves and platform asks for sign-in. Anywhere else it does nothing.
 */
export async function moveSignedInPageToPlatform(href: string): Promise<void> {
  if (typeof window === "undefined" || !usesPlatformSubdomain(window.location.host)) return;
  const origin = platformOriginFor(window.location.host);
  const next = safeNextPath(href) ?? "/start";
  const supabase = await loadSupabase();
  const { data } = await supabase.auth.getSession();
  const session = data.session;
  if (!session) throw redirect({ href: origin + next });
  await forgetBrowserSession(supabase);
  window.location.replace(handoffUrl(origin, { accessToken: session.access_token, refreshToken: session.refresh_token, next }));
  // The browser is leaving; keep the route from rendering this page meanwhile.
  await new Promise<never>(() => undefined);
}
