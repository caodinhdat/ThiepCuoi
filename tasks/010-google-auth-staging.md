# V10 – tài khoản Google và staging backend
25/12/2026
## Source hoàn thành (staging private)
- Google OAuth code + PKCE S256, signed Lax state cookie TTL 600s, replay-protected D1 state, fixed HTTPS token/UserInfo endpoints, no redirects followed, bounded response and timeout; only verified Gmail/Workspace accounts in exact allowlist, 20 creators cap. Google sub unique, no stored token/email, no merging legacy account by email. Existing owner session HttpOnly Strict 8h, explicit same-site continuation if redirect withholds cookie, logout clears session. Production session revocation/recovery/retention still required. Google account recovery via provider, not proprietary reset email.
- Migration 0005, legacy access-code pilot remains. Selection of template and local transfer pointer restored after OAuth via validated same-tab sessionStorage, 15 minute expiry, no personal fields in OAuth URL/state.
- Build-only staging configuration generator: distinct thiepcuoi-staging and D1; phase locked route/pilot off, Access phase route only after explicit protection, active only after manual verified Access plus required config/secrets. preview disabled, no logs/raw codes, no remote R2 and media disabled, no paid resources. CI checks added.
- Setup details: [STAGING-V10](../docs/STAGING-V10.md).
## Verification
- Typecheck and 54/54 Vitest; 3/3 Node staging configuration tests; build; compiled Worker and native Workerd integration; offline HTML export. Staging-specific compiled Workerd D1 integration with *isolated* Google and Turnstile stub services: two owner subjects, callback separate cookies, state replay blocked, same Google relogin sees same record, tenant separation, independent guest RSVP reflected in owner's DB, unpublish, logout.
- Found and fixed real Workerd incompatibility with redirect:error fetch (without additional flag). Use redirect:manual and reject non-2xx; tests include malicious provider redirect rejected.
- Wrangler dry-run locked and active with fictional config passed, all 5 D1 migrations applied via Wrangler --local only. No cloud credentials sent; no deploy to account.
- Chromium cookie script prepared; Playwright executable absent, browser Google/Access real redirect and iPhone/Zalo remain unverified. Do not claim cross-device remote passed.
## Blockers to live staging
GitHub private no authentication in this cloud computer; Cloudflare Wrangler unauthenticated. Owner needs workers.dev label, repo access through connected authenticated laptop or owner push from bundle, D1 staging and Cloudflare Access + Turnstile, Google test client and secrets set directly in Cloudflare (no secret in chat). Keep prior Sites V9 private UI preview as-is; no fake Google session or mislabeled staging. No live customer signup/public deploy.
