# China Trip Dashboard: Build Brief

> **v0.4, ready to build.** Merged from our brief (v0.2) and the ChatGPT brief.
> Design decisions (colours, fonts, style) are made by Claude from the reference pictures.

**Contents**
1. Goal
2. People
3. Design system
4. Page structure
5. Section: Home / Header
6. Section: Kalender
7. Section: Favorite places
8. Section: Budget tracker
9. Section: Next Steps
10. How the sections link together
11. Data and technical setup
12. Completion checks
13. Rules for the build
14. Open points

---

## 1. Goal

A hosted dashboard where **Alex** and **Nico** plan their China trip together, **16–30 April 2027** (15 days, inclusive).
Route, daily schedule, favourite places, links, budget and to-dos live in one place.
It should feel like **our personal illustrated travel journal** with the clarity of a modern planning tool.

**Done looks like:**
- We open one link on a laptop or a phone and see the whole trip at a glance.
- Both of us can add, edit and vote, and the sections update each other automatically.
- It looks like a painted Chinese ink-and-watercolour world with a calm glass UI on top.

---

## 2. People

| Person | Initials | Colour | Editable |
|---|---|---|---|
| Alex | **AT** | cinnabar red `#861211` | yes |
| Nico | **NL** | ink black `#0E2931` | yes |

- A "Who are you? AT / NL" switch in the header, remembered per device. No login in v1.
- Owner options everywhere: AT · NL · both.

---

## 3. Design system

### 3.1 Style
- **Background world:** traditional Chinese ink-wash + watercolour: misty layered mountains, pines, two small travellers, pagoda, waves, silk-like flowing shapes, a line-drawn **dragon**.
- **Foreground UI:** light, spacious, editorial. Frosted-white **glass panels** (semi-transparent, blur, soft shadow, 16–20px radius) and a subtle paper texture.
- **Readability first:** text and controls always sit on a solid or frosted panel, never directly on artwork.
- **Motion:** subtle only (mist drift, ink line drawing in on scroll, cards lifting on hover). Switched off with `prefers-reduced-motion`.

### 3.2 Illustrations
- **All original SVG drawn by Claude**, inspired by the general mood of the references and never copied. No signatures, watermarks or third-party images.
- Place-card photos come from our own uploads or links. Until then each card shows a small illustrated placeholder.

### 3.2b Master visual reference
- **`interface visualization/Nano Banana Pro … _4.png` is the target look.** Use it for:
  - one continuous watercolour landscape flowing behind all sections, with no hard bands;
  - milky glass panels at 55–70% opacity, with the painting visible through them;
  - a painted China map inside a glass panel;
  - the dragon sweeping along the right of Favorite places;
  - a blue line-work landscape behind the budget;
  - a teal ink wash plus a blue river under Next Steps;
  - gold flecks.
- Our structure and logic stay as in `mockup.html` (Match cards, votes, rings, planning panel).
- Hero title: **"China, together."**

### 3.2c Image assets (generated, not drawn)
Generated as **separate layers**, never as one flat screenshot, so the UI stays real and editable:
| File | Content |
|---|---|
| `assets/hero.webp` | watercolour mountains, winding path, two tiny travellers (left side of Home) |
| `assets/map-wash.webp` | soft watercolour wash; the real China outline (from geodata) is drawn on top |
| `assets/stroke-blue.webp` | big pale-blue brushstroke flowing behind the Kalender |
| `assets/wash-green.webp` | jade/green wash behind Favorite places |
| `assets/dragon.webp` | the dragon, **transparent background**, dissolving into waves and mist |
| `assets/budget-lines.webp` | blue ink line-work mountains + pavilion, transparent |
| `assets/wash-teal.webp` | deep teal ink blot for Next Steps |
| `assets/river.webp` | blue silk ribbon / river, transparent |
| `assets/thumb-*.webp` | painterly thumbnails: Terracotta Army, Forbidden City, The Bund, tea streets, panda base |

