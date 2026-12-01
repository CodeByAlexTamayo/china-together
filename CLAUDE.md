# China Trip Dashboard

Shared planning dashboard for Alex (AT, red `#861211`) and Nico (NL, black `#0E2931`), China trip 16–30 April 2027.

## Read first
- **`BRIEF.md`**: the full build spec (v0.4+). It is the source of truth for sections, colours, voting/Match logic, budget rules and completion checks.
- **`mockup.html`**: a static visual mockup Alex approved for **structure and layout**.
- **`interface visualization/Nano Banana Pro … _4.png`**: the **target look** (watercolour landscape behind milky glass panels, painted map, dragon, blue line-work budget, teal wash).
- `Color palette/`, `Pictures inspiration/`, `Dashboards inpiration/`: references.

## Decisions so far
- Route: Beijing → Xi'an → Chengdu → Shanghai (editable). Budget €3,000 total, EUR.
- Each place card has two votes (AT, NL). Both = 1 → **Match**: the whole card is highlighted, the place goes into the Kalender (or the "To schedule" tray) and a dot appears on the map.
- Images are **generated as separate layers** (see BRIEF 3.2c), not drawn as one flat image. Use the ElevenLabs MCP if it offers image generation. Otherwise write prompts so Alex can generate them in Nano Banana / Seedream. Use SVG placeholders until the images exist.
- Static site (HTML/CSS/JS), saved in `localStorage` for now. Hosting and shared sync come later (Phase 2).
- Labels keep Alex's language mix (Kalender, vuelos/hoteles/comida/extras/actividades/colchón).

## Current state (1 Dec 2026)
- **Site built:** `index.html` + `css/style.css` + `js/store.js` (the one data module, localStorage key `china2027.data.v1`) + `js/china.js` (simplified lon/lat China outline) + `js/app.js` (all 5 sections).
- **Images:** ElevenLabs `creative_generate_image` works. 13 layers were generated with Seedream 5.5 (flow "China Dashboard – image layers"), the paper background was keyed out to real alpha, and they are saved as `assets/*.webp`. If a file is missing, the SVG placeholder in the same spot shows instead.
- **Preview:** `.claude/launch.json` → `python -m http.server 8427`. Opening `index.html` directly also works.
- **Hosted:** public repo https://github.com/CodeByAlexTamayo/china-together, served by GitHub Pages from `main` (root) at https://codebyalextamayo.github.io/china-together/. Push to `main` = deploy (~1 min). Commit author for this repo: `Alex <363709112+CodeByAlexTamayo@users.noreply.github.com>` (local git config only). GitHub CLI: `C:\Program Files\GitHub CLI\gh.exe`.
- **Public repo:** never commit the reference folders (they're in `.gitignore`), real bookings, passport/ID details or prices from private confirmations.

- **Sync (Phase 2, built, waiting for Supabase keys):** `js/config.js` (empty = this-device-only), `js/sync.js` (e-mail link sign-in, one `plans` row with a version number, compare-and-set saves, realtime, offline cache), `js/merge.js` (three-way merge by record id and field). Setup: `supabase/SETUP.md` + `supabase/setup.sql` (members allowlist with RLS; the real e-mails live only in the database, never in the repo). Tested against a mocked Supabase client; not yet against the real project.

## Next steps
1. Alex creates the Supabase project (supabase/SETUP.md) and sends Project URL + anon key → put them in `js/config.js`, push, test sign-in live.
2. Alex reviews the look; swap any layer by replacing its `.webp` file (same name).
3. Optional: a higher-detail China outline (Natural Earth) in `js/china.js`.
