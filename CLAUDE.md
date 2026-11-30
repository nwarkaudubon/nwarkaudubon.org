# NWAAS website: project context

Rebuild of nwarkaudubon.org (Northwest Arkansas Audubon Society) as a simple, volunteer-maintainable site. Owner/maintainer: Taylor (board member). Audience skews older: large type, AA contrast, 44px tap targets, focus rings, no color-only cues, no JavaScript except the home banner shuffle.

Docs (private, Obsidian vault "Birding", folder `NWAAS/`): *Website Rebuild Plan*, *Tech Stack & Accounts* (the authoritative rules), *Website Migration Inventory*, *Domain Cutover Checklist*. Keep them updated when behavior changes. This repo is **public**, so never put personal contact info, tokens or private details in it.

## Stack and commands

Astro (static) on Netlify (`netlify.toml`, Node 22). Field trips come from Notion at build time. `npm run dev` / `npm run build` / `npm run notion:schema` / `npm run notion:check` / `npm run images:resize`. Env vars (`.env`, and Netlify): `NOTION_TOKEN`, `NOTION_FIELD_TRIPS_DB_ID`, `NOTION_RSVP_DB_ID`. The site is live at nwarkaudubon.org (DNS and hosting on Netlify; domain registered at Pair Domains). Production rebuilds happen automatically when Notion changes: `.github/workflows/notion-rebuild.yml` runs at midnight, 9 AM and 6 PM Arkansas time (cron lists both CDT and CST times; `scripts/check-notion-changes.mjs` skips the wrong one), and calls the Netlify build hook only if Notion was edited since the last build, a trip has ended, or a home page news post aged out (it reads `/build-info.json`, built by `src/pages/build-info.json.ts`). Manual run: Actions tab > Run workflow (optional force). Repo secrets: `NETLIFY_BUILD_HOOK`, `NOTION_TOKEN`. Actions logs are public, so the check prints only timestamps. GitHub pauses scheduled workflows after 60 days without repo activity. Netlify is on the Personal plan (credit-based; production deploys cost credits, branch deploys and previews are free), so still batch commits. The "Powered by Netlify" badge is turned off in Project configuration > General.

## Layout

- `src/pages/`: `index` (home), `field-trips/` (list + `[slug]`), `about/` (About & Join, including Contact), `resources/` (hub; `places-to-bird/`, `conservation/`, books, videos, links, learn-about-birds), `donate`, `privacy`, `archive/`, `404.astro`, `trip-redirects.txt.ts` (build helper).
- `src/content/`: `conservation/`, `archive/` and `news/` Markdown collections (`src/content.config.ts` documents the frontmatter). Archive = retained but not promoted: footer link only, `noindex`.
- `src/lib/notion.ts` (API, trips, leaders, RSVP totals, series schedule), `notion-blocks.ts` (blocks to HTML), `notion-images.ts` (copies images locally).
- `src/data/places.ts`: place-guide PDFs in `public/documents/places-to-bird/`.
- `public/_redirects`: old-site redirects (hand-written); the build appends `/field-trips/t<ID>-*` rules (see `astro.config.mjs`).
- Styles: `src/styles/global.css` (variables in `:root`). Fonts self-hosted: Libre Baskerville (headings), Inter (body).

## News

Markdown posts in `src/content/news/` (copy `_TEMPLATE.md`; the filename is the URL, `/news/<filename>/`). Fields: title, date, summary, featured, draft, image/imageAlt/imageCredit (documented in `src/content.config.ts`). `/news/` lists newest first. The home page shows the newest post plus any `featured: true` post, but **never anything older than 90 days** (`src/lib/news.ts`); drafts show only in `npm run dev` and preview deploys (see Previews below). News is in the main nav, the home page and the footer. Post photos: save in `public/images/news/`, shrink with `npm run images:resize -- public/images/news --size 1600`, and use the `<figure class="photo">` pattern shown in `_TEMPLATE.md` (alt text + caption).

## Previews (drafts and new features)

Work on the `develop` branch; pushing it creates a Netlify **branch deploy** (a separate test site, `develop--<site>.netlify.app`, free: only production deploys cost credits). Merge `develop` into `main` to publish (one production deploy). Netlify sets `CONTEXT` (`production`, `branch-deploy`, `deploy-preview`); `src/lib/env.ts` treats anything but production as a preview: draft news posts are shown, a "Preview" notice bar appears, and pages are `noindex`. **The repo is public, so draft text on any branch is publicly readable on GitHub**; keep anything sensitive out of it.

## Field trip rules (Notion Field Trips database)

- Only Status Announced, Full, Postponed, Canceled, Completed are published. **Announced publishes a trip.** Past = Completed or date passed; Postponed/Canceled disappear after their date.
- URLs: `/field-trips/t<Unique ID>-<name>-<date>/`. The ID is permanent; the rest may change and old links redirect (after the next rebuild).
- **Type** select: blank/`Field trip`, `Event` (no RSVP, leaders, standard text; "Event" badge), `Series` (repeating informal outings: "No RSVP needed", own weather text, schedule table from an inline database in the page body, pattern line like "Each Wednesday, Friday, and Sunday at 7:00 AM."). Inline databases are read only on Series pages.
- RSVPs live in a private database; the build asks Notion for only three columns. Reserved total vs limit gives Full; waitlist counts shown; no personal data is read.
- Leaders: name, bio (page body), optional Photo (files) and eBird profile (url). **Leader email/phone are deliberately never read or published**; the contact route is trips@nwarkaudubon.org.
- Images (page cover, body images, leader photos) are copied locally at build time because Notion image links expire; **upcoming trips only**. Body image captions are the alt text.
- Participants and County columns are ignored on the site.

## Working notes

- Taylor runs git; suggest a commit message after each change. Keep replies concise.
- In the Claude sandbox, `node_modules` are for macOS, so test builds use a scratch copy with its own `npm install` and a mock Notion server (`NOTION_API_BASE=http://localhost:8787/v1`). Files in connected folders can be moved but not deleted; deletions are left as `git rm` commands for Taylor. There is no browser preview, so layout is only verified by inspecting built HTML.
- Prefer small, plain solutions. Avoid anything that needs ongoing manual upkeep.

## Open items

- Board must confirm the board list/roles (About) and review the Privacy draft; four place-guide contacts and the treasurer's details need confirming.
- Mulhollan Blind page has stale text ("Currently (August 2016)", rededication paragraph); "Kenny vs Kelly" Mulhollan name unconfirmed. Link-rot check on old http links.
- Cutover is done (2026-11-29): Netlify DNS, SSL, SPF/DKIM/DMARC, redirects verified. Still to do, see *Domain Cutover Checklist*: email in/out tests, 2FA at Pair Domains, move the field trip email list off Pair if it lives there, then after 2-4 weeks cancel Pair hosting only (confirm the registration, auto-renew and nameservers are unaffected). Repo cleanup: `git rm -r src/pages/contact src/pages/get-involved` (redirect stubs).
- Chimney Swift news post (`chimney-swift-tower-update.md`, dated 2026-12-01) is a draft: publish when ready and confirm its "$5,000 goal" wording.
- Later: membership/donations via Stripe (Phase 2), Notion nonprofit discount, optional sitemap/Search Console, ~120 MB of PDFs in `public/` (consider trimming).