Until these exist, the build uses SVG placeholders in the same positions, so the build never waits on images.

### 3.3 Colours (final)
**Core palette ("ALONE")**
| Token | Hex | Role |
|---|---|---|
| `ink` | `#0E2931` | main text, Nico |
| `deep-teal` | `#12484C` | headings, Next Steps background |
| `teal` | `#2B7574` | primary buttons, links |
| `cinnabar` | `#861211` | top bar, highlights, Alex |
| `mist` | `#E2E2E0` | section backgrounds |
| `paper` | `#F7F6F2` | page background |
| `porcelain` | `#EDF2F4` | cool panel tint (budget area) |

**Category colours.** Each colour is used for the same category in the calendar, cards and budget, always together with an icon and a label.
| Category | Icon | Colour |
|---|---|---|
| vuelos (flights + trains) | ✈️ | sapphire `#063154` |
| hoteles | 🏨 | teal `#2B7574` |
| comida | 🍜 | cinnabar `#861211` |
| actividades | 🎎 | antique gold `#C9A227` |
| extras | ✨ | slate `#8D99AE` |
| colchón | 🛟 | heather `#BCC5CC` (dark label) |

**Priority colours.** A separate traffic-light system, used only on place cards.
| Level | Colour |
|---|---|
| green | jade `#2E7D5B` |
| yellow | gold `#E0B744` |
| red | muted red `#B54949` |
| not rated | grey `#BCC5CC` |

**City colours.** Map markers have their own legend, separate from the category colours.
| City | Colour |
|---|---|
| Beijing 北京 | cinnabar |
| Xi'an 西安 | antique gold |
| Chengdu 成都 | teal |
| Shanghai 上海 | sapphire |

### 3.4 Typography
- Display headings: *Cormorant Garamond* (elegant serif, like "ALONE" / "CHINA").
- Chinese characters: *Noto Serif SC*.
- UI and data: *Inter*.
- Hand-written accent (used sparingly, e.g. "the favorite places"): *Caveat*, echoing the sketches.

### 3.5 Language
Keep our natural mix exactly as written:
- Section names: Home · Kalender · Favorite places · Budget tracker · Next Steps
- Budget categories: vuelos · hoteles · comida · extras · actividades · colchón
- Tagline: "Unser Urlaub · 16–30 April 2027"

Never auto-translate our text. Notes are saved exactly as typed, in any language.

---

## 4. Page structure

One long page with a **sticky navigation bar**: Home · Kalender · Favorite places · Budget tracker · Next Steps.
Desktop uses the two-column layouts from the wireframes. On mobile, sections stack and the navigation collapses to a menu.

| # | Section | Background | Transition into the next section |
|---|---|---|---|
| 5 | Home / Header | paper + painted mountains | airplane-arrow ink line |
| 6 | Kalender | paper | soft mist fade |
| 7 | Favorite places | paper + dragon flowing beside the cards | ink **mountain ridge** overlapping both sections |
| 8 | Budget tracker | porcelain-blue line-work landscape, faded | painted wave edge |
| 9 | Next Steps | deep teal + painted figure / waves | footer |

---

## 5. Section: Home / Header

- **Top bar** (cinnabar): "China 2027 · 16–30 April · ⏳ X days to go" + AT/NL switch.
- **Left:** hero illustration (blue mountains, two travellers on a path). Title **"China, here we come."**, subtitle "Unser Urlaub · 16–30 April 2027".
- **Right:** a **geographically accurate map of China**, not decorative artwork.
  - City markers with visible names: **Beijing, Xi'an, Chengdu, Shanghai**. Cities can be added or removed.
  - Matched places (see section 10) appear as smaller dots in their city.
  - Tapping a marker opens a **destination summary**: dates there, saved places, scheduled items.
  - **Route line:** drawn only once we set a stop order. Proposed order: Beijing → Xi'an → Chengdu → Shanghai (editable).
