# ShikboLab — Security Report

Date: 2026-11-28. Scope: everything in this repository, plus the live site's response headers.

> **Status: NOT ready for production with real student or payment data.**
> The browser-side and database-kit controls below are in place and tested. The live login
> backend (Google Apps Script) has **not** been hardened yet: its current source isn't in this
> repository (see §4, items C1–C4). No website is 100% secure. This report lists what was done,
> what was verified, and what is still open.

## Architecture (what actually exists)

| Part | Technology | Where security can be enforced |
|---|---|---|
| Website (74 pages) | Static HTML/JS on GitHub Pages | Browser only (CSP, escaping). GitHub Pages can't set custom HTTP headers |
| Live accounts, login, payments | Google Apps Script Web App + Google Sheet (`CLOUD_URL` in `js/demo-saas.js`) | **Server**: this is the real security boundary |
| Admin panel | `admin.html` + `js/admin-*.js` | UI only. Server actions are gated by `ADMIN_TOKEN` in Apps Script |
| Future backend | Supabase kit in `backend/*.sql` (not connected yet) | Postgres RLS + Supabase Auth |

There are no npm/pip dependencies. The only third-party resources are Google Fonts and YouTube (nocookie) embeds.

---

## 1. Implemented security features

### Browser / website
| Control | Files | Notes |
|---|---|---|
| **Content-Security-Policy on all 75 pages**, hash-based: no `'unsafe-inline'` for scripts, `script-src-attr 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `upgrade-insecure-requests`, `connect-src` limited to Apps Script + Supabase | every `*.html`, `tools/security-headers.js` | Delivered as `<meta>` because GitHub Pages can't send headers. Each inline `<script>` is allowed by its SHA-256 hash, so injected scripts can't run even if an escaping bug slips through |
| **Referrer-Policy** `strict-origin-when-cross-origin` | every `*.html` | |
| **Clickjacking guard** (hides the page if framed by another site) | `js/frame-guard.js` in `admin.html`, `account.html`, `plans.html` | JS fallback, since `frame-ancestors` doesn't work in `<meta>` |
| **Stored-XSS fixes**: unescaped plan name in admin payment requests and in the customer's payment history; unescaped class value in the admin student list (now forced to an integer 0–12) | `admin.html`, `account.html`, `js/admin-people.js` | Found by the runtime test in §2. A customer could previously plant HTML that ran in the admin's browser and stole the admin token |
| Header config ready for a host that supports it (HSTS, `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `nosniff`, Permissions-Policy, `no-store` on admin/account) | `deploy/_headers` | Works on Cloudflare Pages / Netlify, not GitHub Pages |
| Existing safeguards kept: `noindex` on admin, service_role key detector in `js/backend-adapter.js`, `textContent` rendering for announcements and lessons, link allow-listing in lessons | — | Reviewed, no changes needed |

### Secret management
| Control | Files |
|---|---|
| `.gitignore`: `.env*`, keys, `backups/`, admin backup JSON files (`shikbolab-backup*`, `shikbolab-before-restore*`), `*.dump` | `.gitignore` |
| `.env.example` with placeholders only, explaining which values are public (Supabase URL, anon key) and which must live only in Apps Script Script Properties / Supabase secrets | `.env.example` |
| Repository and full git history scanned for JWTs, service_role keys, API keys, hard-coded tokens and passwords: **none found** | — |

