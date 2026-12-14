# MEDA's Website v2

Original static site for **MEDA's (Mohamed Eliwa's Digital Agents)**.
Vanilla HTML/CSS/JS, no build step. Live at https://my-website-eliwa.pages.dev/

```
index.html            who-is-mohamed.html   styles.css
script.js             config.js             assets/
```

## v2 (2026-12-15, after Mohamed's review of v1)
- **Minimal**: copy cut ~60%. Vision/mission, capabilities accordion and
  ecosystem sections removed; services are clean cards (title + one line);
  team cards are name + role + one line.
- **Light / dark** toggle (day/night) in the nav, persisted in
  `localStorage`, defaults to `prefers-color-scheme`. Dark is a softer
  deep navy/slate (not near-black); light is warm off-white with navy/gold.
- **Arabic / English** toggle in the nav, persisted, full RTL for Arabic.
  All copy, buttons, form labels/placeholders/options and form messages are
  translated via `data-en` / `data-ar` attributes in the HTML.
  Preview override: `?theme=light|dark&lang=en|ar`.
- **Top buttons** (replacing "Start a project"):
  *Who is Mohamed Eliwa* → `who-is-mohamed.html`,
  *What he does* → `#services`, *Contact Mohamed* → `#contact`.
- **`who-is-mohamed.html`**: personal profile page in the same design
  system — photo hero, journey timeline (engineering → industrial B2B
  sales → marketing/business → founder of MEDA's), expertise chips,
  disabled "Download CV — soon" placeholder, contact CTA.
  Honest content only; no invented dates, companies or years.
- Fonts: Archivo (EN) + IBM Plex Sans Arabic (AR) via Google Fonts,
  with system fallbacks. `prefers-reduced-motion` respected.

## Run locally
Serve the folder: `python3 -m http.server 8000` → http://localhost:8000

## Deploy
- **GitHub** repo `Mahamedeliwa/My_Website_Eliwa` (branch `main`) —
  note: the Muse GitHub App has no write access to this repo; files are
  uploaded via Mohamed's signed-in Chrome.
- **Cloudflare Pages** project `my-website-eliwa`, connected to the repo:
  framework preset **None**, no build command, output directory `/`.
  Every push to `main` deploys automatically.
- Custom domain can be attached later in Pages → Custom domains.

## Supabase (contact-form leads)
Project: **My_Website_Eliwa's Project**. `config.js` holds the public
Project URL + publishable key. The form inserts into `public.leads` via
REST; RLS is enabled with an insert-only policy for `anon`
(`grant insert` only — select/update/delete are denied; verified live:
insert 201, select denied). Form submissions carry `source: meda-website-v2`.
⚠️ Never put the `service_role` / secret key in frontend code or this repo.

## Assets
All imagery is Mohamed's own: MEDA logo, founder portrait, Optimo avatar
(optimized copies in `assets/`). No third-party site assets, partner logos
or testimonials are used. QA screenshots live in `shots/` (v1) and
`shots-v2/` (v2) and are not part of the deploy.
