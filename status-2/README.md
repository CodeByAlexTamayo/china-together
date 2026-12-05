# Status 2: minimal watercolour, phone first

Side by side: open `/compare.html` (desktop 1440 × 900 and phone 390 × 844 at the same time).

## What changed (route & itinerary, Dec 2026)
- Route: Cologne → Beijing (17–21 Apr) → Xi'an (21–24) → Chengdu (24–27, with a Chongqing day trip) → Shanghai (27–30) → Cologne.
- A full 15-day example itinerary with trains, hotels, activities and food, plus cost estimates per item.
- Budget: the €3,000 is for everything on the ground. A cost can be marked "outside the budget" (the international flights): it shows on its own line and is not counted.
- An untouched example plan refreshes itself when the example changes (`SAMPLE_REV` in `js/store.js`).
- Scripts and styles carry `?v=` in `index.html`: raise it on each publish so phones don't keep old code.
- **Real bookings never go into this repo.** The real flights live in `private/china-plan-private.json` (git-ignored). Load it on each device with Data (⋯) → Import.

## What changed (places & consistency pass, Dec 2026)
- Places: travel-magazine photo covers for all 7 sample places (`assets/thumb-*.webp`, Seedream 5.5), cards in the same design as the city cards (centred uppercase name, frosted chips, red ring for a Match, no ticket notches).
- One colour per type everywhere: flight blue, hotel purple, activity red, food orange, extras grey (Kalender, planning, budget and places).
- The old watercolour washes behind the section titles are gone, so every section opens with the same plain kicker + title.
- Images carry a version number (`ASSET_V` in `js/app.js`): raise it when you replace a picture so browsers load the new one.

## What changed (cover & photo pass, Dec 2026)
- Order: cover, route map, Kalender + planning, cities, budget, places, to-dos.
- Cover: a new ink painting that is clearly China (Great Wall, Guilin karst peaks, river, two walkers). Big centred "CHINA" in Manrope 200 with wide spacing; the letters blur in one by one, then the 中国 seal, dates and route fade up.
- Motion (`js/motion.js`): fine ink threads drift across the cover and bend away from the mouse or finger; sections rise in as you scroll. Everything stays still with "reduce motion".
- Cities: photo covers (Temple of Heaven, Xi'an city wall, panda, the Bund) in the style of a travel magazine, name at the bottom, and the Google Maps code (plus code + coordinates) on every card.
- Kalender: white day cells; each kind of event has its own colour and line icon (flight, train, hotel, activity, restaurant, extra).
- Places: photo-cover cards with title and Google Maps link on the picture.
- Swap any picture by replacing the `.webp` with the same name in `assets/`.

## What changed (modern pass, Dec 2026)
- **Palette:** white, black, grey, red and a little slate blue. Bodoni Moda for titles.
- **Cover:** new minimal ink-and-watercolour mountains with two small walkers (`assets/hero.webp`, Seedream 5.5).
- **Map:** clean line map on a dot grid, numbered stops on a dashed red route. Tap a city (map or card) to see its hotels, activities, food, travel and saved places.
- **Cities:** each card has a picture (`assets/city-*.webp`) and hangs on a dashed line with numbered nodes; on the phone it becomes a vertical timeline.
- **Planning:** the type icons sit on a dashed timeline.

## What changed (landing pass, Dec 2026)
- **One long page** again: cover, route (map, then the cities), Kalender, places, budget, to-dos. The section links in the top bar are only shortcuts (a small menu on the phone).
- **Cover:** just CHINA in large Bodoni letters over the landscape, with dates and the route. No countdown.
- **Kalender:** opens on Month. April shows only the trip weeks (12 Apr – 2 May) with bigger days; every entry has a line icon (flight, train, hotel, activity, restaurant).
- **Planning:** one list by date with type icons, time and booking status, plus a filter (flights & trains, hotels, activities, restaurants).
- **Up next** and the small numbers moved to the end, under the to-dos.

A redesign of the dashboard (Status 1 = the root folder, also tagged `status-1` in git).

- Open: `http://localhost:8427/status-2/` (preview server) or `status-2/index.html` directly.
- Has its own saved data (`china2027.s2.*` keys), so changes here never touch Status 1's plan.
- Shared sync is off here (empty `js/config.js`).

## What changed (bold pass)
- **An app, not a long page:** one section per screen (Home, Kalender, Places, Budget, Steps), sidebar on a laptop, tab bar on the phone, the URL remembers the screen (`#places` …).
- **New look:** paper cards instead of glass, Instrument Serif display type, a painted watercolour band at the top of every screen, a full-bleed landscape hero with a big countdown on Home.
- **Line icons** instead of emoji for the budget categories.
- **Place cards:** picture first, Match stamp on the picture, votes in their own row at the bottom (the other person's vote first, yours with the picker).
- **Budget:** one big "left to spend" number and one stacked bar; the rings are gone.

## What changed (first pass)
- **Phone first:** bottom tab bar (Home · Kalender · Places · Budget · Steps), 40–44px touch targets, edit forms open as a bottom sheet, 16px inputs so iOS never zooms, nothing scrolls sideways.
- **Kalender:** four views.
  - **Trip:** 15 columns on a laptop, a day-by-day list on the phone.
  - **Month:** the whole month (December 2026 to May 2027). Trip days show their city colour, and to-do due dates show too. Tap a day to see its plan underneath.
  - **Week:** real Monday–Sunday weeks that fit on one phone screen.
  - **Day:** hour grid.
- **Home:** "Up next" card (your open to-dos, places waiting for your vote, the first Kalender event), plus 4 tappable stats.
- **Look:** warmer paper colour taken from the target image, quieter watercolour layers, one top bar, fewer font sizes and weights, lining numbers, text contrast at 4.5:1 or more, short ease-out motion, calm reveal on scroll.

## Skills used
Tastemaker (palette from the target image, anti-slop scan), Jakub Krehel (better-layout / typography / colors), Emil Kowalski (emil-design-eng motion rules, mobile-native), Designer Skills (Fitts's law for touch targets and the tab bar, Hick's law for fewer visible choices), Meng To (reveal on scroll, kept calm), Landing Page Design (one clear primary action per section).
