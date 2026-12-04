# Status 2: minimal watercolour, phone first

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
