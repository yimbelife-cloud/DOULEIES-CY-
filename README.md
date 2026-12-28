# DOULEIES CY

Recruitment agency for Cyprus — connecting job seekers from around the world with employers in Cyprus. Always free for job seekers.

## Deployment

- Live: https://lively-hat-a424.youssoufbahguineeyacinediallo.workers.dev/
- Cloudflare Worker: `lively-hat-a424` (Workers Static Assets, see `wrangler.jsonc`)
- Connected to this GitHub repo, production branch `main`. Every push to `main` auto-deploys.
- This is a separate project from YimbeBook.

## Files

- `index.html` — the whole site in English (single file, hash routing)
- `el.html` — the whole site in Greek (Ελληνικά), same forms/endpoints; language switcher EN | ΕΛ in the header
- `og-image.svg` — social share image
- `robots.txt`, `sitemap.xml` — search-engine files, served from the site root
- `wrangler.jsonc`, `.assetsignore` — Cloudflare deployment config (not served)
