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

## v3 — Three-platform structure (local, not yet deployed)
- `index.html` — **Start Page**: "One human. Two doors." Gate 01 → Interactive CV
  (`who-is-mohamed.html`, founder photo), Gate 02 → Interactive Environment
  (`environment.html`, Optimo). Below: compact "What he does" (`#does`, the six
  minimal service cards — nav "What he does" points here) + Contact form (Supabase).
- `who-is-mohamed.html` — **Interactive CV**: hero + honest stats (9 years,
  6 pipelines), Journey stations (engineering / industrial B2B sales / marketing &
  personal business / founder MEDA's), 3 dashed company slots awaiting Mohamed's
  real data, 6 pipeline cards, "What he builds now". Every station/pipeline/slot
  opens a side **drawer** (logo slot, brief, photo slots, data note); closes via
  Esc / backdrop / ✕; RTL-aware (opens from inline-end). Drawer content lives in
  the `DRAWER` dict in `script.js` (EN+AR).
- `environment.html` — **Interactive Environment** wall skeleton: 6 work-slot
  cards, each structured as Preview / Details / Attachments, "Wall opening soon".
- **Hidden environment (structure only)**: pressing the MEDA's logo 4 times
  (nav or footer, any page) opens a popup: private entrance, sign-in being
  prepared. No fake auth, no password fields. Single logo click still navigates
  home after a short delay.
- Arabic font: **Cairo** (Google Fonts). EN/AR + light/dark persist as in v2.
- QA screenshots in `shots-v3/`. Data still needed from Mohamed: companies
  (name/logo/role/period/photos), university + graduation year, CV PDF,
  first wall posts (preview/details/attachments).

## v4 Interactive CV (2026-12-15, local — not yet published)
`who-is-mohamed.html` rebuilt as seven screens: cylinder hero (3s rotation),
Mohamed as text with real numbers, companies as market territories
(Europa Solar, SR-Group, Makkawy, Agayeb, SE Digital Agency, MEDA's),
projects, courses + education, skills constellation (click re-centers the
field), contact with real details + CV PDF download
(`assets/Mahamed_Eliwa_Sales_Engineer.pdf`).
Core mechanic: selection = coordinates — a clicked node expands via
clip-path from its exact rect into a full-screen environment (450ms),
background steps back; back/Esc reverses and returns focus.
Content strictly from Mohamed's CV PDF; logos/photos and a few numbers
remain question slots. New CSS/JS scoped under `.cvx` / `body.cvx`;
index/environment untouched. QA screenshots in `shots-v4/`.
