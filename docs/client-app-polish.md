# Client app polish implementation plan

**Goal:** Polish مُطابِق, كاشِف, and shared client-app presentation, and fix confirmed non-accounting workflow defects.

**Constraints:** Preserve all financial calculations, sources, mappings, audit generation, authentication, plan gates, and permissions. Keep Tadqeeq's fonts, semantic tokens, Arabic RTL, and existing dependencies. No new claims or marketing copy.

## Implementation
- [x] Separate failed initial period requests from genuinely empty workspaces with `src/lib/period-view-state.ts`, its Bun tests, and shared recovery UI; upload/settings remain available.
- [x] Improve shared page headers, numeric tiles, section controls, focus, and long-text wrapping in `src/components/workspace/PageKit.tsx`.
- [x] Fix shared mobile toolbar wrapping and menu direction in `src/components/AppShell.tsx`; keep route destinations and permission filtering unchanged.
- [x] Polish loading and table/list presentation in `src/routes/_authenticated/invoice-check.tsx` and `src/routes/_authenticated/charges.tsx`, retaining every existing financial expression and source drilldown. Close stale source details after period replacement.
- [ ] Verify focused tests, lint, full Bun tests, dependency audit, and harness typecheck/build signals. Verify signed-in real data, desktop/mobile, keyboard, and source drilldown when account verification allows access.

## Release gate
Do not call this production-ready or deploy it until frozen installation, typecheck, lint, full tests, production build, dependency audit, independent review, and remote CI all pass. This sandbox runs typecheck/build automatically; local checks do not establish remote CI status. No merge or publish in this task.

## Design references
Impeccable Operate/Polish/Hardening drives refinement. Taste-skill's trust-first guidance applies without its landing-page prescriptions. Stripe DESIGN.md is used only for compact hierarchy and tabular figures, retaining Tadqeeq's fonts and palette.

## Verification evidence and outstanding work
- Frozen install passed without dependency changes.
- Focused recovery/selection tests: 10 passed, 0 failed.
- Full suite: 919 passed, 5 failed with server-auth module export errors across import, workspace, and MCP suites. Protected engine/import tests were not edited to bypass failures.
- Changed-file lint: 0 errors; existing Fast Refresh export warning in WorkspaceAccessProvider.
- Harness build log reports build OK after UI edits; this is not proof of remote production CI.
- Dependency audit: no high/critical production advisories; development-tool warnings remain.
- Mechanical design detector: no findings in the initial changed UI scan.
- Desktop (1063×844) and mobile (390×844) signed-in attempts returned to /auth. Client-page real-data, keyboard, and source drilldown verification remain blocked; no authentication bypass attempted.
- Read-only review found branch registry load errors also resemble empty results. That branch-mapping surface was left unchanged because it borders protected branch mappings; obtain explicit boundary approval before proceeding there.
- Remaining app-wide review and PR/remote CI release gate are incomplete. No publish or merge performed.