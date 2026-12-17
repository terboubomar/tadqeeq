<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->
- Password sign-ins require a per-session 6-digit email code (email_signin_codes + private.email_code_satisfied, checked in server-auth and the _authenticated gate); why: second step without an authenticator app.
- Sign-in and sign-up live on login.tadqeeq.app and signed-in core products live on platform.tadqeeq.app; /auth forwards to login.tadqeeq.app, the session hands off to platform.tadqeeq.app/auth-handoff, and core product routes on tadqeeq.app forward to platform.tadqeeq.app (src/lib/login-host.ts, LOGIN_SUBDOMAIN_LIVE, PLATFORM_SUBDOMAIN_LIVE); why: separate marketing, login, and platform hosts cleanly.

## Project operating rules

Tadqeeq is a production-critical product. It is not an MVP. Preserve existing behavior, compatibility, data integrity, and operational stability in every change.

- Never merge into `main` until the complete CI/CD quality gate has passed. At minimum, run the frozen dependency install, typecheck, lint, full test suite, production build, and dependency audit, then verify the remote CI/CD checks are successful. Never skip, weaken, bypass, or disable a required check.
- Never modify the deterministic accounting engine or anything that can affect its behavior. This includes platform parsers, accounting calculations, reconciliation logic, financial formulas, rates, tolerances, mappings, engine types, audit-result generation, engine fixtures, golden outputs, and engine-related migrations or integrations. If a requested task may touch this boundary, stop and ask the user before making any change.
- Implement only what the user explicitly requests. Do not improvise features, behavior, architecture, copy, workflows, refactors, dependency upgrades, cleanup, formatting sweeps, or adjacent fixes.
- Keep every change narrowly scoped and preserve unrelated code. Do not use a task as permission for opportunistic changes.
- Do not claim that work is ready to merge or deploy without evidence from the required checks.
- Follow the user's stated rules and acceptance criteria exactly. When requirements are ambiguous or conflict with these rules, stop and ask rather than guessing.

- Do not use Lovable credits: make every change in this repository and ship it through a pull request, never by prompting Lovable's AI or asking the user to; why: the user does not want to spend Lovable credits.

## Design work

- For any UI or visual design task, use the `taste-skill` skill (`.claude/skills/taste-skill`) for layout, hierarchy, states, motion and mobile behaviour.
- For typography (type scale, weights, line height, letter spacing, numeric figures, heading hierarchy), use the `design-md-library` skill (`.claude/skills/design-md-library`) and say which reference was used.
- The 21st.dev MCP (`.mcp.json`, key in the `API_KEY_21ST` env var, never in the repo) is for finding component ideas; rewrite what it returns in Tadqeeq's tokens, fonts and RTL, and ask before adding any package it suggests.
- Both are guidance inside these rules: keep Tadqeeq's own fonts, colour tokens and Arabic RTL layout, change only what the user asked for, and add no new UI or font libraries unless the user asks.
- Homepage workflow and product-journey presentation stays independent of product definitions and accounting logic; why: visual revisions must preserve product destinations and financial behavior.

## Workflow skills

- The superpowers skills in `.claude/skills` (brainstorming, writing-plans, test-driven-development, systematic-debugging, verification-before-completion, code-review and branch skills; source in `.claude/skills/SUPERPOWERS-SOURCE.md`) are guidance inside these rules: changes still reach `main` only through a pull request after the full CI gate, never by a local merge, and the accounting-engine and scope rules above still apply.

## Market consultant

- Before product, pricing, positioning, sales or roadmap decisions, consult the `consultant` skill (`.claude/skills/consultant`), which starts by checking the latest Saudi delivery-aggregator news; why: Tadqeeq's decisions follow the Saudi market.

## Stack and runtime

- Serve same-origin sitemap URLs on the explicitly supported published Lovable host while preserving the custom-domain sitemap and canonical defaults; why: Search Console submissions must cover the verified origin without changing marketing canonicals.

