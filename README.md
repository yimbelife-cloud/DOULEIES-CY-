# DOULEIES CY

Recruitment agency for Cyprus — connecting job seekers from around the world with employers in Cyprus. Always free for job seekers.

## Deployment

- Live: https://lively-hat-a424.youssoufbahguineeyacinediallo.workers.dev/
- Greek: https://lively-hat-a424.youssoufbahguineeyacinediallo.workers.dev/?lang=el
- French: https://lively-hat-a424.youssoufbahguineeyacinediallo.workers.dev/?lang=fr
- Cloudflare Worker: `lively-hat-a424` (Workers Static Assets, see `wrangler.jsonc`)
- Connected to this GitHub repo, production branch `main`. Every push to `main` auto-deploys.
- This is a separate project from YimbeBook.

## Files

- `index.html` — the WHOLE site in ONE file, English + Greek + French. Language toggle EN | ΕΛ | FR switches in place (no reload, form input is kept); `?lang=el` opens Greek, `?lang=fr` opens French, choice is remembered. All Greek translations live in the `I18N_EL` dictionary and French in `I18N_FR` inside `index.html` — edit copy in one place only.
- `el.html` — tiny redirect stub: old Greek links (`el.html#apply` etc.) forward to `/?lang=el#apply`.
- `images/` — 8 illustrative explainer photos (African, Asian and European people in Cyprus), each in `-1600.webp` and `-800.webp` web sizes, used responsively across home, job seekers, companies and prepare pages
- `og-image.svg` — social share image
- `robots.txt`, `sitemap.xml` — search-engine files, served from the site root
- `wrangler.jsonc`, `.assetsignore` — Cloudflare deployment config (not served)

## Agency console automation
Staff console auto-syncs every 60 seconds (manual Refresh + last-synced time + new-item badges), KPI header, Needs-attention queue (stale/duplicate/incomplete/urgent/overdue), smart matching with auto-shortlist top matches, one-click pipeline advance, bulk candidate status, duplicate + profile-completeness flags, WhatsApp/email outreach templates (EN/EL/FR, human sends), search/filter/sort/presets, CSV exports and printable shortlists. Activity feed + status timestamps are kept in private notes/localStorage on the staff device; no new backend tables.
