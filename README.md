# MEDA's Website v1 — Preview Build

Original static site for **MEDA's (Mohamed Eliwa's Digital Agents)**.
Vanilla HTML/CSS/JS, no build step, no external libraries.

```
index.html   styles.css   script.js   config.js   assets/
```

## Run locally
Open `index.html` in a browser, or serve the folder:
`python3 -m http.server 8000` → http://localhost:8000

## Deploy (after Mohamed's review & approval)
1. **GitHub** — push this folder's contents to the repo
   `Mahamedeliwa/My_Website_Eliwa` (branch `main`).
2. **Cloudflare Pages** — Create project → Connect to Git → select the repo.
   - Framework preset: **None**
   - Build command: *(empty)*
   - Build output directory: `/` (root)
   - Every push to `main` then deploys automatically.
3. Custom domain can be attached later in Pages → Custom domains.

## Supabase (contact-form leads)
Project: **My_Website_Eliwa's Project**. The form inserts into a `leads`
table via REST using only the public publishable/anon key.

1. In Supabase SQL editor, create the table + insert-only policy:
   ```sql
   create table public.leads (
     id bigint generated always as identity primary key,
     created_at timestamptz not null default now(),
     name text not null,
     email text not null,
     company text,
     interest text,
     message text not null,
     source text
   );
   alter table public.leads enable row level security;
   create policy "anon can insert leads"
     on public.leads for insert to anon with check (true);
   -- No select/update/delete policy for anon: leads stay private.
   ```
2. Project Settings → API: copy **Project URL** and the
   **publishable / anon key** into `config.js`.
3. ⚠️ Never put the `service_role` key in frontend code or in this repo.

Until `config.js` is filled, the form runs in review mode and sends nothing.

## Assets
All imagery is Mohamed's own: MEDA logo, founder portrait, Optimo avatar
(optimized copies in `assets/`). No third-party site assets, partner logos
or testimonials are used.
