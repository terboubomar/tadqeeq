import { describe, expect, test } from "bun:test";

import { baseDomain, isPlatformHost, loginHandsToPlatform, mainOriginFor, platformOriginFor, usesPlatformSubdomain } from "./platform-host";

describe("platform subdomain", () => {
  test("only the production main domain moves signed-in pages, and only when switched on", () => {
    expect(usesPlatformSubdomain("tadqeeq.app", true)).toBe(true);
    expect(usesPlatformSubdomain("www.tadqeeq.app", true)).toBe(true);
    expect(usesPlatformSubdomain("tadqeeq.app", false)).toBe(false);
    for (const host of ["platform.tadqeeq.app", "login.tadqeeq.app", "ops.tadqeeq.app", "localhost:4173", "id-preview--x.lovable.app"]) {
      expect(usesPlatformSubdomain(host, true)).toBe(false);
    }
  });

  test("hosts map between the main domain, the login subdomain and the platform", () => {
    expect(isPlatformHost("platform.tadqeeq.app")).toBe(true);
    expect(isPlatformHost("tadqeeq.app")).toBe(false);
    expect(baseDomain("www.tadqeeq.app")).toBe("tadqeeq.app");
    expect(baseDomain("login.tadqeeq.app:443")).toBe("tadqeeq.app");
    expect(platformOriginFor("www.tadqeeq.app")).toBe("https://platform.tadqeeq.app");
    expect(mainOriginFor("platform.tadqeeq.app")).toBe("https://tadqeeq.app");
  });

  test("the login subdomain hands to platform only in production and when switched on", () => {
    expect(loginHandsToPlatform("login.tadqeeq.app", true)).toBe(true);
    expect(loginHandsToPlatform("login.tadqeeq.app", false)).toBe(false);
    expect(loginHandsToPlatform("login.localhost:4173", true)).toBe(false);
  });
});
