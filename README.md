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
Staff console auto-syncs every 60 seconds (manual Refresh + last-synced time + new-item badges), KPI header, Needs-attention queue (stale/duplicate/incomplete/urgent/overdue), smart matching with auto-shortlist top matches, one-click pipeline advance, bulk candidate status, duplicate + profile-completeness flags, employer WhatsApp/email templates (EN/EL/FR, human sends; candidates profile+email only), search/filter/sort/presets, CSV exports and printable shortlists. Activity feed + status timestamps are kept in private notes/localStorage on the staff device; no new backend tables.

## Stage messages (agency console)
Every candidate stage (Received / Under review / Shortlisted / Interview stage / Placed / Not a fit) and employer stage (Received / In progress / Candidates sent / Filled / Closed) has its matching message in English, Greek and French, personalized with first name, reference, role/sector and the agency WhatsApp number. Changing a stage (dropdown, Advance, bulk apply, auto-shortlist) saves the status, writes the message into the candidate/company message field, and posts to the profile; candidates then get only a selection-email prompt when Shortlisted/Placed (never WhatsApp), while companies may get a WhatsApp/email notification prompt — one tap on **Send now** opens mail/WhatsApp prefilled, the human presses send there. Bulk changes queue messages one by one. The auto-open behaviour can be turned off in Agency settings → Stage messages; the **Send stage message** button on each card always works. A website cannot silently send WhatsApp/email alone: for true automatic sending, set `CONFIG.messagingEndpoint` in `index.html` to a backend URL (e.g. a Supabase Edge Function using the WhatsApp Business Platform API and/or an email service such as Resend); stage changes then POST `{channel,to,name,stage,language,message,reference}` to it and the console shows "Sent automatically." Never put API keys in the page.

### Correction: profile inbox is the main channel
Stage messages show **inside the candidate's DOULEIES CY profile**, not primarily on WhatsApp/email. On every stage change the matching message is appended to the candidate's profile timeline (JSON entries `{stage, at, text, lang}` in the existing candidate-visible `candidate_admin.message_to_candidate` field — no schema change; same pattern for companies in `reply_to_company`). The staff card shows "✓ Message posted to profile · time" plus full message history. Candidates are contacted only via their profile and email (email only when selected, never WhatsApp); companies may receive an optional WhatsApp/email notification. The settings toggle controls those prompts only. Candidates open **My profile** (`#profile`, linked from Job seekers, footer and the apply success screen) and enter reference + email. Because RLS blocks anonymous reads and candidates have no account, that check must run server-side: deploy `supabase/functions/candidate-profile` (`supabase functions deploy candidate-profile --no-verify-jwt`), then set `CONFIG.candidateProfileEndpoint` to its URL. Until then the profile page honestly says access is being activated, while messages keep accumulating in the timeline. Optional future table: `supabase/migrations/20261228_candidate_messages.sql`.

### Email rule: only when the candidate is selected
Profile messages post automatically at **every** stage. **Email is used only when the candidate is selected** — stage **Shortlisted** (selected for an employer) and **Placed** (final selection). No emails for Received, Under review, Interview or Not a fit; candidates never receive WhatsApp messages from the agency. The selection email is synchronized with the website: identical stage message as posted in the candidate profile, same reference, and a profile deep link (`?ref=DCY-XXXXXXXX#profile`, reference prefilled, email still required to open). The candidate email comes from their application record — the single source of truth; staff can correct it on the candidate card ("Email synced with profile"), and profile access + selection emails then use the updated address. Today the email is prepared one-tap (mailto); with `CONFIG.messagingEndpoint` set it auto-sends. Both events are logged: "Profile message posted + selection email prepared".

### Reference code: candidates must not lose it
The reference code is the candidate's profile key (with the email they applied with; no separate account/password). It is now impossible to miss (EN/EL/FR): a gold warning notice before submitting the apply form; on the apply success screen the code is shown big in a highlighted gold box with "Save this reference code now — screenshot it", a Copy button and an Open-my-profile button (reference + email prefilled); the Received stage profile message repeats the warning (future messages only); the profile page explains reference + application email and how to recover a lost code via the Contact page from the application email; the Job seekers page step 1 and FAQ ("What is my reference code and why must I keep it?") explain it too.