- Mobile: hero on top, map below.

---

## 6. Section: Kalender

**Layout:** calendar on the left (~70%), planning panel on the right (~30%).

**Calendar views**
- **Trip overview:** all 15 days, 16–30 April. Each day shows its city and coloured event blocks.
- **Week view** and **day view:** hourly grid over the full 24 h (needed for flights and night trains).
- Hotel stays show as **multi-day bars**.
- Mobile: a day-by-day swipe view.

**Planning panel**
- Lists of flights, hotels, activities and restaurants, each with its category colour and icon.
- **"To schedule" tray:** places waiting for a date (including auto-matched ones).

**Events**
- Fields: title · category · city · date · start/end time · owner · notes · link · booking status (idea / booked / paid) · linked cost.
- Add, edit, move and delete events. Drag-and-drop and resizing on desktop, plus an edit form that works with touch and keyboard.
- Overlapping timed events show a warning but are still allowed.

**Time zones**
- Activities use **China local time** (UTC+8).
- Flights store departure and arrival times in their own local time zones.
- Dates must never shift when the planner is opened from Germany.

---

## 7. Section: Favorite places

**Layout:** a two-column grid of **ticket-style cards** (perforated edge, stub on the right), plus a **"+ New ticket"** card. Anyone can create one.

**Card fields** (all editable)
- picture or illustration · title · city · category · description
- link (source or booking) · notes
- estimated price · currency (EUR/CNY) · per person or for both
- optional preferred date and time
- created by (AT/NL)

**Voting**
- The ticket stub shows **AT [1–5]** and **NL [1–5]** in each person's colour. You can only change your own vote. "Undecided" is allowed.
- 1 = highest priority, 5 = lowest.
- Card colour (pale whole-card tint + stronger border + badge):

  | Votes | Card colour |
  |---|---|
  | none | grey, "not rated" |
  | only one vote | grey, "1 of 2 votes", no combined colour |
  | both voted, average ≤ 2 | green |
  | both voted, average > 2 and < 4 | yellow |
  | both voted, average ≥ 4 | red |
  | both voted 1 | **印 Match: the whole card is highlighted** |

- **Match highlight:** the whole ticket switches from a pale tint to a full, strong state: solid jade-green card, a glowing gold border, the red seal stamp **印 Match** on the stub, and a short ink-brush animation when it happens (skipped with reduced motion). It should be impossible to miss among the other cards.

- A missing vote never counts as zero.
- Both individual votes always stay visible, so a strong disagreement (e.g. 1 and 5) is not hidden behind the average.

**Tools**
- Summary strip: 🟢 green · 🟡 yellow · 🔴 red · ⚪ waiting · 印 matches.
- Filter by city and category, sort by priority, and a "waiting for my vote" filter.
- **"Add to Kalender"** button for manual scheduling. Matches are added automatically (see section 10).
- Delete asks for confirmation.

---

## 8. Section: Budget tracker

**Currency:** EUR as the summary currency. CNY entries are allowed and keep their original amount, converted with an **editable exchange rate with a date**. Never shown as a live rate.

**Total budget: €3,000 for both of us.** Starting allocation, editable and labelled "starting allocation":

| Categoría | Allocation |
|---|---|
| vuelos | €1,500 |
| hoteles | €650 |
| comida | €350 |
| actividades | €200 |
| extras | €100 |
| colchón | €200 |

These are rough planning numbers, not researched prices.

**Layout**
1. **Totals row:** allocated · used · remaining.
2. **Bar chart:** allocation vs used, one bar per category.
3. **6 ring charts**, one per category: used vs allocated, with the amount remaining. A ring turns red with a label when the category is over budget.

