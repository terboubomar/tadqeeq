import { describe, expect, test } from "bun:test";

import {
  appOriginFor,
  emailInToken,
  handoffUrl,
  isLoginHost,
  isPlatformHost,
  loginOriginFor,
  loginUrl,
  parseHandoff,
  platformOriginFor,
  requestHost,
  safeState,
  usesLoginSubdomain,
  usesPlatformSubdomain,
} from "./login-host";

const token = (payload: Record<string, unknown>) =>
  `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify(payload)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_")}.c2lnbmF0dXJl`;
const STATE = "6f1c2a9e-1b2c-4d5e-8f90-123456789abc";

describe("login subdomain", () => {
  test("only the production app forwards /auth, and only when switched on", () => {
    expect(usesLoginSubdomain("tadqeeq.app", true)).toBe(true);
    expect(usesLoginSubdomain("www.tadqeeq.app", true)).toBe(true);
    expect(usesLoginSubdomain("platform.tadqeeq.app", true)).toBe(true);
    expect(usesLoginSubdomain("tadqeeq.app", false)).toBe(false);
    expect(usesLoginSubdomain("platform.tadqeeq.app", false)).toBe(false);
    for (const host of ["login.tadqeeq.app", "ops.tadqeeq.app", "localhost:4173", "id-preview--x.lovable.app"]) {
      expect(usesLoginSubdomain(host, true)).toBe(false);
    }
  });

  test("only the production marketing hosts forward core product routes to platform.tadqeeq.app", () => {
    expect(usesPlatformSubdomain("tadqeeq.app", true)).toBe(true);
    expect(usesPlatformSubdomain("www.tadqeeq.app", true)).toBe(true);
    expect(usesPlatformSubdomain("tadqeeq.app", false)).toBe(false);
    for (const host of ["platform.tadqeeq.app", "login.tadqeeq.app", "ops.tadqeeq.app", "localhost:4173", "id-preview--x.lovable.app"]) {
      expect(usesPlatformSubdomain(host, true)).toBe(false);
    }
  });

  test("hosts map between marketing, login, and platform subdomains", () => {
    expect(isLoginHost("login.tadqeeq.app")).toBe(true);
    expect(isLoginHost("tadqeeq.app")).toBe(false);
    expect(isPlatformHost("platform.tadqeeq.app")).toBe(true);
    expect(isPlatformHost("tadqeeq.app")).toBe(false);
    expect(loginOriginFor("www.tadqeeq.app")).toBe("https://login.tadqeeq.app");
    expect(loginOriginFor("platform.tadqeeq.app")).toBe("https://login.tadqeeq.app");
    expect(appOriginFor("login.tadqeeq.app")).toBe("https://tadqeeq.app");
    expect(appOriginFor("login.localhost:4173", "http:")).toBe("http://localhost:4173");
    expect(platformOriginFor("login.tadqeeq.app", "https:", true)).toBe("https://platform.tadqeeq.app");
    expect(platformOriginFor("tadqeeq.app", "https:", true)).toBe("https://platform.tadqeeq.app");
    expect(platformOriginFor("www.tadqeeq.app", "https:", true)).toBe("https://platform.tadqeeq.app");
    expect(platformOriginFor("login.tadqeeq.app", "https:", false)).toBe("https://tadqeeq.app");
    expect(platformOriginFor("login.localhost:4173", "http:", true)).toBe("http://localhost:4173");
  });

  test("the login address keeps the tab, the return path and the state", () => {
    expect(loginUrl("tadqeeq.app", { mode: "signup", next: "/import?x=1", state: STATE })).toBe(
      `https://login.tadqeeq.app/auth?mode=signup&next=%2Fimport%3Fx%3D1&state=${STATE}`,
    );
    expect(loginUrl("tadqeeq.app", {})).toBe("https://login.tadqeeq.app/auth");
  });
});

describe("handoff", () => {
  const at = token({ email: "owner@example.com", sub: "u" });

  test("round-trips through the fragment, under names the Supabase client does not read", () => {
    const url = handoffUrl("https://tadqeeq.app", { accessToken: at, refreshToken: "r3fresh-token", next: "/trends", state: STATE });
    expect(url.startsWith("https://tadqeeq.app/auth-handoff#")).toBe(true);
    expect(url).not.toContain("access_token");
    expect(parseHandoff(new URL(url).hash)).toEqual({ accessToken: at, refreshToken: "r3fresh-token", next: "/trends", state: STATE });
  });

  test("refuses malformed tokens and drops an unsafe next or state", () => {
    expect(parseHandoff("#at=nope&rt=r3fresh-token")).toBeNull();
    expect(parseHandoff(`#at=${at}`)).toBeNull();
    expect(parseHandoff(`#at=${at}&rt=r3fresh-token&next=https://evil.example&state=bad`)).toEqual({ accessToken: at, refreshToken: "r3fresh-token" });
    expect(safeState("x")).toBeUndefined();
    expect(safeState(STATE)).toBe(STATE);
  });

  test("reads the email for the confirm step", () => {
    expect(emailInToken(at)).toBe("owner@example.com");
    expect(emailInToken("a.b.c")).toBeNull();
  });
});

describe("requestHost", () => {
  test("prefers the forwarded host the proxy sends", () => {
    const r = new Request("https://worker.internal/robots.txt", { headers: { host: "worker.internal", "x-forwarded-host": "platform.tadqeeq.app" } });
    expect(requestHost(r)).toBe("platform.tadqeeq.app");
  });
  test("takes the first forwarded host in a list", () => {
    const r = new Request("https://worker.internal/robots.txt", { headers: { "x-forwarded-host": "platform.tadqeeq.app, proxy.internal" } });
    expect(requestHost(r)).toBe("platform.tadqeeq.app");
  });
  test("falls back to Host, then the URL", () => {
    expect(requestHost(new Request("https://x/robots.txt", { headers: { host: "tadqeeq.app" } }))).toBe("tadqeeq.app");
    expect(requestHost(new Request("https://tadqeeq.app/robots.txt"))).toBe("tadqeeq.app");
  });
});
