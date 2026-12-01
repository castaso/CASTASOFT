# AGENTS.md

## What this is
- Static marketing site (CASTASOFT / CAST|SOFT). No build step, no `package.json`, no tests, lint, formatter, or CI. Plain HTML + inline CSS/JS.
- Entry points: `index.html`, `book_a_session.html`, shared `i18n.js`, `assets/`. `js/`, `css/`, `content/`, `functions/api/` are empty.
- Cloudflare Pages project `castasoft`; root `wrangler.toml` sets `pages_build_output_dir = "."`. Served on multiple hostnames (e.g. castasoft.zaleavelle.com, castasoft.yukreasi.id). Self-referential canonical / OG / JSON-LD are rewritten at runtime to `location.origin`; don't hardcode one domain.

## Commands
- None defined. No test suite. Verify by serving the repo root with any static server and loading the pages. Deployment (Cloudflare Pages + Worker) is external; no repo script runs it.

## Booking backend (`worker/`, separate Cloudflare Worker)
- `worker/worker.js`; config `worker/wrangler.toml`. NOT part of the Pages build; `functions/api/` is empty.
- Worker `castasoft-bookings`. KV binding `BOOKINGS_KV`. Vars `ALLOWED_ORIGINS`, `GOOGLE_CLIENT_ID`, `ADMIN_EMAILS`. KV keys: `bookings`, `holidays`, `session:<token>`.
- Endpoints: `GET/POST /bookings`, `DELETE /bookings/:id` (admin), `GET/POST /holidays`, `DELETE /holidays/:date` (admin), `POST /admin/login`, `POST /admin/logout`, `GET /admin/me`.
- `POST /bookings` -> `409` `SLOT_TAKEN` when `date`+`start` already booked. Admin = Google ID-token verified against `GOOGLE_CLIENT_ID`, email in `ADMIN_EMAILS`, 24h Bearer session. `DELETE`/`POST /holidays` admin-only. Holidays are `YYYY-MM-DD`.
- `book_a_session.html`: `window.CASTASOFT_API.baseUrl` (default `https://api.castasoft.yukreasi.id`), `window.CASTASOFT_GOOGLE_CLIENT_ID`. No API base -> localStorage `castasoft_bookings` / `castasoft_holidays`.
- Telegram booking notifications are sent **server-side by the worker** on `POST /bookings`. Secrets `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` (not committed; no client-side token); optional no-op if unset. Requires the worker; not sent in localStorage-only mode.

## i18n (must preserve)
- Shared `i18n.js`, `<script src="i18n.js">` before `</body>`. `window.__I18N` with `en`, `id`, `ja`.
- **English is source of truth: add English key first, then translate `id` + `ja`.** Default `_lang='id'`. Persisted `localStorage['__lang']`. `window.__setLang()`. Fallback to `en`, then key. `html lang` set to en/id/ja.
- `data-i18n="key"` -> `textContent`; `data-i18n-attr="attr"` -> sets that attribute instead. Applied by `applyI18N()` on load. Text inserted as text, not HTML.
- Single shared keyspace across both pages; keys are `section:name`. Some keys are already defined twice in one object literal - last wins; don't reuse keys with different text. `window.__setCookieLang` hook; `index.html` also keeps `COOKIE_I18N` (`_ckLang`, default `id`) for cookie-banner strings.
- `GATES.md` records the completed i18n task; open item: verify Japanese rendering on `book_a_session.html`.

## Gotchas
- Tracked files with spaces in names (Google site verification): `google55654b601380df29 ct.ws.html`, `google55654b601380df29 for xo.je.html`. Quote paths.
- `.gitignore` ignores `.wrangler/`, `.herenow/`, `vercel-upload/`, `spectup.com.html`. `.wrangler/` exists locally.
- No formatter/linter; match each file's existing single-file style. Don't commit secrets. `GOOGLE_CLIENT_ID`, `ADMIN_EMAILS`, `BOOKINGS_KV` id are config, not secrets, but are already visible in the repo.
