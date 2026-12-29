# AGENTS.md

## What this is
- CASTASOFT / CAST|SOFT marketing site. `/` is a Next.js app (static export, `output: 'export'`) in `src/`; `booklet.html` and `book_a_session.html` are plain static HTML at the repo root, with shared `i18n.js` and `assets/`. `js/`, `css/`, `content/`, `functions/api/` are empty.
- Entry points: Next.js app (`src/app/page.tsx`, `src/app/layout.tsx`, components in `src/components/`, shaders/libs in `src/lib/`, `src/shaders/`), `booklet.html`, `book_a_session.html`, shared `i18n.js`, `assets/`.
- Cloudflare Pages project `castasoft`; root `wrangler.toml` sets `pages_build_output_dir = "out"`. Pages build command must be `npm ci && npm run build`. Served on multiple hostnames (e.g. castasoft.zaleavelle.com, castasoft.yukreasi.id). Self-referential canonical / OG / JSON-LD are rewritten at runtime to `location.origin`; don't hardcode one domain.
- `npm run build` = `next build` (writes `out/`) + `postbuild` (`scripts/copy-static.mjs`, copies root `assets/`, `i18n.js`, `booklet.html`, `book_a_session.html` into `out/`). Don't move those root files into `public/` — the copy script is what publishes them.

## Commands
- `npm run dev` (next dev on :3000), `npm run build` (static export to `out/` + copy root static files), `npm run start` (not useful with `output: 'export'`), `npm run lint`.
- No test suite. Verify by running `npm run build` and serving `out/` with any static server, or `npm run dev` for the Next.js page. Deployment (Cloudflare Pages + Worker) is external; no repo script runs it.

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
- Single shared keyspace across both HTML pages; keys are `section:name`. Some keys are already defined twice in one object literal - last wins; don't reuse keys with different text. `window.__setCookieLang` hook; `booklet.html` (formerly `index.html`) also keeps `COOKIE_I18N` (`_ckLang`, default `id`) for cookie-banner strings.
- `GATES.md` records the completed i18n task; open item: verify Japanese rendering on `book_a_session.html`.

## Gotchas
- Tracked files with spaces in names (Google site verification): `google55654b601380df29 ct.ws.html`, `google55654b601380df29 for xo.je.html`. Quote paths.
- `.gitignore` ignores `.wrangler/`, `.herenow/`, `vercel-upload/`, `spectup.com.html`, `node_modules/`, `.next/`, `out/`, `*.tsbuildinfo`, `.unlazy-hook-state.json`. `.wrangler/` exists locally.
- No formatter; match each file's existing style. Don't commit secrets. `GOOGLE_CLIENT_ID`, `ADMIN_EMAILS`, `BOOKINGS_KV` id are config, not secrets, but are already visible in the repo.
