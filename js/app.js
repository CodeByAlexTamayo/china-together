/* =================================================================
   app.js: renders all 5 sections from `store` and wires the UI.
================================================================= */
(function () {
  const S = window.store;
  const { CATS, CAT_ORDER } = S;
  const D = () => S.data;
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const eur = (n) => '€' + Math.round(n).toLocaleString('en-US');
  const WD = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const parts = (iso) => iso.split('-').map(Number);
  const dow = (iso) => { const [y, m, d] = parts(iso); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); };
  const fmtD = (iso, withDow) => { if (!iso) return 'no date'; const [, m, d] = parts(iso); return (withDow ? WD[dow(iso)] + ' ' : '') + d + ' ' + MON[m - 1]; };
  const mins = (t) => { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const hhmm = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cityName = (id) => S.city(id)?.name || '';
  const cityColor = (id) => S.city(id)?.color || '#8D99AE';
  const catOpts = (sel, withAll) => (withAll ? '<option value="">all</option>' : '') + CAT_ORDER.map((k) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${CATS[k].icon} ${CATS[k].label}</option>`).join('');
  const cityOpts = (sel, withAll, withNone) => (withAll ? '<option value="">all</option>' : '') + (withNone ? '<option value="">no city</option>' : '') +
    [...D().cities].sort((a, b) => a.order - b.order).map((c) => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(c.name)} ${esc(c.zh || '')}</option>`).join('');
  const ownerOpts = (sel) => ['AT', 'NL', 'both'].map((o) => `<option ${o === sel ? 'selected' : ''}>${o}</option>`).join('');
  const exampleTag = () => (D().sample ? ' <span class="example">example data</span>' : '');

  /* ---------- toast ---------- */
  let toastT;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200); }

  /* ---------- modal ---------- */
  const dlg = $('#modal'), form = $('#modalForm');
  function modal(html, onOpen) {
    return new Promise((resolve) => {
      form.innerHTML = html;
      dlg.showModal();
      onOpen && onOpen(form);
      const first = form.querySelector('input:not([type=hidden]),select,textarea'); first && first.focus();
      form.onsubmit = (e) => {
        e.preventDefault();
        const act = e.submitter ? e.submitter.value : 'ok';
        const fd = {};
        new FormData(form).forEach((v, k) => { if (!(v instanceof File)) fd[k] = typeof v === 'string' ? v.trim() : v; });
        dlg.close();
        resolve(act === 'cancel' ? null : { act, fd });
      };
      dlg.oncancel = () => resolve(null);
    });
  }
  const cancelBtn = '<button type="submit" value="cancel" class="btn ghost" formnovalidate>Cancel</button>';
  async function confirmBox(title, msgHtml, okLabel = 'Delete') {
    const r = await modal(`<h3>${title}</h3><div class="msg">${msgHtml}</div><div class="actions">${cancelBtn}<button class="btn danger" value="ok">${okLabel}</button></div>`);
    return !!r;
  }

  /* ---------- generated image layers (BRIEF §3.2c) ---------- */
  const ASSETS = {};
  const ASSET_LIST = ['hero', 'map-wash', 'stroke-blue', 'wash-green', 'dragon', 'budget-lines', 'wash-teal', 'river',
    'thumb-terracotta', 'thumb-forbidden', 'thumb-bund', 'thumb-tea', 'thumb-panda'];
  function probeAssets() {
    return Promise.all(ASSET_LIST.map((name) => new Promise((res) => {
      const img = new Image();
      img.onload = () => { ASSETS[name] = img.src; res(); };
      img.onerror = () => res(); // keep the SVG placeholder
      img.src = 'assets/' + name + '.webp';
    })));
  }
  function applyArtLayers() {
    $$('.art[data-asset]').forEach((el) => {
      const src = ASSETS[el.dataset.asset];
      if (src && !el.querySelector('img')) { const i = new Image(); i.src = src; i.alt = ''; el.appendChild(i); el.classList.add('has-img'); }
    });
  }

  /* =============================================================
     TOP BAR: countdown, who switch, data menu, nav
  ============================================================= */
  function renderTop() {
    const now = new Date();
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const [y, m, d] = parts(S.TRIP_START);
    const days = Math.round((Date.UTC(y, m - 1, d) - today) / 86400000);
    $('#countdown').textContent = days > 0 ? `${days} days to go` : days === 0 ? 'today! 一路平安' : 'trip done ✓';
    $$('.who-btn').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.who === S.who)));
  }
  $$('.who-btn').forEach((b) => b.addEventListener('click', () => { S.who = b.dataset.who; toast(`Hi ${b.dataset.who === 'AT' ? 'Alex' : 'Nico'}, you can now change your ${b.dataset.who} votes.`); }));
  const dm = $('#dataMenu'), dmb = $('#dataMenuBtn');
  dmb.addEventListener('click', () => { dm.hidden = !dm.hidden; dmb.setAttribute('aria-expanded', String(!dm.hidden)); });
  document.addEventListener('click', (e) => { if (!dm.hidden && !dm.contains(e.target) && e.target !== dmb) { dm.hidden = true; dmb.setAttribute('aria-expanded', 'false'); } });
  dm.addEventListener('click', async (e) => {
    const act = e.target.dataset.act;
    if (act === 'export') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([S.exportJSON()], { type: 'application/json' }));
      a.download = 'china-2027-plan.json'; a.click();
    }
    if (act === 'reset' && await confirmBox('Reset to sample data?', window.sync?.active
      ? '<b>This replaces the shared plan for both of you</b> with the example data. Export a copy first if you might want it back.'
      : 'Everything you entered on this device will be replaced by the example data.', 'Reset')) { S.reset(); toast('Sample data restored'); }
    dm.hidden = true;
  });
  $('#importFile').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { S.importJSON(await f.text()); toast('Plan imported'); } catch (err) { toast('Could not read that file: ' + err.message); }
    e.target.value = ''; dm.hidden = true;
  });
  // nav: mobile toggle + active section
  const navT = $('.nav-toggle'), navL = $('#navLinks');
  navT.addEventListener('click', () => { const o = navL.classList.toggle('open'); navT.setAttribute('aria-expanded', String(o)); });
  navL.addEventListener('click', (e) => { if (e.target.tagName === 'A') { navL.classList.remove('open'); navT.setAttribute('aria-expanded', 'false'); } });
  const secObs = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (en.isIntersecting) $$('.nav-links a').forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section').forEach((s) => secObs.observe(s));
  const inkObs = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) en.target.classList.add('in'); }), { threshold: .3 });
  $$('.ink-draw').forEach((p) => inkObs.observe(p));

  /* =============================================================
     HOME: hero stats + map
  ============================================================= */
  function renderHome() {
    const d = D();
    const matches = d.places.filter(S.isMatch).length;
    const sched = d.events.filter((e) => e.date).length;
    const done = d.todos.filter((t) => t.done).length;
    const b = S.budgetSummary();
    $('#heroStats').innerHTML = [
      [d.cities.length, 'cities'], [matches, '印 matches'], [sched, 'planned events'], [eur(b.remaining), 'budget left'], [`${done}/${d.todos.length}`, 'to-dos done'],
    ].map(([n, l]) => `<div class="glass"><b>${n}</b>${l}</div>`).join('');
    renderMap();
  }

  function renderMap() {
    const M = window.chinaMap, d = D();
    const pad = 14;
    const svg = $('#map');
    svg.setAttribute('viewBox', `${-pad} ${-pad} ${M.width + pad * 2} ${M.height + pad * 2}`);
    const cities = [...d.cities].sort((a, b) => a.order - b.order);
    $('#mapTitle').textContent = `${cities.length} ${cities.length === 1 ? 'city' : 'cities'} · ${S.TRIP_DAYS} days`;
    const P = (c) => M.project(c.lon, c.lat);
    // route: only once a stop order exists (all cities have an order)
    let route = '';
    const ordered = cities.filter((c) => c.order > 0);
    if (ordered.length > 1) {
      const pts = ordered.map(P);
      route = `M${pts[0][0]} ${pts[0][1]}` + pts.slice(1).map((p, i) => {
        const a = pts[i]; const mx = (a[0] + p[0]) / 2, my = (a[1] + p[1]) / 2 - Math.abs(p[0] - a[0]) * .18;
        return ` Q${mx.toFixed(1)} ${my.toFixed(1)} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
      }).join('');
    }
    const dots = [];
    cities.forEach((c) => {
      const [x, y] = P(c);
      d.places.filter((p) => p.city === c.id && S.isMatch(p)).forEach((p, i) => {
        const ang = (-140 + i * 48) * Math.PI / 180;
        dots.push(`<circle class="mdot" cx="${(x + Math.cos(ang) * 15).toFixed(1)}" cy="${(y + Math.sin(ang) * 15).toFixed(1)}" r="4.2" fill="#2E7D5B"><title>${esc(p.title)} · 印 Match</title></circle>`);
      });
    });
    svg.innerHTML = `
      ${M.paths.map((p) => `<path class="land-shadow" d="${p}"/>`).join('')}
      ${M.paths.map((p) => `<path class="land" d="${p}"/>`).join('')}
      <text x="${M.width * .36}" y="${M.height * .52}" font-family="Noto Serif SC" font-size="58" fill="#12484C" opacity=".07">中国</text>
      ${route ? `<path class="route ink-draw in" d="${route}"/>` : ''}
      ${cities.map((c) => {
        const [x, y] = P(c); const left = x > M.width - 70;
        return `<g class="marker" tabindex="0" role="button" aria-label="${esc(c.name)}: show summary" data-city="${c.id}">
          <circle class="halo" cx="${x}" cy="${y}" r="15" fill="${c.color}"/>
          <circle cx="${x}" cy="${y}" r="7.5" fill="${c.color}" stroke="#fff" stroke-width="1.5"/>
          ${c.order ? `<text class="order" x="${x}" y="${y + 3}">${c.order}</text>` : ''}
          <text class="label" x="${left ? x - 14 : x + 14}" y="${y - 6}" text-anchor="${left ? 'end' : 'start'}">${esc(c.name)} <tspan class="zh">${esc(c.zh || '')}</tspan></text>
        </g>`;
      }).join('')}
      ${dots.join('')}`;
    $('#mapLegend').innerHTML = cities.map((c) => `<span><i class="dot" style="background:${c.color}"></i>${esc(c.name)}${c.from ? ` <small style="opacity:.6">${fmtD(c.from)}–${fmtD(c.to)}</small>` : ''}</span>`).join('') +
      `<span style="opacity:.65"><i class="dot" style="background:#2E7D5B;width:7px;height:7px"></i>印 matched place</span>`;
    $$('.marker', svg).forEach((g) => {
      const open = () => showCityPop(g.dataset.city, g);
      g.addEventListener('click', open);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
  }
  function showCityPop(cid, g) {
    const c = S.city(cid), d = D(), pop = $('#mapPop');
    const places = d.places.filter((p) => p.city === cid);
    const evs = d.events.filter((e) => e.city === cid && e.date).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    const nights = c.from && c.to ? Math.round((Date.UTC(...parts(c.to).map((v, i) => i === 1 ? v - 1 : v)) - Date.UTC(...parts(c.from).map((v, i) => i === 1 ? v - 1 : v))) / 86400000) : 0;
    pop.innerHTML = `<button type="button" class="icon-btn x" aria-label="Close">×</button>
      <h4 style="color:${c.color}">${esc(c.name)} <span class="zh">${esc(c.zh || '')}</span></h4>
      <div>${c.from ? `${fmtD(c.from, true)} – ${fmtD(c.to, true)} · ${nights} nights` : 'no dates yet'}</div>
      <div style="margin-top:6px;color:var(--teal)">● ${places.filter(S.isMatch).length} matched · ${places.length} saved places · ${evs.length} scheduled</div>
      <ul>${places.slice(0, 5).map((p) => `<li>${S.isMatch(p) ? '印 ' : '· '}${esc(p.title)}</li>`).join('')}</ul>
      ${evs.length ? `<div style="margin-top:6px;opacity:.75">Next: ${esc(evs[0].title)}, ${fmtD(evs[0].date)}</div>` : ''}`;
    pop.hidden = false;
    const st = $('.map-stage').getBoundingClientRect(), r = g.getBoundingClientRect();
    let left = r.left - st.left + 22, top = r.top - st.top - 10;
    if (left + 240 > st.width) left = r.left - st.left - 250;
    pop.style.left = Math.max(6, left) + 'px'; pop.style.top = Math.max(6, Math.min(top, st.height - 160)) + 'px';
    $('.x', pop).onclick = () => { pop.hidden = true; g.focus(); };
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#mapPop').hidden = true; });

  $('#editRouteBtn').addEventListener('click', async () => {
    const d = D();
    const cs = [...d.cities].sort((a, b) => a.order - b.order);
    const row = (c) => `<div class="grid3" style="grid-template-columns:1.3fr .6fr 1fr 1fr .7fr;align-items:end">
      <label>City<input value="${esc(c.name)} ${esc(c.zh || '')}" disabled></label>
      <label>Stop #<input type="number" min="0" max="20" name="order_${c.id}" value="${c.order || 0}"></label>
      <label>From<input type="date" name="from_${c.id}" value="${c.from || ''}" min="2027-04-16" max="2027-04-30"></label>
      <label>To<input type="date" name="to_${c.id}" value="${c.to || ''}" min="2027-04-16" max="2027-04-30"></label>
      <label>Remove<input type="checkbox" name="del_${c.id}" style="width:auto"></label></div>`;
    const lib = S.CITY_LIB.filter((l) => !d.cities.some((c) => c.name === l.name));
    const r = await modal(`<h3>Edit route</h3>
      <div class="hint">Stop # sets the route order (0 = no order yet, so no route line). Dates are China local dates.</div>
      ${cs.map(row).join('')}
      <label>Add a city <select name="add"><option value="">—</option>${lib.map((l) => `<option>${esc(l.name)}</option>`).join('')}</select></label>
      <div class="actions">${cancelBtn}<button class="btn" value="ok">Save route</button></div>`);
    if (!r) return;
    const f = r.fd;
    const removed = cs.filter((c) => f['del_' + c.id]);
    d.cities = cs.filter((c) => !f['del_' + c.id]).map((c) => Object.assign(c, { order: Number(f['order_' + c.id]) || 0, from: f['from_' + c.id], to: f['to_' + c.id] }));
    if (f.add) {
      const l = S.CITY_LIB.find((x) => x.name === f.add);
      const used = d.cities.map((c) => c.color);
      d.cities.push(Object.assign({ id: S.uid('c'), color: S.CITY_COLORS.find((x) => !used.includes(x)) || '#8D99AE', from: '', to: '', order: d.cities.length + 1 }, l));
    }
    if (removed.length) toast(`Removed ${removed.map((c) => c.name).join(', ')}. Its places and events stay, without a city.`);
    S.commit();
  });

  /* =============================================================
     KALENDER
  ============================================================= */
  const cal = { view: 'trip', week: 0, day: 5 };
  const HOUR = 40;
  $$('.cal-toolbar .seg button').forEach((b) => b.addEventListener('click', () => {
    cal.view = b.dataset.view; $$('.cal-toolbar .seg button').forEach((x) => x.classList.toggle('on', x === b)); renderCal();
  }));
  $('#addEventBtn').addEventListener('click', () => editEvent(null, cal.view === 'day' ? S.tripDates()[cal.day] : ''));

  function evColor(e) { return CATS[e.cat]?.color || '#8D99AE'; }
  function chipHTML(e) {
    const p = e.placeId && D().places.find((x) => x.id === e.placeId);
    const m = p && S.isMatch(p);
    return `<div class="chip ${m ? 'match' : ''} ${e.noLongerMatch ? 'nlm' : ''}" tabindex="0" role="button" data-ev="${e.id}" style="border-left-color:${evColor(e)}"
      title="${esc(e.title)}${e.start ? ' · ' + e.start + '–' + e.end : ''}${e.noLongerMatch ? ' · no longer a match' : ''}">
      ${e.start ? `<span class="t">${e.start}</span>` : ''}${CATS[e.cat]?.icon || ''} ${esc(e.title)}${m ? ' 印' : ''}</div>`;
  }

  function renderCal() {
    const d = D(), dates = S.tripDates();
    const nav = $('#calNav');
    if (cal.view === 'trip') {
      nav.innerHTML = `<span>16 – 30 April 2027 · 15 days</span>`;
      const hotels = d.events.filter((e) => e.date && e.endDate && e.endDate > e.date).sort((a, b) => a.date.localeCompare(b.date));
      const laneEnds = []; // multi-day bars get lanes so overlapping stays never cover each other
      const bars = hotels.map((h) => {
        if (h.date > dates[dates.length - 1]) return '';
        const a = Math.max(0, dates.indexOf(h.date)), lastNight = S.addDays(h.endDate, -1);
        let b = dates.indexOf(lastNight); if (b < 0) b = dates.length - 1;
        let lane = laneEnds.findIndex((end) => end < a); if (lane < 0) { lane = laneEnds.length; laneEnds.push(-1); } laneEnds[lane] = b;
        return `<div class="hotel-bar" style="grid-column:${a + 1} / ${b + 2};grid-row:${lane + 1};border-left-color:${evColor(h)}" data-ev="${h.id}" tabindex="0" role="button" title="${esc(h.title)} · ${fmtD(h.date)}–${fmtD(h.endDate)} · drag to move">${CATS[h.cat].icon} ${esc(h.title)}</div>`;
      }).join('');
      const dayRow = Math.max(1, laneEnds.length) + 1;
      const days = dates.map((iso, i) => {
        const c = S.cityForDate(iso);
        const evs = d.events.filter((e) => e.date === iso && !(e.endDate && e.endDate > e.date)).sort((a, b) => (a.start || '').localeCompare(b.start || ''));
        return `<div class="tday" data-date="${iso}" style="grid-row:${dayRow}">
          <div class="dow">${WD[dow(iso)]}</div><button type="button" class="dnum" data-goday="${i}" title="Open day view">${16 + i}</button>
          <div class="dcity" style="color:${c ? c.color : 'inherit'}">${c ? esc(c.name) : '—'}</div>
          ${evs.map(chipHTML).join('')}</div>`;
      }).join('');
      $('#calBody').innerHTML = `<div class="trip">${bars}${days}</div>`;
      $$('[data-goday]').forEach((b) => b.addEventListener('click', () => { cal.view = 'day'; cal.day = Number(b.dataset.goday); syncSeg(); renderCal(); }));
    } else {
      let cols;
      if (cal.view === 'week') {
        const start = cal.week * 7; cols = dates.slice(start, start + 7);
        nav.innerHTML = `<button type="button" data-step="-1" aria-label="Previous week" ${cal.week === 0 ? 'disabled' : ''}>‹</button><span>${fmtD(cols[0])} – ${fmtD(cols[cols.length - 1])}</span><button type="button" data-step="1" aria-label="Next week" ${cal.week === 2 ? 'disabled' : ''}>›</button>`;
      } else {
        cols = [dates[cal.day]];
        const c = S.cityForDate(cols[0]);
        nav.innerHTML = `<button type="button" data-step="-1" aria-label="Previous day" ${cal.day === 0 ? 'disabled' : ''}>‹</button><span>${fmtD(cols[0], true)}${c ? ' · ' + esc(c.name) : ''}</span><button type="button" data-step="1" aria-label="Next day" ${cal.day === 14 ? 'disabled' : ''}>›</button>`;
      }
      $$('[data-step]', nav).forEach((b) => b.addEventListener('click', () => {
        if (cal.view === 'week') cal.week = Math.min(2, Math.max(0, cal.week + Number(b.dataset.step)));
        else cal.day = Math.min(14, Math.max(0, cal.day + Number(b.dataset.step)));
        renderCal();
      }));
      const tmpl = `52px repeat(${cols.length}, minmax(0,1fr))`;
      const head = `<div class="hours-head" style="grid-template-columns:${tmpl}"><div></div>${cols.map((iso) => { const c = S.cityForDate(iso); return `<div>${WD[dow(iso)]} ${fmtD(iso)}<small style="color:${c ? c.color : ''}">${c ? esc(c.name) : ''}</small></div>`; }).join('')}</div>`;
      const allday = `<div class="allday" style="grid-template-columns:${tmpl}"><div style="opacity:.5;padding-top:6px">all day</div>${cols.map((iso) => {
        const evs = d.events.filter((e) => (e.endDate && e.endDate > e.date && iso >= e.date && iso < e.endDate) || (e.date === iso && !e.start && !(e.endDate > e.date)));
        return `<div data-date="${iso}">${evs.map(chipHTML).join('')}</div>`;
      }).join('')}</div>`;
      const labels = `<div class="hlabels">${Array.from({ length: 24 }, (_, h) => `<div class="hline">${String(h).padStart(2, '0')}:00</div>`).join('')}</div>`;
      const colsHTML = cols.map((iso) => {
        const evs = d.events.filter((e) => e.date === iso && e.start && !(e.endDate && e.endDate > e.date)).sort((a, b) => a.start.localeCompare(b.start));
        // simple lane layout for overlaps
        const lanes = [];
        evs.forEach((e) => { const s = mins(e.start); let l = lanes.findIndex((end) => end <= s); if (l < 0) { l = lanes.length; lanes.push(0); } lanes[l] = endMins(e); e._lane = l; });
        const n = Math.max(1, lanes.length);
        return `<div class="hcol" data-date="${iso}">${Array.from({ length: 24 }, () => '<div class="hline"></div>').join('')}
          ${evs.map((e) => {
            const s = mins(e.start), en = endMins(e), warn = S.overlaps(e).length > 0;
            const p = e.placeId && d.places.find((x) => x.id === e.placeId);
            return `<div class="hev ${warn ? 'warn' : ''}" tabindex="0" role="button" data-ev="${e.id}" style="top:${s / 60 * HOUR}px;height:${Math.max(20, (en - s) / 60 * HOUR - 2)}px;left:calc(${e._lane / n * 100}% + 3px);width:calc(${100 / n}% - 6px);right:auto;border-left-color:${evColor(e)};background:${evColor(e)}22"
              title="${warn ? 'Overlaps another event (allowed)' : ''}">
              <b>${CATS[e.cat]?.icon || ''} ${esc(e.title)}${p && S.isMatch(p) ? ' <span class="pill" style="background:var(--jade);color:#fff;padding:0 5px">印</span>' : ''}</b>
              <span class="meta">${e.start}–${e.end || '?'}${e.tzEnd && e.tzEnd !== 'UTC+8' ? ' (arr. ' + esc(e.tzEnd) + ')' : ''} · <span class="owner ${e.owner}" style="height:15px;min-width:22px;font-size:9px">${e.owner}</span>${warn ? ' · ⚠ overlap' : ''}${e.noLongerMatch ? ' · <span class="nlm-tag">no longer a match</span>' : ''}</span>
              <span class="grip" data-grip="${e.id}" aria-hidden="true"></span></div>`;
          }).join('')}</div>`;
      }).join('');
      $('#calBody').innerHTML = `${head}${allday}<div class="hours" id="hoursScroll"><div style="display:grid;grid-template-columns:${tmpl}">${labels}${colsHTML}</div></div>`;
      $('#hoursScroll').scrollTop = 7 * HOUR;
    }
    renderPlanPanel();
  }
  function endMins(e) { const s = mins(e.start), en = mins(e.end); return en == null || en <= s ? Math.min(24 * 60, s + (en == null ? 60 : 24 * 60 - s)) : en; }
  function syncSeg() { $$('.cal-toolbar .seg button').forEach((x) => x.classList.toggle('on', x.dataset.view === cal.view)); }

  function renderPlanPanel() {
    const d = D();
    const groups = [['vuelos', 'Flights & trains'], ['hoteles', 'Hotels'], ['actividades', 'Activities'], ['comida', 'Restaurants']];
    $('#planLists').innerHTML = groups.map(([k, lab]) => {
      const evs = d.events.filter((e) => e.cat === k && e.date).sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')));
      return `<details class="plan-group" ${k === 'vuelos' ? 'open' : ''}><summary>${CATS[k].icon} ${lab} <span class="count">${evs.length}</span></summary>
        ${evs.map((e) => `<button type="button" class="plan-item" data-edit="${e.id}" style="border-left-color:${CATS[k].color}"><b>${esc(e.title)}</b>
          <span>${fmtD(e.date)}${e.endDate ? '–' + fmtD(e.endDate) : ''}${e.start ? ' · ' + e.start : ''} · ${e.status}</span></button>`).join('') || '<div class="tray-empty">nothing yet</div>'}</details>`;
    }).join('');
    const tray = d.events.filter((e) => !e.date);
    $('#trayCount').textContent = tray.length;
    $('#tray').innerHTML = tray.map((e) => {
      const p = e.placeId && d.places.find((x) => x.id === e.placeId); const m = p && S.isMatch(p);
      return `<div class="tray-item ${m ? 'match' : ''}" data-ev="${e.id}" tabindex="0" role="button">${CATS[e.cat]?.icon || ''} <b>${esc(e.title)}</b>${e.city ? ' · ' + esc(cityName(e.city)) : ''}
        <div class="sub">${m ? '印 Match · ' : ''}${e.noLongerMatch ? '<span class="nlm-tag">no longer a match</span> · ' : ''}no date yet: drag onto a day or click</div></div>`;
    }).join('') || '<div class="tray-empty">All places have a date 🎉</div>';
    $$('[data-edit]').forEach((b) => b.addEventListener('click', () => editEvent(b.dataset.edit)));
  }

  /* drag & drop (mouse/pen) + click/keyboard to edit; touch uses the edit form */
  let drag = null;
  document.addEventListener('pointerdown', (e) => {
    const grip = e.target.closest('[data-grip]');
    const el = e.target.closest('[data-ev]');
    if (!el || e.button !== 0 || !el.closest('#kalender')) return;
    if (e.pointerType === 'touch') { drag = { id: el.dataset.ev, el, x: e.clientX, y: e.clientY, touch: true }; return; }
    const r = el.getBoundingClientRect();
    drag = { id: el.dataset.ev, el, x: e.clientX, y: e.clientY, offY: e.clientY - r.top, resize: !!grip, moved: false };
    e.preventDefault();
  });
  document.addEventListener('pointermove', (e) => {
    if (!drag || drag.touch) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
    if (!drag.moved) {
      drag.moved = true;
      if (!drag.resize) {
        drag.ghost = drag.el.cloneNode(true);
        Object.assign(drag.ghost.style, { position: 'fixed', pointerEvents: 'none', zIndex: 200, width: drag.el.offsetWidth + 'px', height: drag.el.offsetHeight + 'px', opacity: .9, left: 0, top: 0, boxShadow: '0 10px 24px rgba(14,41,49,.25)', background: '#fff' });
        document.body.appendChild(drag.ghost); drag.el.classList.add('dragging');
      }
    }
    if (drag.resize) {
      const col = drag.el.parentElement.getBoundingClientRect();
      const top = parseFloat(drag.el.style.top);
      const endY = e.clientY - col.top;
      drag.el.style.height = Math.max(HOUR / 4, Math.round((endY - top) / (HOUR / 4)) * (HOUR / 4)) + 'px';
      return;
    }
    drag.ghost.style.transform = `translate(${e.clientX - 20}px, ${e.clientY - drag.offY}px)`;
    $$('.drop').forEach((x) => x.classList.remove('drop'));
    const t = dropTarget(e); t && t.classList.add('drop');
  });
  document.addEventListener('pointerup', (e) => {
    if (!drag) return;
    const dr = drag; drag = null;
    $$('.drop').forEach((x) => x.classList.remove('drop'));
    if (dr.ghost) dr.ghost.remove();
    dr.el.classList.remove('dragging');
    if (dr.touch) { if (Math.hypot(e.clientX - dr.x, e.clientY - dr.y) < 8) editEvent(dr.id); return; }
    if (!dr.moved) { editEvent(dr.id); return; }
    const ev = D().events.find((x) => x.id === dr.id);
    if (dr.resize) {
      const top = parseFloat(dr.el.style.top), h = parseFloat(dr.el.style.height);
      const end = Math.min(24 * 60 - 1, Math.round((top + h) / HOUR * 60 / 15) * 15);
      S.moveEvent(ev.id, { end: hhmm(end) }); afterMove(ev); return;
    }
    const t = dropTarget(e); if (!t) return;
    if (t.dataset.drop === 'tray') { S.moveEvent(ev.id, { date: '', endDate: '' }); toast('Moved to “To schedule”'); return; }
    const date = t.dataset.date;
    const patch = { date };
    if (ev.endDate && ev.date) { // multi-day: keep length
      const len = Math.round((Date.UTC(...parts(ev.endDate).map((v, i) => i === 1 ? v - 1 : v)) - Date.UTC(...parts(ev.date).map((v, i) => i === 1 ? v - 1 : v))) / 86400000);
      patch.endDate = S.addDays(date, len);
    }
    if (t.classList.contains('hcol')) {
      const r = t.getBoundingClientRect();
      const dur = ev.start ? endMins(ev) - mins(ev.start) : 60;
      let s = Math.round((e.clientY - dr.offY - r.top) / HOUR * 60 / 15) * 15;
      s = Math.max(0, Math.min(24 * 60 - 15, s));
      patch.start = hhmm(s); patch.end = hhmm(Math.min(24 * 60 - 1, s + dur));
    }
    S.moveEvent(ev.id, patch); afterMove(ev);
  });
  function dropTarget(e) {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    return el && el.closest('#kalender .hcol, #kalender .tday, #kalender .allday [data-date], #kalender [data-drop=tray]');
  }
  function afterMove(ev) {
    const o = S.overlaps(ev);
    toast(o.length ? `Moved. ⚠ Overlaps with “${o[0].title}” (allowed)` : `Moved to ${fmtD(ev.date, true)}${ev.start ? ' ' + ev.start : ''}`);
  }
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('#kalender [data-ev]')) { e.preventDefault(); editEvent(e.target.dataset.ev); }
  });

  async function editEvent(id, presetDate) {
    const d = D();
    const isNew = !id;
    const e = isNew ? { id: S.uid('e'), title: '', cat: 'actividades', city: '', date: presetDate || '', endDate: '', start: '', end: '', owner: 'both', notes: '', link: '', status: 'idea', placeId: '', costId: '', noLongerMatch: false, tzStart: 'UTC+8', tzEnd: 'UTC+8' }
      : d.events.find((x) => x.id === id);
    const c = e.costId && d.costs.find((k) => k.id === e.costId);
    const place = e.placeId && d.places.find((p) => p.id === e.placeId);
    const dateOpts = (sel, none) => `<option value="">${none}</option>` + S.tripDates().map((iso) => `<option value="${iso}" ${iso === sel ? 'selected' : ''}>${fmtD(iso, true)}</option>`).join('');
    const tzs = ['UTC+8', 'UTC+1', 'UTC+2'];
    const r = await modal(`<h3>${isNew ? 'New event' : 'Edit event'}</h3>
      ${place ? `<div class="hint">Linked to the place “${esc(place.title)}”${S.isMatch(place) ? ' · 印 Match' : ''}${e.noLongerMatch ? ' · <span class="nlm-tag">no longer a match</span>' : ''}</div>` : ''}
      <label>Title<input name="title" required value="${esc(e.title)}"></label>
      <div class="grid3"><label>Category<select name="cat">${catOpts(e.cat)}</select></label><label>City<select name="city">${cityOpts(e.city, false, true)}</select></label><label>Owner<select name="owner">${ownerOpts(e.owner)}</select></label></div>
      <div class="grid2"><label>Date (China)<select name="date">${dateOpts(e.date, 'no date: “To schedule”')}</select></label><label>End date <span class="hint">(hotel check-out)</span><select name="endDate">${dateOpts(e.endDate, '—')}</select></label></div>
      <div class="grid2"><label>Start<input type="time" name="start" value="${e.start}"></label><label>End<input type="time" name="end" value="${e.end}"></label></div>
      <div class="grid2"><label>Start time zone<select name="tzStart">${tzs.map((t) => `<option ${t === e.tzStart ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label>End time zone <span class="hint">(flights)</span><select name="tzEnd">${tzs.map((t) => `<option ${t === e.tzEnd ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
      <div class="grid2"><label>Booking status<select name="status">${['idea', 'booked', 'paid'].map((s) => `<option ${s === e.status ? 'selected' : ''}>${s}</option>`).join('')}</select></label><label>Link<input name="link" type="url" value="${esc(e.link)}" placeholder="https://"></label></div>
      <label>Notes<textarea name="notes">${esc(e.notes)}</textarea></label>
      <fieldset style="border:1px solid rgba(14,41,49,.12);border-radius:12px;padding:10px;display:grid;gap:8px"><legend class="hint" style="padding:0 6px">Linked cost (recorded once, shows in Budget)</legend>
        <div class="grid3"><label>Amount<input type="number" step="0.01" min="0" name="amount" value="${c ? c.amount : ''}"></label>
        <label>Currency<select name="cur"><option ${c?.cur !== 'CNY' ? 'selected' : ''}>EUR</option><option ${c?.cur === 'CNY' ? 'selected' : ''}>CNY</option></select></label>
        <label>Per<select name="per"><option value="both" ${c?.per !== 'pp' ? 'selected' : ''}>for both</option><option value="pp" ${c?.per === 'pp' ? 'selected' : ''}>per person</option></select></label></div>
        <label>Cost status<select name="cstatus">${['estimate', 'committed', 'paid'].map((s) => `<option ${s === (c?.status || 'estimate') ? 'selected' : ''}>${s}</option>`).join('')}</select></label></fieldset>
      <div class="actions">${isNew ? '' : '<button class="btn danger left" value="delete" formnovalidate>Delete…</button>'}${cancelBtn}<button class="btn" value="ok">Save</button></div>`);
    if (!r) return;
    if (r.act === 'delete') return deleteEventFlow(e);
    const f = r.fd;
    Object.assign(e, { title: f.title, cat: f.cat, city: f.city, date: f.date, endDate: f.endDate && f.endDate > f.date ? f.endDate : '', start: f.start, end: f.end, owner: f.owner, status: f.status, link: f.link, notes: f.notes, tzStart: f.tzStart, tzEnd: f.tzEnd });
    if (f.start && !f.end) e.end = S.addMinutes(f.start, 60);
    if (Number(f.amount) > 0) {
      const cost = c || { id: S.uid('k'), placeId: e.placeId || '' };
      Object.assign(cost, { label: e.title, cat: e.cat, amount: Number(f.amount), cur: f.cur, per: f.per, status: f.cstatus, eventId: e.id });
      e.costId = cost.id;
      const pl = e.placeId && d.places.find((p) => p.id === e.placeId); if (pl) pl.costId = cost.id;
      if (!c) d.costs.push(cost);
    }
    S.saveEvent(e);
    const o = S.overlaps(e);
    toast(o.length ? `Saved. ⚠ Overlaps with “${o[0].title}” (allowed)` : 'Saved');
  }
  async function deleteEventFlow(e) {
    const d = D();
    const place = e.placeId && d.places.find((p) => p.id === e.placeId);
    const cost = e.costId && d.costs.find((k) => k.id === e.costId);
    const r = await modal(`<h3>Delete “${esc(e.title)}”?</h3>
      <div class="msg">This is linked to:<ul>
        ${place ? `<li>the place <b>${esc(place.title)}</b>, which <b>stays</b> in Favorite places</li>` : ''}
        ${cost ? `<li>a cost of <b>${eur(S.toEur(cost))}</b> (${cost.status}) in the Budget</li>` : ''}
        ${!place && !cost ? '<li>nothing else</li>' : ''}</ul></div>
      <div class="actions">${cancelBtn}${cost ? '<button class="btn danger" value="both">Delete event + cost</button>' : ''}<button class="btn danger" value="ok">Delete event${cost ? ', keep cost' : ''}</button></div>`);
    if (!r) return;
    S.deleteEvent(e.id, r.act === 'both');
    toast('Event deleted');
  }

  /* =============================================================
     FAVORITE PLACES
  ============================================================= */
  const pf = { city: '', cat: '', sort: 'prio', mine: false };
  $('#fCity').addEventListener('change', (e) => { pf.city = e.target.value; renderPlaces(); });
  $('#fCat').addEventListener('change', (e) => { pf.cat = e.target.value; renderPlaces(); });
  $('#fSort').addEventListener('change', (e) => { pf.sort = e.target.value; renderPlaces(); });
  $('#fMine').addEventListener('change', (e) => { pf.mine = e.target.checked; renderPlaces(); });

  function placeholderImg(cat) {
    const c = CATS[cat]?.color || '#8D99AE';
    return `<svg viewBox="0 0 84 84" aria-hidden="true"><rect width="84" height="84" fill="#EDF2F4"/><g filter="url(#wc)"><circle cx="38" cy="44" r="26" fill="${c}" opacity=".28"/><circle cx="52" cy="36" r="18" fill="#2B7574" opacity=".18"/></g>
      <path d="M0 66 L20 46 L32 56 L48 38 L62 52 L84 40 L84 84 L0 84Z" fill="#12484C" opacity=".22"/><text x="42" y="50" font-size="24" text-anchor="middle">${CATS[cat]?.icon || '📍'}</text></svg>`;
  }
  function placeImg(p) {
    if (p.img) return `<img src="${esc(p.img)}" alt="">`;
    if (p.thumb && ASSETS['thumb-' + p.thumb]) return `<img src="${ASSETS['thumb-' + p.thumb]}" alt="">`;
    return placeholderImg(p.cat);
  }
  const prioVal = (p) => { const v = S.voteState(p); return v.k === 'match' ? 0 : v.avg ?? (p.votes.AT ?? p.votes.NL ?? 9) + 3; };

  function renderPlaces(justMatched) {
    const d = D(), me = S.who;
    const st = d.places.map(S.voteState);
    const cnt = (k) => st.filter((s) => s.k === k).length;
    $('#strip').innerHTML = `<span class="pill" style="color:var(--jade)">🟢 ${cnt('green')} green</span><span class="pill" style="color:#8a6a10">🟡 ${cnt('yellow')} yellow</span>
      <span class="pill" style="color:var(--red)">🔴 ${cnt('red')} red</span><span class="pill">⚪ ${cnt('wait') + cnt('none')} waiting</span>
      <span class="pill" style="background:var(--cin);color:#fff">印 ${cnt('match')} matches</span>${exampleTag()}`;
    $('#fCity').innerHTML = cityOpts(pf.city, true); $('#fCat').innerHTML = catOpts(pf.cat, true);
    let list = d.places.filter((p) => (!pf.city || p.city === pf.city) && (!pf.cat || p.cat === pf.cat) && (!pf.mine || p.votes[me] == null));
    if (pf.sort === 'prio') list.sort((a, b) => prioVal(a) - prioVal(b));
    if (pf.sort === 'new') list.reverse();
    if (pf.sort === 'city') list.sort((a, b) => (S.city(a.city)?.order || 99) - (S.city(b.city)?.order || 99));
    const vote = (p, who) => {
      const v = p.votes[who], mine = who === me;
      return `<div class="vote ${who}"><div class="who-l">${who}</div><div class="val">${v ?? '–'}</div>
        ${mine ? `<div class="picker" role="group" aria-label="Your vote for ${esc(p.title)}">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-vote="${p.id}" data-v="${n}" aria-pressed="${v === n}" aria-label="${n}">${n}</button>`).join('')}<button type="button" data-vote="${p.id}" data-v="" aria-pressed="${v == null}" aria-label="undecided" title="undecided">?</button></div>`
          : `<div class="lock">🔒 ${who === 'AT' ? 'Alex' : 'Nico'}’s vote</div>`}</div>`;
    };
    $('#cards').innerHTML = list.map((p) => {
      const s = S.voteState(p), M = s.k === 'match';
      const ev = p.eventId && d.events.find((e) => e.id === p.eventId);
      const priceTxt = Number(p.price) > 0 ? `${p.cur === 'CNY' ? '¥' : '€'}${p.price} ${p.per === 'pp' ? 'pp' : 'both'}` : 'free / not set';
      return `<article class="ticket ${s.k} ${justMatched === p.id && !reduced ? 'just-matched' : ''}" data-id="${p.id}" aria-label="${esc(p.title)}, ${s.label}">
        <div class="t-main"><div class="t-img">${placeImg(p)}</div>
          <div class="t-body"><div class="t-title">${esc(p.title)}</div>
            <div class="t-meta"><span class="dot" style="background:${M ? '#fff' : CATS[p.cat].color};width:8px;height:8px"></span>${CATS[p.cat].icon} ${CATS[p.cat].label} · <span style="color:${M ? '#fff' : cityColor(p.city)};font-weight:600">${esc(cityName(p.city) || 'no city')}</span> · by ${p.createdBy}</div>
            <div class="t-desc">${esc(p.desc)}</div>
            <div class="t-foot"><span class="price">${priceTxt}</span>${p.link ? `<a href="${esc(p.link)}" target="_blank" rel="noopener">🔗 link</a>` : ''}
              ${ev ? `<span>📅 ${ev.date ? fmtD(ev.date) + (ev.start ? ' ' + ev.start : '') : 'to schedule'}</span>` : ''}${ev?.noLongerMatch ? '<span class="nlm-tag">no longer a match</span>' : ''}
              <span class="t-actions">${ev ? '' : `<button type="button" data-sched="${p.id}">+ Kalender</button>`}<button type="button" data-editp="${p.id}" aria-label="Edit ${esc(p.title)}">✎</button><button type="button" data-delp="${p.id}" aria-label="Delete ${esc(p.title)}">🗑</button></span></div></div></div>
        <div class="t-stub">${vote(p, 'AT')}${vote(p, 'NL')}<div class="badge">${M ? '<span class="seal">印 Match</span>' : s.label}</div></div></article>`;
    }).join('') + (list.length ? '' : '<div class="empty glass">No places match these filters.</div>') + '<button type="button" class="new-ticket" id="newTicket">+ New ticket</button>';
    $('#newTicket').onclick = () => editPlace(null);
  }
  $('#cards').addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.vote) {
      const v = b.dataset.v === '' ? null : Number(b.dataset.v);
      const id = b.dataset.vote;
      const added = S.vote(id, S.who, v);
      const p = D().places.find((x) => x.id === id);
      if (S.isMatch(p)) {
        renderPlaces(id);
        const ev = D().events.find((x) => x.id === p.eventId);
        if (added) toast(`印 Match! “${p.title}” ${ev.date ? 'added to the Kalender on ' + fmtD(ev.date) : 'added to “To schedule”'} and to the map`);
      } else if (p.eventId) toast('Vote saved. The Kalender event stays, tagged “no longer a match”.');
    }
    if (b.dataset.sched) { const ev = S.scheduleManually(b.dataset.sched); toast(ev.date ? `Added to the Kalender on ${fmtD(ev.date)}` : 'Added to “To schedule” in the Kalender'); }
    if (b.dataset.editp) editPlace(b.dataset.editp);
    if (b.dataset.delp) {
      const p = D().places.find((x) => x.id === b.dataset.delp);
      const ev = p.eventId && D().events.find((x) => x.id === p.eventId);
      if (await confirmBox(`Delete “${esc(p.title)}”?`, `The ticket and both votes are removed.${ev ? ' Its Kalender event <b>stays</b> (you can delete it there).' : ''}${p.costId ? ' Its cost stays in the Budget.' : ''}`)) { S.deletePlace(p.id); toast('Place deleted'); }
    }
  });

  async function editPlace(id) {
    const d = D(), isNew = !id;
    const p = isNew ? { id: S.uid('p'), title: '', city: '', cat: 'actividades', desc: '', link: '', notes: '', price: '', cur: 'EUR', per: 'pp', date: '', time: '', createdBy: S.who, votes: { AT: null, NL: null }, img: '', thumb: '', eventId: '', costId: '' }
      : JSON.parse(JSON.stringify(d.places.find((x) => x.id === id)));
    const r = await modal(`<h3>${isNew ? 'New ticket' : 'Edit ticket'}</h3>
      <label>Title<input name="title" required value="${esc(p.title)}"></label>
      <div class="grid2"><label>City<select name="city">${cityOpts(p.city, false, true)}</select></label><label>Category<select name="cat">${catOpts(p.cat)}</select></label></div>
      <label>Description<textarea name="desc">${esc(p.desc)}</textarea></label>
      <div class="grid2"><label>Picture <span class="hint">(upload, saved on this device)</span><input type="file" accept="image/*" id="imgFile"></label>
        <label>…or picture link<input name="imgUrl" type="url" value="${p.img && !p.img.startsWith('data:') ? esc(p.img) : ''}" placeholder="https://"></label></div>
      <input type="hidden" name="img" value="${p.img && p.img.startsWith('data:') ? 'keep' : ''}"><div id="imgPrev">${p.img ? `<img class="img-prev" src="${esc(p.img)}" alt="">` : ''}</div>
      <label>Link (source or booking)<input name="link" type="url" value="${esc(p.link)}" placeholder="https://"></label>
      <div class="grid3"><label>Estimated price<input name="price" type="number" min="0" step="0.01" value="${p.price || ''}"></label>
        <label>Currency<select name="cur"><option ${p.cur !== 'CNY' ? 'selected' : ''}>EUR</option><option ${p.cur === 'CNY' ? 'selected' : ''}>CNY</option></select></label>
        <label>Per<select name="per"><option value="pp" ${p.per === 'pp' ? 'selected' : ''}>per person</option><option value="both" ${p.per === 'both' ? 'selected' : ''}>for both</option></select></label></div>
      <div class="grid2"><label>Preferred date <span class="hint">(optional)</span><input type="date" name="date" value="${p.date}" min="2027-04-16" max="2027-04-30"></label><label>Preferred time<input type="time" name="time" value="${p.time}"></label></div>
      <label>Notes<textarea name="notes">${esc(p.notes)}</textarea></label>
      <label>Your vote (${S.who}) <span class="hint">1 = must do · 5 = skip</span><select name="myvote"><option value="">undecided</option>${[1, 2, 3, 4, 5].map((n) => `<option ${p.votes[S.who] === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <div class="actions">${cancelBtn}<button class="btn" value="ok">${isNew ? 'Create ticket' : 'Save'}</button></div>`, (f) => {
      $('#imgFile', f).addEventListener('change', async (ev) => {
        const file = ev.target.files[0]; if (!file) return;
        const url = await shrink(file);
        f.elements.img.value = url; $('#imgPrev', f).innerHTML = `<img class="img-prev" src="${url}" alt="">`;
      });
    });
    if (!r) return;
    const f = r.fd;
    const img = f.img === 'keep' ? p.img : f.img ? f.img : f.imgUrl || (p.img && !p.img.startsWith('data:') ? '' : '');
    Object.assign(p, { title: f.title, city: f.city, cat: f.cat, desc: f.desc, link: f.link, notes: f.notes, price: Number(f.price) || 0, cur: f.cur, per: f.per, date: f.date, time: f.time, img: img || '' });
    p.votes[S.who] = f.myvote ? Number(f.myvote) : null;
    const added = S.savePlace(p);
    const c = p.costId && D().costs.find((k) => k.id === p.costId);
    if (c && c.status !== 'estimate' && Number(c.amount) !== p.price) toast('Saved. The Budget keeps the confirmed price (estimates never overwrite it).');
    else toast(added ? '印 Match! Added to the Kalender and the map' : isNew ? 'Ticket created' : 'Saved');
    if (added) renderPlaces(p.id);
  }
  function shrink(file) { // keep localStorage small: max 520px JPEG
    return new Promise((res) => {
      const fr = new FileReader();
      fr.onload = () => { const im = new Image(); im.onload = () => {
        const k = Math.min(1, 520 / Math.max(im.width, im.height)); const cv = document.createElement('canvas');
        cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
        res(cv.toDataURL('image/jpeg', .8)); }; im.src = fr.result; };
      fr.readAsDataURL(file);
    });
  }

  /* =============================================================
     BUDGET
  ============================================================= */
  function renderBudget() {
    const d = D(), b = S.budgetSummary();
    const est = b.rows.reduce((s, r) => s + r.est, 0);
    $('#totals').innerHTML = `
      <div class="glass"><div class="lab">Allocated · starting allocation</div><div class="big">${eur(b.total)}</div></div>
      <div class="glass"><div class="lab">Used (committed + paid)</div><div class="big" style="color:var(--teal)">${eur(b.used)}</div><div class="lab">+ ${eur(est)} in estimates, not counted yet</div></div>
      <div class="glass"><div class="lab">Remaining</div><div class="big" style="color:${b.remaining < 0 ? 'var(--red)' : 'var(--ink)'}">${eur(b.remaining)}</div>${exampleTag()}</div>`;
    const max = Math.max(1, ...b.rows.map((r) => Math.max(r.alloc, r.used + r.est)));
    $('#bars').innerHTML = b.rows.map((r) => {
      const C = CATS[r.k], over = r.alloc > 0 && r.used > r.alloc;
      return `<div class="bar-row ${over ? 'over' : ''}"><span>${C.icon} ${C.label}</span>
        <div class="bar-track" role="img" aria-label="${C.label}: ${eur(r.used)} used of ${eur(r.alloc)}">
          <div class="bar-alloc" style="width:${r.alloc / max * 100}%"></div>
          <div class="bar-est" style="left:${r.used / max * 100}%;width:${r.est / max * 100}%;background-color:${C.color}"></div>
          <div class="bar-used" style="width:${r.used / max * 100}%;background:${C.color}"></div></div>
        <span class="num">${r.alloc ? `${eur(r.used)} / ${eur(r.alloc)}` : 'not set up'}${over ? ' ⚠' : ''}</span></div>`;
    }).join('');
    const linkName = (c) => {
      const p = c.placeId && d.places.find((x) => x.id === c.placeId), e = c.eventId && d.events.find((x) => x.id === c.eventId);
      return [p ? '📍 ' + p.title : '', e ? '📅 ' + (e.date ? fmtD(e.date) : 'to schedule') : ''].filter(Boolean).join(' · ') || 'not linked';
    };
    $('#costList').innerHTML = d.costs.map((c) => `<div class="cost" style="border-left-color:${CATS[c.cat].color}">
      <div class="lbl"><b>${esc(c.label)}</b><small>${CATS[c.cat].icon} ${CATS[c.cat].label} · ${esc(linkName(c))}</small></div>
      <div class="amt">${eur(S.toEur(c))}<small>${c.cur === 'CNY' ? '¥' + c.amount : '€' + c.amount}${c.per === 'pp' ? ' pp × 2' : ''}</small></div>
      <select data-cstatus="${c.id}" class="status-${c.status}" aria-label="Status of ${esc(c.label)}">${['estimate', 'committed', 'paid'].map((s) => `<option ${s === c.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <button type="button" class="icon-btn" data-cedit="${c.id}" aria-label="Edit ${esc(c.label)}">✎</button></div>`).join('') || '<div class="tray-empty">No costs yet.</div>';
    const rt = d.budget.rate;
    $('#rate').innerHTML = `Exchange rate: 1 EUR = <input type="number" step="0.01" min="0.01" id="rateVal" value="${rt.cnyPerEur}" aria-label="CNY per EUR"> CNY · as of <input type="date" id="rateDate" value="${rt.date}" style="width:auto" aria-label="Rate date"> <span class="hint">entered by hand, not a live rate</span>`;
    $('#rateVal').onchange = (e) => { const v = Number(e.target.value); if (v > 0) { d.budget.rate.cnyPerEur = v; S.commit(); } };
    $('#rateDate').onchange = (e) => { d.budget.rate.date = e.target.value; S.commit(); };
    const R = 36, L = 2 * Math.PI * R;
    $('#rings').innerHTML = b.rows.map((r) => {
      const C = CATS[r.k];
      if (!r.alloc) return `<div class="glass ring"><svg viewBox="0 0 96 96"><circle cx="48" cy="48" r="${R}" fill="none" stroke="rgba(14,41,49,.15)" stroke-width="9" stroke-dasharray="4 6"/><text x="48" y="52" text-anchor="middle" font-size="11" fill="#0E2931" opacity=".6">not set up</text></svg><div class="rname">${C.icon} ${C.label}</div><div class="rleft">no allocation</div></div>`;
      const pct = r.used / r.alloc, over = pct > 1, col = over ? '#B54949' : C.color;
      const reserve = r.k === 'colchon';
      return `<div class="glass ring ${over ? 'over' : ''}">${over ? '<span class="tag">over budget</span>' : ''}
        <svg viewBox="0 0 96 96" role="img" aria-label="${C.label}: ${Math.round(pct * 100)}% used"><circle cx="48" cy="48" r="${R}" fill="none" stroke="rgba(14,41,49,.08)" stroke-width="9"/>
        <circle cx="48" cy="48" r="${R}" fill="none" stroke="${col}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${Math.min(1, pct) * L} ${L}" transform="rotate(-90 48 48)"/>
        <text x="48" y="54" text-anchor="middle" font-family="Inter" font-size="17" font-weight="700" fill="${over ? '#B54949' : '#0E2931'}">${Math.round(pct * 100)}%</text></svg>
        <div class="rname">${C.icon} ${C.label}</div><div class="rleft">${over ? eur(r.used - r.alloc) + ' over' : eur(r.alloc - r.used) + ' left'}</div>${reserve ? '<div class="reserve">reserve, not spending</div>' : ''}</div>`;
    }).join('');
  }
  $('#costList').addEventListener('change', (e) => {
    const id = e.target.dataset.cstatus; if (!id) return;
    const c = D().costs.find((k) => k.id === id); c.status = e.target.value; S.saveCost(c);
    toast(`Status: ${c.status}. Counted once in “used”.`);
  });
  $('#costList').addEventListener('click', (e) => { const b = e.target.closest('[data-cedit]'); if (b) editCost(b.dataset.cedit); });
  $('#addCostBtn').addEventListener('click', () => editCost(null));
  async function editCost(id) {
    const d = D(), isNew = !id;
    const c = isNew ? { id: S.uid('k'), label: '', cat: 'extras', amount: '', cur: 'EUR', per: 'both', status: 'estimate', placeId: '', eventId: '' } : d.costs.find((k) => k.id === id);
    const r = await modal(`<h3>${isNew ? 'New cost' : 'Edit cost'}</h3>
      <label>What<input name="label" required value="${esc(c.label)}"></label>
      <div class="grid3"><label>Category<select name="cat">${CAT_ORDER.filter((k) => k !== 'colchon').map((k) => `<option value="${k}" ${k === c.cat ? 'selected' : ''}>${CATS[k].icon} ${CATS[k].label}</option>`).join('')}</select></label>
        <label>Amount<input type="number" name="amount" step="0.01" min="0" required value="${c.amount}"></label>
        <label>Currency<select name="cur"><option ${c.cur !== 'CNY' ? 'selected' : ''}>EUR</option><option ${c.cur === 'CNY' ? 'selected' : ''}>CNY</option></select></label></div>
      <div class="grid2"><label>Per<select name="per"><option value="both" ${c.per !== 'pp' ? 'selected' : ''}>for both</option><option value="pp" ${c.per === 'pp' ? 'selected' : ''}>per person (× 2)</option></select></label>
        <label>Status<select name="status">${['estimate', 'committed', 'paid'].map((s) => `<option ${s === c.status ? 'selected' : ''}>${s}</option>`).join('')}</select></label></div>
      <div class="grid2"><label>Linked event<select name="eventId"><option value="">—</option>${d.events.map((e) => `<option value="${e.id}" ${e.id === c.eventId ? 'selected' : ''}>${esc(e.title)}</option>`).join('')}</select></label>
        <label>Linked place<select name="placeId"><option value="">—</option>${d.places.map((p) => `<option value="${p.id}" ${p.id === c.placeId ? 'selected' : ''}>${esc(p.title)}</option>`).join('')}</select></label></div>
      <div class="hint">colchón is the reserve: move money out of it with “Transfer from colchón”.</div>
      <div class="actions">${isNew ? '' : '<button class="btn danger left" value="delete" formnovalidate>Delete</button>'}${cancelBtn}<button class="btn" value="ok">Save</button></div>`);
    if (!r) return;
    if (r.act === 'delete') { if (await confirmBox('Delete this cost?', `“${esc(c.label)}” is removed from the Budget. Linked places and events stay.`)) S.deleteCost(c.id); return; }
    const f = r.fd;
    Object.assign(c, { label: f.label, cat: f.cat, amount: Number(f.amount), cur: f.cur, per: f.per, status: f.status, eventId: f.eventId, placeId: f.placeId });
    // keep links two-way, one cost per event/place
    d.events.forEach((e) => { if (e.costId === c.id && e.id !== c.eventId) e.costId = ''; if (e.id === c.eventId) e.costId = c.id; });
    d.places.forEach((p) => { if (p.costId === c.id && p.id !== c.placeId) p.costId = ''; if (p.id === c.placeId) p.costId = c.id; });
    S.saveCost(c); toast('Cost saved');
  }
  $('#allocBtn').addEventListener('click', async () => {
    const a = D().budget.alloc;
    const r = await modal(`<h3>Starting allocation</h3><div class="hint">Rough planning numbers, not researched prices. Total budget for both of us.</div>
      <div class="grid3">${CAT_ORDER.map((k) => `<label>${CATS[k].icon} ${CATS[k].label}<input type="number" min="0" step="10" name="${k}" value="${a[k] || 0}"></label>`).join('')}</div>
      <div class="actions">${cancelBtn}<button class="btn" value="ok">Save</button></div>`);
    if (!r) return;
    CAT_ORDER.forEach((k) => { a[k] = Number(r.fd[k]) || 0; });
    S.commit(); toast(`Total budget now ${eur(Object.values(a).reduce((s, v) => s + v, 0))}`);
  });
  $('#transferBtn').addEventListener('click', async () => {
    const d = D(), eff = S.effectiveAlloc();
    const r = await modal(`<h3>Transfer from colchón</h3><div class="hint">The reserve is not spending. Moving money out of it is a transfer: the total stays ${eur(S.budgetSummary().total)}.</div>
      <div class="msg">Reserve available: <b>${eur(eff.colchon || 0)}</b>${d.budget.transfers.length ? `<ul>${d.budget.transfers.map((t) => `<li>${eur(t.amount)} → ${CATS[t.to].label}${t.note ? ' · ' + esc(t.note) : ''}</li>`).join('')}</ul>` : ''}</div>
      <div class="grid2"><label>To<select name="to">${CAT_ORDER.filter((k) => k !== 'colchon').map((k) => `<option value="${k}">${CATS[k].icon} ${CATS[k].label}</option>`).join('')}</select></label>
      <label>Amount (€)<input type="number" name="amount" min="1" max="${Math.max(1, eff.colchon || 0)}" step="1" required></label></div>
      <label>Note<input name="note"></label>
      <div class="actions">${d.budget.transfers.length ? '<button class="btn ghost left" value="undo" formnovalidate>Undo last transfer</button>' : ''}${cancelBtn}<button class="btn" value="ok">Transfer</button></div>`);
    if (!r) return;
    if (r.act === 'undo') { d.budget.transfers.pop(); S.commit(); toast('Last transfer undone'); return; }
    d.budget.transfers.push({ id: S.uid('x'), from: 'colchon', to: r.fd.to, amount: Number(r.fd.amount), note: r.fd.note });
    S.commit(); toast(`Moved ${eur(Number(r.fd.amount))} from colchón to ${CATS[r.fd.to].label}`);
  });

  /* =============================================================
     NEXT STEPS
  ============================================================= */
  const ns = { tab: 'todos', filter: 'all' };
  $$('.next-head .seg button').forEach((b) => b.addEventListener('click', () => {
    ns.tab = b.dataset.tab; $$('.next-head .seg button').forEach((x) => x.classList.toggle('on', x === b)); renderNext();
  }));
  function renderNext() {
    const d = D(), me = S.who, today = new Date().toISOString().slice(0, 10);
    const list = d[ns.tab];
    if (ns.tab === 'links') {
      $('#progress').innerHTML = `${list.length} links`;
      $('#nextFilters').innerHTML = '';
      $('#nextList').innerHTML = list.map((l) => `<div class="todo" style="grid-template-columns:24px 1fr auto"><span>🔗</span>
        <span class="tt"><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.title)}</a>${l.title.startsWith('Example') ? ' <span class="example">example</span>' : ''}<small>${esc(l.note || l.url)}</small></span>
        <button type="button" class="del" data-del="${l.id}" aria-label="Delete ${esc(l.title)}">🗑</button></div>`).join('') || '<div class="tray-empty">No links yet.</div>';
      $('#nextAdd').innerHTML = `<input name="title" placeholder="Link name (e.g. Embassy)" required aria-label="Link name"><input name="url" type="url" placeholder="https://" required aria-label="URL" style="flex:1;min-width:160px"><button class="btn">+ Add</button>`;
      return;
    }
    const filt = (t) => ns.filter === 'all' || (ns.filter === 'mine' ? t.owner === me || t.owner === 'both' : t.owner === ns.filter || t.owner === 'both');
    const shown = list.filter(filt);
    const done = list.filter((t) => t.done).length;
    $('#progress').innerHTML = `${done} / ${list.length} done<div class="track"><div class="fill" style="width:${list.length ? done / list.length * 100 : 0}%"></div></div>`;
    $('#nextFilters').innerHTML = [['all', 'all'], ['mine', 'mine'], ['NL', 'Nico’s'], ['AT', 'Alex’s']].map(([k, l]) => `<button type="button" data-nf="${k}" class="${ns.filter === k ? 'on' : ''}">${l}</button>`).join('');
    $('#nextList').innerHTML = shown.map((t) => `<div class="todo ${t.done ? 'done' : ''}">
      <button type="button" class="chkb" data-tog="${t.id}" role="checkbox" aria-checked="${t.done}" aria-label="${t.done ? 'Reopen' : 'Complete'}: ${esc(t.title)}">${t.done ? '✓' : ''}</button>
      <span class="tt"><a href="#" data-tedit="${t.id}" style="color:inherit;text-decoration:none">${esc(t.title)}</a>${t.suggestion ? ' <span class="example">suggestion</span>' : ''}${t.notes || t.link ? `<small>${esc(t.notes)}${t.link ? ` · <a href="${esc(t.link)}" target="_blank" rel="noopener">link</a>` : ''}</small>` : ''}</span>
      <button type="button" class="owner ${t.owner}" data-own="${t.id}" title="Click to reassign" style="border:0;cursor:pointer">${t.owner}</button>
      ${ns.tab === 'todos' ? `<span class="due ${!t.done && t.due && t.due < today ? 'late' : ''}">${t.due ? fmtD(t.due) + ' ' + t.due.slice(0, 4) : ''}</span>` : '<span></span>'}
      <button type="button" class="del" data-del="${t.id}" aria-label="Delete ${esc(t.title)}">🗑</button></div>`).join('') || '<div class="tray-empty">Nothing here.</div>';
    $('#nextAdd').innerHTML = `<input name="title" placeholder="${ns.tab === 'todos' ? 'New to-do…' : 'Add to the packing list…'}" required aria-label="Title">
      <select name="owner" aria-label="Owner">${ownerOpts(me)}</select>${ns.tab === 'todos' ? '<input type="date" name="due" aria-label="Due date">' : ''}<button class="btn">+ Add</button>`;
  }
  $('#nextFilters').addEventListener('click', (e) => { const b = e.target.closest('[data-nf]'); if (b) { ns.filter = b.dataset.nf; renderNext(); } });
  $('#nextList').addEventListener('click', async (e) => {
    const d = D(), list = d[ns.tab];
    const tog = e.target.closest('[data-tog]'), own = e.target.closest('[data-own]'), del = e.target.closest('[data-del]'), ed = e.target.closest('[data-tedit]');
    if (tog) { const t = list.find((x) => x.id === tog.dataset.tog); t.done = !t.done; S.upsert(ns.tab, t); }
    if (own) { const t = list.find((x) => x.id === own.dataset.own); t.owner = { AT: 'NL', NL: 'both', both: 'AT' }[t.owner]; S.upsert(ns.tab, t); toast(`Assigned to ${t.owner}`); }
    if (del) { const t = list.find((x) => x.id === del.dataset.del); if (await confirmBox(`Delete “${esc(t.title)}”?`, 'This cannot be undone.')) S.remove(ns.tab, t.id); }
    if (ed) {
      e.preventDefault();
      const t = list.find((x) => x.id === ed.dataset.tedit);
      const r = await modal(`<h3>Edit</h3><label>Title<input name="title" required value="${esc(t.title)}"></label>
        <div class="grid2"><label>Owner<select name="owner">${ownerOpts(t.owner)}</select></label>${ns.tab === 'todos' ? `<label>Due<input type="date" name="due" value="${t.due || ''}"></label>` : ''}</div>
        <label>Notes<textarea name="notes">${esc(t.notes || '')}</textarea></label><label>Link<input type="url" name="link" value="${esc(t.link || '')}"></label>
        <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="done" ${t.done ? 'checked' : ''} style="width:auto"> done</label>
        <div class="actions">${cancelBtn}<button class="btn" value="ok">Save</button></div>`);
      if (!r) return;
      Object.assign(t, { title: r.fd.title, owner: r.fd.owner, due: r.fd.due ?? t.due, notes: r.fd.notes, link: r.fd.link, done: !!r.fd.done, suggestion: false });
      S.upsert(ns.tab, t);
    }
  });
  $('#nextAdd').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    if (ns.tab === 'links') S.upsert('links', { id: S.uid('l'), title: f.title.trim(), url: f.url.trim(), note: '' });
    else S.upsert(ns.tab, { id: S.uid('t'), title: f.title.trim(), owner: f.owner, due: f.due || '', done: false, notes: '', link: '', suggestion: false });
    toast('Added');
  });

  /* =============================================================
     boot
  ============================================================= */
  function renderAll() {
    renderTop(); renderHome(); renderCal(); renderPlaces(); renderBudget(); renderNext();
    $('#mapPop').hidden = true;
  }
  S.on(renderAll);
  renderAll();
  probeAssets().then(() => { applyArtLayers(); renderPlaces(); });
})();