### Database kit (Supabase): new file `backend/04_hardening.sql`
| Control | How it's enforced |
|---|---|
| **MFA required for all staff permissions** | `has_perm()` and `teacher_sees()` return false unless the JWT has `aal = 'aal2'` (Supabase TOTP). A staff password alone gives no staff access (default deny) |
| RBAC | Roles `super_admin`, `admin`, `teacher`, `editor`, `student`; permissions table; every admin RPC re-checks permissions on the server via `require_perm()` |
| Permission-failure logging | Denied admin RPCs emit `permission_denied action=… user=… role=…` to the Postgres log |
| Rate limits (per user) | Payment requests: at most 5 per hour and 3 pending. Events: 60 per minute per user, global daily cap for anonymous events. Event timestamps are server-set |
| Audit | Role-permission and teacher-class changes are now audited too. Audit log stays append-only |
| Least privilege | Trigger/helper functions can't be called by `anon`/`authenticated`. Future tables and functions get no grants by default |
| Already in 01–03 (verified by tests) | RLS on every table, column-level grants (users can't change `role`/`suspended`), payments writable only via `SECURITY DEFINER` functions, duplicate TrxID blocked |

### Documentation
- `docs/BACKUP-RECOVERY.md`: daily automatic Sheet backup to a private Drive folder, weekly off-site copy, Supabase PITR/`pg_dump`, recovery steps (data loss, token compromise, JSON restore), monthly restore test.
- `backend/SETUP-BN.md`: run order now includes `04_hardening.sql`, MFA setup, and how to run the test suite.

---

## 2. Security tests performed

| # | Test | Method |
|---|---|---|
| T1 | CSP doesn't break the site | Served the site locally and loaded all 74 pages + `deploy/404.html` in Chromium, collecting CSP violations. Negative control: a test page with an un-hashed inline script **was** blocked and reported, proving the check works |
| T2 | CSP hashes stay in sync | `node tools/security-headers.js --check` |
| T3 | Stored XSS in the admin panel | Mocked the cloud API **inside the page** (no request reached the live server) and returned two accounts with HTML payloads in every field: email, name, school, members, class, plan, TrxID, price, payer number, bands, seats, subjects, payments. Opened all 25 admin menus plus account details and counted injected elements |
| T4 | Clickjacking | Framed `admin.html` from a different origin |
| T5 | Database access policies, role permissions, MFA, rate limits, SQL injection | `tools/rls-test.mjs`: 48 checks against `01`–`04` in real PostgreSQL (PGlite), with Supabase-style `anon`/`authenticated` roles and `auth.uid()`/`auth.jwt()`. Supabase's permissive default grants were simulated so the revokes are actually exercised |
| T6 | Tests really detect regressions | Re-ran T5 **without** `04_hardening.sql` |
| T7 | Secrets exposure | `git log --all -p` and working-tree grep for JWTs, `service_role`, `sk_live`, `api_key=`, `secret=`, password literals, `ADMIN_TOKEN =` |
| T8 | Live security headers | `curl -I` on `https://rsraju6734.github.io/shikbolab/science_lab/` |
| T9 | Dependency audit | Looked for `package.json`, lockfiles, CDN scripts |

## 3. Test results

| # | Result |
|---|---|
| T1 | **0 CSP violations** on 75 pages. Chapters render and run. One pre-existing JS error on the homepage, unrelated to security (see §7) |
| T2 | Pass (75 pages, 0 out of date) |
| T3 | Before fixes: payloads rendered as HTML in `ov`, `ac` (plan name) and `stu` (class). **After fixes: 0 injected elements across all 25 menus**, and a real class value (9) still displays correctly |
| T4 | Pass: the framed admin page renders blank |
| T5 | **48 passed, 0 failed.** Includes: students can't change role or suspension, read others' profiles or payments, insert payments, self-approve, pay for others, or extend their own subscription. Staff without MFA see only themselves and can't confirm payments or change roles. Teachers see only their grade range. Admins without `payments.manage`/`plans.manage` are refused. Audit log can't be updated or deleted, even by the owner. SQL-injection strings are stored as plain text and tables stay intact. RLS is on for every public table |
| T6 | 8 tests fail without `04_hardening.sql` (MFA, rate limit), as expected |
| T7 | No secrets found in the repo or its history. The Apps Script URL and bKash/Nagad/WhatsApp numbers are public by design |
| T8 | Live site sends `Strict-Transport-Security` (GitHub). It does **not** send `X-Content-Type-Options`, `X-Frame-Options` or a header CSP (GitHub Pages limitation; the meta CSP now covers scripts) |
| T9 | No package manager, so there's nothing to `npm audit`. No CDN JavaScript. Fonts from Google only |

Not tested: the live Apps Script backend (source not available, and I won't send test traffic to production); `account.html` under XSS payloads at runtime (it syncs with the live server on load; the fix was verified by code review); Safari/Firefox (Chromium only).

---

## 4. Remaining vulnerabilities

### Critical: fix before taking real student data or money
| ID | Issue | Why it matters | Fix |
|---|---|---|---|
| **C1** | Customer passwords: the browser sends unsalted `SHA-256("sl\|"+password)` and the Sheet stores and compares that value directly | The stored value works as the password (pass-the-hash). A leaked Sheet means instant login as anyone, and fast unsalted hashes are cheap to crack | Server-side: salted PBKDF2/HMAC over the received value with a pepper from Script Properties, upgrading old rows on next successful login. Planned in the Apps Script hardening |
| **C2** | Admin login is client-side: a local hash in `localStorage`, and "admin mode" is just `localStorage.sl_admin_until > now` | Anyone can open the admin UI with dev tools. Server data is protected **only** by `ADMIN_TOKEN` | Server-issued, expiring admin session after token + TOTP (MFA) check; UI gated on that session |
| **C3** | `ADMIN_TOKEN` is long-lived, sent with every request, kept in `localStorage`, with no MFA, lockout or rate limit (as far as the available source shows) | A single XSS or a shared computer leaks permanent admin access | Move to Script Properties, add lockout + rate limit (CacheService), short-lived sessions, rotate the token |
| **C4** | Deployed Apps Script source isn't in the repo. The older `Desktop\Code.gs` returns raw exception text to clients and has no rate limiting on login/signup/reset | Can't verify server validation, error handling or brute-force protection | Put the current deployed `Code.gs` under version control (without secrets) and harden it |

### High
| ID | Issue | Fix |
|---|---|---|
| H1 | Premium "lock" is front-end only. Chapter HTML is public on GitHub | Serve premium content from the backend after an access check (needs Supabase or Apps Script) |
| H2 | Payments are manual (TrxID). No gateway verification | Gateway with server-side verification/webhook; until then, admin checks every TrxID against the bKash/Nagad statement |
| H3 | No `X-Frame-Options`/`frame-ancestors` header (GitHub Pages). JS guard only | Host on Cloudflare Pages / Netlify with `deploy/_headers`, or put Cloudflare in front |
| H4 | `style-src 'unsafe-inline'` | Needed by the current inline styles. Low risk (no script execution), but allows CSS-based data tricks |

### Medium / low
- M1: Admin JSON backups contain personal data and are downloaded to the admin's computer. Protect them as described in `docs/BACKUP-RECOVERY.md`.
- M2: The SHA-256 fallback in `SL.hash()` uses a weak djb2 hash if `crypto.subtle` is missing (only on non-HTTPS). The site is HTTPS-only, so this is unreachable in production.
- M3: Supabase kit not yet connected, so its controls don't protect the live site yet.
- M4: No CSRF tokens. Requests are JSON `POST`s carrying credentials in the body (no cookies), so classic CSRF doesn't apply. Revisit if cookie sessions are added.

---

## 5. Required production environment settings

**Google Apps Script → Project Settings → Script Properties**
| Key | Value |
|---|---|
| `ADMIN_TOKEN` | 32+ random characters. **Rotate now**: the current one has been typed into browsers and saved in `localStorage` |
| `ADMIN_TOTP_SECRET` | Base32 secret for Google Authenticator (generated during the Apps Script hardening) |
| `PASSWORD_PEPPER` | 32+ random characters, set once, never changed |
| `BACKUP_FOLDER_ID` | ID of a private Drive folder for daily backups |

Apps Script deployment: *Execute as: Me*, *Who has access: Anyone* (required for the website); the Sheet itself shared with **no one**.

**Supabase (when connected)**: Auth → enable email confirmation, leaked-password protection, TOTP MFA, rate limits on defaults or stricter; JWT expiry ≤ 1 hour; only the anon key in `js/backend-config.js`; service_role key only in Edge Function secrets.

**Hosting**: GitHub Pages → Settings → Pages → *Enforce HTTPS* on. For full headers move to Cloudflare Pages/Netlify and keep `deploy/_headers` at the site root.

## 6. Manual configuration steps
1. **Send me the deployed `Code.gs`** (copy it from script.google.com into this folder as `backend/apps-script/Code.gs` and replace any real token with `CHANGE_ME`). C1–C4 depend on it.
2. Rotate `ADMIN_TOKEN` and move it into Script Properties (§5).
3. Turn on 2-Step Verification for the Google account that owns the Apps Script and Sheet.
4. Set up the daily backup trigger and a private backup folder (`docs/BACKUP-RECOVERY.md`).
5. After any edit to an inline `<script>` in a page, run `node tools/security-headers.js`. Otherwise the browser will block that script. CI-style check: `node tools/security-headers.js --check`.
6. Before running SQL in Supabase, run `tools/rls-test.mjs` and require 0 failures (`backend/SETUP-BN.md`, step 6).
7. Copy `deploy/404.html` to the repo root as before (now with CSP).

## 7. Known limitations
- GitHub Pages can't send custom HTTP headers, so CSP is meta-based, and `frame-ancestors`, `X-Frame-Options`, `X-Content-Type-Options` and Permissions-Policy can't be set there.
- Anything in the browser (prices, plan limits, "admin mode", premium flags) can be changed by the user. Only the server decides what's real.
- IP-based rate limiting isn't possible in Postgres RLS or in Apps Script (Apps Script doesn't expose client IPs). Limits are per account/email; Cloudflare in front would add IP limits.
- The Supabase tests use PGlite with stubbed `auth.uid()`/`auth.jwt()`, not a real Supabase project. Run a short manual check in Supabase after setup.
- Pre-existing bug, not security: the homepage throws `Cannot read properties of undefined (reading 'c')` (`index.html` line ~370) because `js/chapters.js` has 5 chapters with `subject:'ict'` and the homepage `SUBJ` map has no `ict` entry, so the chapter marquee and the content below it don't render. It's the same before and after these changes.