**Money rules**
- Every cost is recorded **once** and linked to its place or calendar event.
- Each cost has a status: estimate → committed → paid. "Used" = committed + paid, counted once. Changing committed to paid never adds the amount again.
- Editing an estimate never overwrites a confirmed price.
- Prices are marked per person or for both (party size = 2).
- **colchón** is a reserve, not spending. Moving money from colchón to another category is a **transfer**.
- A category with no allocation shows "not set up", never a misleading percentage.

---

## 9. Section: Next Steps

**Layout:** deep teal background with a light glass panel in front. Tabs: **To-do** · **Packing list** · **Useful links**.

- **To-do item fields:** title · owner (AT/NL/both) · due date · done · notes · link.
- Add, assign, complete, reopen and delete items.
- Progress shown as "12 / 30 done" with a thin progress bar. Filter: mine / Nico's / Alex's / all.
- Starter tasks, labelled as suggestions: agree the route, compare flights, shortlist hotels, check visa / entry rules, set up Alipay + WeChat Pay, eSIM / VPN, travel insurance, create the packing list.
- **Useful links:** general links that don't belong to a single item (embassy, booking confirmations…).

---

## 10. How the sections link together

```
Favorite place ──(AT = 1 AND NL = 1)──► 印 Match
   │                                     ├─► Kalender: added on its preferred date/time,
   │                                     │   or to the "To schedule" tray if it has none
   │                                     └─► Map: dot appears in its city
   ├─ "Add to Kalender" (manual) ──► same calendar event, no duplicates
   └─ cost ──► Budget (its category)

Kalender event ── cost ──► Budget (its category)
```

**Rules**
- Places, events, costs and tasks are **stable linked records**: one place = one calendar event = one cost.
- Moving an event changes its time only. It never creates a copy.
- If a vote changes after a Match, the event **stays** and gets a "no longer a match" tag. We decide ourselves.
- Deleting a calendar event never silently deletes its place or cost. A dialog explains what is linked before anything is deleted.
- A place's city is chosen from a **city list with built-in coordinates**, so its map dot can be placed automatically. The list can be extended.

---

## 11. Data and technical setup

- **Static site:** HTML + CSS + JavaScript, easy to host later (Netlify / Vercel / GitHub Pages).
- **One data module (`store`)** handles all reads and writes.
  - **Phase 1 (now):** saves in the browser (`localStorage`), with clearly labelled sample data. This is a **prototype on one device. It is not synced yet** and will not be presented as shared.
  - **Phase 2 (with hosting):** the same `store` connects to a shared database (e.g. Supabase). Both devices then see the same plan, with private access, "saved / error" feedback, and conflict handling, so one person's edits never silently overwrite the other's.
- **Responsive:** desktop first, fully usable on mobile. No feature depends only on dragging or only on colour.
- **Accessibility:** keyboard navigation, visible focus, readable contrast, labels alongside colours.

---

## 12. Completion checks

The planner is finished when we can:
1. Add a place with a picture, link, cost estimate and both votes.
2. Both vote 1, then see it appear in the Kalender and on the map automatically.
3. Schedule a place and move its time without creating duplicates.
4. See the same category colours in every section.
5. Refresh the page and find all changes still there.
6. Record a cost once and see the right ring and the totals update.
7. Recognise over-budget, not-rated, unscheduled and empty states.
8. Assign and complete a task.
9. Use everything comfortably on desktop and on a phone.
10. *(Phase 2)* See each other's changes on two devices.

---

## 13. Rules for the build

- Don't invent live prices, transport times, opening hours or entry rules. These are verified separately later.
- Sample content is always labelled as an example.
- Build order: **visual prototype first** (all sections, sample data), then editing + saving, then the links between sections, then Phase 2 sharing.

---

## 14. Open points

- ✅ Confirmed: Chengdu 成都 is on the route; the total budget is €3,000; voting thresholds as in section 7; a Match highlights the whole card.
- Final stop order (proposal: Beijing → Xi'an → Chengdu → Shanghai), and how many days in each city.
- Hosting + database choice (Phase 2).