- All installed skills (`.agents/skills`, `.claude/skills`, and Lovable skills) must operate within Tadqeeq's exact stack: TanStack Start v1 (React 19, SSR) targeting Cloudflare Workers (`workerd`), Tailwind CSS v4 (`src/styles.css` OKLCH tokens, no `tailwind.config.js`), shadcn/ui, TypeScript (strict), and Bun.
- Use `bun` for package management and `bun test` for running tests (never `npm`, `yarn`, `pnpm`, or `vitest`); why: lockfile and test runner are Bun-native.
- Keep server code `workerd`-compatible: app-internal server logic uses `createServerFn` in `src/lib/*.functions.ts` delegating to `src/lib/*.server.ts`; external webhooks, cron, and public callbacks live under `src/routes/api/public/*`. Never use Supabase Edge Functions or Node-only APIs in SSR/server bundles.
- Database migrations live in `drizzle/migrations/NNNN_*.sql` with `meta/_journal.json`, a SHA-256 entry in `meta/checksums.json`, and a PGlite test; never edit an already-applied migration — fix forward.
- Preserve Arabic-first RTL layout (`dir="rtl"`), Gregorian `DD/MM/YYYY` Latin-digit dates, «ر.س» currency, `.num` LTR tabular figures, and Tadqeeq's font stack (`IBM Plex Sans Arabic`, `Noto Kufi Arabic`, `IBM Plex Mono`). Never hardcode raw hex colors or generic Tailwind color utilities in components.

## Accounting integrations

- Supported accounting integrations (Zoho Books, QuickBooks, Qoyod, Daftra, Odoo) live in `src/lib/integrations/` (`connections.functions.ts`, `connections.server.ts`, per-provider `*.ts` / `*.server.ts`).
- OAuth flows (Zoho Books, QuickBooks) must use signed state and the exact redirect URI `https://tadqeeq.app/integrations`.
- All integration credentials and tokens must be sealed at rest with AES-256-GCM via `src/lib/integrations/secret-box.server.ts` (`INTEGRATIONS_ENCRYPTION_KEY`); never store plaintext tokens, log credentials, or expose secrets to client bundles.
- Shared financial figures (platform cost %, sales ex-VAT, platform charges) must come from `src/lib/reporting-metrics.ts` and `src/lib/platform-cost-map.ts`; never recompute money or accounting formulas in UI components or integration mappers without explicit owner approval.

## Security and access control

- Every public database table must have RLS enabled with explicit policies; client roles hold no `TRUNCATE`, `REFERENCES`, or `TRIGGER` privileges, and `anon` may only read `subscription_plans`.
- Every authenticated server function must start with `requireServerUser` or `requireWorkspacePermission` (`src/lib/server-auth.server.ts`) and enforce `assertBranchAccess` for branch-restricted users; never trust client-supplied workspace or branch IDs.
- Privileged admin clients bypass RLS and must only be imported dynamically inside server handlers after verifying the caller's role through user-scoped queries.
- Public routes under `src/routes/api/public/*` bypass site auth and must verify every caller inside the handler (e.g., Telegram webhook secret header, `LOVABLE_CRON_SECRET`, or short-lived signed evidence download tokens).
- Ops routes (`/ops`) require `ops_staff` and `aal2`; AI/MCP OAuth clients require approved links (`assistant_link_approvals`) and inherit the user's exact workspace and branch permissions.
- Telegram branch evidence links are written only by the privileged webhook handler; media is stored by reference only and streamed on demand after workspace and branch authorization.
- Never commit secrets or `.env` values to the repository, and never leak client restaurant names, figures, or invoice data into searches, logs, or public content.
- Keep period-request presentation states in the browser-safe period-view-state helper and shared workspace feedback components; why: failed requests must not masquerade as empty workspaces or alter financial data.
- Keep invoice-check's financial summary, ledger/details tabs, and flat disclosures local to that route; why: presentation refinements must not change other products or financial expressions.
