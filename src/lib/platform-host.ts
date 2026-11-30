/**
 * Signed-in pages live on platform.tadqeeq.app; tadqeeq.app keeps the homepage and the public pages, and
 * login.tadqeeq.app signs people in.
 *
 * A signed-in page opened on tadqeeq.app moves to the same page on platform.tadqeeq.app. Supabase keeps the session
 * per origin, so a session still kept on tadqeeq.app (people signed in before the move) is handed over once with
 * the login subdomain's handoff (see login-host) and dropped here. Fixed addresses stay on tadqeeq.app: the Zoho
 * Books and QuickBooks callback (https://tadqeeq.app/integrations forwards to platform), Telegram, cron and MCP.
 */

/** Moves signed-in pages to platform.tadqeeq.app. Turned on when platform.tadqeeq.app was connected (Nov 2026). */
export const PLATFORM_SUBDOMAIN_LIVE = true;

/** The production hosts that keep the homepage and send signed-in pages to platform. Previews and dev stay put. */
const MAIN_HOSTS = ["tadqeeq.app", "www.tadqeeq.app"];

const hostname = (host: string) => host.toLowerCase().split(":")[0] ?? "";

export function isPlatformHost(host: string): boolean {
  return hostname(host).startsWith("platform.");
}

/** tadqeeq.app for tadqeeq.app, www., login. or platform. hosts (the site's own domain, without a subdomain). */
export function baseDomain(host: string): string {
  return hostname(host).replace(/^(www|login|platform)\./, "");
}

/** Whether signed-in pages on this host should move to the platform subdomain. */
export function usesPlatformSubdomain(host: string, live = PLATFORM_SUBDOMAIN_LIVE): boolean {
  return live && MAIN_HOSTS.includes(hostname(host));
}

/** Whether this login host hands sessions to platform.tadqeeq.app (production only, when switched on). */
export function loginHandsToPlatform(loginHost: string, live = PLATFORM_SUBDOMAIN_LIVE): boolean {
  return live && MAIN_HOSTS.includes(baseDomain(loginHost));
}

export function platformOriginFor(host: string): string {
  return `https://platform.${baseDomain(host)}`;
}

/** The homepage's origin for a platform host: platform.tadqeeq.app → https://tadqeeq.app. */
export function mainOriginFor(host: string): string {
  return `https://${baseDomain(host)}`;
}
