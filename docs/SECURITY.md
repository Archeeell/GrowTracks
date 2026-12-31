# Security

Owner: Security role. Decision: D-015. Severity: **Critical** and **High** block merge and phase exit; **Medium** is fixed in the next phase; **Low** goes to the backlog.

## Assets and threats

| Asset | Main threats |
|---|---|
| User accounts and sessions | OAuth flow attacks (CSRF, code interception), session theft, account takeover via identity merging |
| User data (worlds, trackers) | IDOR (reading or changing another user's data), quota abuse |
| Push subscriptions | Leaked endpoints used to spam or track users |
| Catalog integrity | Non-admin edits, admin account compromise |
| Free-tier budget | Request floods, write amplification, cost-exhaustion denial of service |

## Baseline requirements

| ID | Requirement |
|---|---|
| S-01 | OAuth authorization code flow with PKCE, a signed `state`, exact redirect URI match. Scopes minimal: Discord `identify`; Google `openid profile`. |
| S-02 | Session token: 256-bit random; only its SHA-256 is stored; cookie `__Host-` prefixed, `HttpOnly; Secure; SameSite=Lax; Path=/`. Logout and account deletion revoke server-side. |
| S-03 | Mutating requests check `Origin` (or `Sec-Fetch-Site`) and require a JSON `Content-Type`. |
| S-04 | Every data query is scoped by `user_id`. Cross-user access returns `not_found`. |
| S-05 | All input validated by contract schemas at the edge; unknown fields rejected. |
| S-06 | Quotas enforced in the service layer (50 worlds, 300 trackers per user). |
| S-07 | Rate limiting without KV (O-006), chosen and documented by Architect and Security in Phase 2. |
| S-08 | Response headers: strict CSP (`default-src 'self'`, no inline script), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` minimal, `frame-ancestors 'none'`. |
| S-09 | Secrets only in Cloudflare secrets and `.dev.vars`. Secret scanning in CI. No secrets in logs, URLs, or error bodies. |
| S-10 | Admin: identified only by `ADMIN_OAUTH_IDS`; every admin endpoint re-checks; no admin signup path. |
| S-11 | Push: VAPID private key is a secret; endpoint, `p256dh`, and `auth` are never logged; subscription endpoints must be `https`; dead subscriptions are removed. Push payloads carry counts and world names only. |
| S-12 | Dependencies: lockfile committed, exact versions, `pnpm audit` in CI fails on High or Critical; new dependencies reviewed for maintenance and license. |
| S-13 | Logging records IDs and outcomes, not tokens or personal data. |
| S-14 | Account deletion removes all user data (verified by test). |
| S-15 | No analytics or third-party scripts. Fonts and assets are self-hosted. |

## Headers implementation plan (S-08)

Added during **T0.6** (`docs/reviews/T0.6-security.md`). No CORS headers (`Access-Control-Allow-Origin`) are ever set (same-origin only per `docs/API-CONTRACT.md`).

- **API responses (`/api/v1/*`, `/auth/*`, and error responses)** — applied via a single Hono middleware in `apps/api` (Phase 2):
  - `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: no-referrer`
  - `Cache-Control: no-store` (for `/auth/*`, `/me`, `/push/*`, `/admin/*`, and user-scoped responses)
  - `Cross-Origin-Resource-Policy: same-origin`
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains` (production HTTPS only; omit on `http://localhost`)
- **PWA shell, HTML, and static assets (`apps/web`)** — applied via `apps/web/public/_headers` (Cloudflare Workers Static Assets) or Worker response wrapper (Phase 3):
  - `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https://cdn.discordapp.com https://lh3.googleusercontent.com; font-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'` (drop the avatar origins if OAuth avatars are not rendered directly; never add `'unsafe-inline'` to `script-src`)
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()`
  - `Cross-Origin-Opener-Policy: same-origin`
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains` (production HTTPS only)
  - Service worker `/sw.js`: `Cache-Control: no-cache` so updates revalidate reliably.
- **Verification:** Add automated header checks in `tests/security/` against a running local/staging build for `/`, `/sw.js`, `/api/v1/health`, and a 401/404 JSON response (Phase 3/6). Note: `_headers` applies only to static assets (`apps/web`), never to Worker-generated API responses (`apps/api` uses the Hono middleware above). During Phase 2/3, verify `form-action 'self'` works cleanly with `/auth/{provider}/start` (if ever triggered via `<form>` rather than `<a href>` `GET`) and confirm `style-src 'self'` with `vite-plugin-pwa` / React (avoid inline `style` attributes).

## Review cadence

- **Each phase end:** Security reviews the phase diff against this table and the abuse cases below. Findings go to `docs/reviews/` with severity.
- **Before release (Phase 6):** full audit, every row S-01 to S-15 marked PASS or FAIL with evidence.

## Abuse cases to attempt

1. Replay a callback with a stale or foreign `state`.
2. Read, edit, and delete another user's world and tracker by ID.
3. Forge a cross-site POST from another origin.
4. Create the 51st world and the 301st tracker; race two requests at the limit.
5. Call every `/admin` route as a normal user and signed out.
6. Harvest repeatedly and concurrently; confirm a provider starts exactly one new cycle.
7. Submit oversized, negative, fractional, and future-dated numbers.
8. Register a push endpoint pointing at an internal or non-https address.
9. Flood the API and confirm the free-tier budget holds.
10. Delete an account and confirm nothing remains.
