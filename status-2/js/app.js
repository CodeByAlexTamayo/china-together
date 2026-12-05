/* =================================================================
   app.js: renders all 5 sections from `store` and wires the UI.
================================================================= */
(function () {
  const S = window.store;
  const { CATS, CAT_ORDER } = S;
  Object.keys(CATS).forEach((k) => { CATS[k].icon = `<svg class="ci" aria-hidden="true" style="color:${CATS[k].color === '#CDD2D6' ? '#8A949C' : CATS[k].color}"><use href="#c-${k}"/></svg>`; });
  const D = () => S.data;
  const svgI = (id, color) => `<svg class="ci" aria-hidden="true" style="color:${color}"><use href="#${id}"/></svg>`;
  const isTrain = (e) => /train|zug|tren|rail|bahn|高铁|火车/i.test(e.title || '');
  // each kind of event has its own colour, so a day reads at a glance
  const TYPES = {
    flight: { color: '#2F6FB0', icon: 'c-vuelos', label: 'flight' },
    train: { color: '#2E8C9A', icon: 'c-train', label: 'train' },
    hotel: { color: '#6C5FA7', icon: 'c-hoteles', label: 'hotel' },
    activity: { color: '#C0392B', icon: 'c-actividades', label: 'activity' },
    restaurant: { color: '#D9822B', icon: 'c-comida', label: 'restaurant' },
    extra: { color: '#6B7680', icon: 'c-extras', label: 'extra' },
  };
  const typeOf = (e) => (e.cat === 'vuelos' ? (isTrain(e) ? 'train' : 'flight') : e.cat === 'hoteles' ? 'hotel' : e.cat === 'comida' ? 'restaurant' : e.cat === 'actividades' ? 'activity' : 'extra');
  const iconFor = (e) => { const t = TYPES[typeOf(e)]; return svgI(t.icon, t.color); };
  const typeLabel = (e) => TYPES[typeOf(e)].label;
  // Google Maps code: an Open Location Code ("plus code") + coordinates, both open Google Maps
  const OLC = '23456789CFGHJMPQRVWX';
  function plusCode(lat, lng) {
    let la = Math.min(89.9999999, Math.max(-90, lat)) + 90, lo = ((lng + 180) % 360 + 360) % 360, res = 20; const out = [];
    for (let i = 0; i < 5; i++) { const a = Math.floor(la / res), b = Math.floor(lo / res); out.push(OLC[a], OLC[b]); la -= a * res; lo -= b * res; res /= 20; }
    return out.slice(0, 8).join('') + '+' + out.slice(8).join('');
  }
  const dms = (v, pos, neg) => { const a = Math.abs(v), d = Math.floor(a), m = Math.round((a - d) * 60); return `${d}°${String(m).padStart(2, '0')}′ ${v >= 0 ? pos : neg}`; };
  const mapsUrl = (q) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
  const geoTag = (lat, lng, q) => lat != null
    ? `<a class="geo" href="${mapsUrl(lat.toFixed(5) + ',' + lng.toFixed(5))}" target="_blank" rel="noopener" title="Open in Google Maps"><svg class="ico sm"><use href="#i-geo"/></svg><span><b>${plusCode(lat, lng)}</b> ${dms(lat, 'N', 'S')} · ${dms(lng, 'E', 'W')}</span></a>`
    : `<a class="geo" href="${mapsUrl(q)}" target="_blank" rel="noopener" title="Open in Google Maps"><svg class="ico sm"><use href="#i-geo"/></svg><span><b>Google Maps</b> ${esc(q)}</span></a>`;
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
  const catOpts = (sel, withAll) => (withAll ? '<option value="">All categories</option>' : '') + CAT_ORDER.map((k) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${CATS[k].icon} ${CATS[k].label}</option>`).join('');
  const cityOpts = (sel, withAll, withNone) => (withAll ? '<option value="">All cities</option>' : '') + (withNone ? '<option value="">no city</option>' : '') +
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
  const ASSET_LIST = ['city-beijing', 'city-xian', 'city-chengdu', 'city-shanghai', 'hero', 'map-wash', 'stroke-blue', 'wash-green', 'dragon', 'budget-lines', 'wash-teal', 'river',
    'thumb-terracotta', 'thumb-forbidden', 'thumb-bund', 'thumb-tea', 'thumb-panda', 'thumb-duck', 'thumb-summer'];
  const ASSET_V = '4';   // bump when a picture is replaced, so browsers fetch the new file
  function probeAssets() {
    return Promise.all(ASSET_LIST.map((name) => new Promise((res) => {
      const img = new Image();
      img.onload = () => { ASSETS[name] = img.src; res(); };
      img.onerror = () => res(); // keep the SVG placeholder
      img.src = 'assets/' + name + '.webp?v=' + ASSET_V;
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
  // one long page: the jump links are optional shortcuts (a dropdown on phones)
  const nav = $('#navLinks'), jb = $('#jumpBtn');
  const closeJump = () => { nav.classList.remove('open'); jb.setAttribute('aria-expanded', 'false'); };
  jb.addEventListener('click', () => { const o = nav.classList.toggle('open'); jb.setAttribute('aria-expanded', String(o)); });
  nav.addEventListener('click', closeJump);
  document.addEventListener('click', (e) => { if (!nav.contains(e.target) && !jb.contains(e.target)) closeJump(); });
  const go = (id) => $('#' + id)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  // top bar turns to paper once the cover has scrolled away; current section is marked in the links
  const topbar = $('#topbar');
  const onScroll = () => topbar.classList.toggle('solid', window.scrollY > window.innerHeight * 0.6);
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting) $$('a', nav).forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id));
    }), { rootMargin: '-45% 0px -50% 0px' });
    $$('main > section').forEach((sec) => io.observe(sec));
  }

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
      [matches, '印 matches', '#places'], [sched, 'events', '#kalender'], [eur(b.remaining), 'budget left', '#budget'], [`${done}/${d.todos.length}`, 'to-dos', '#next'],
    ].map(([n, l, h]) => `<a class="stat" href="${h}"><b>${n}</b><span>${l}</span></a>`).join('');
    renderUpNext();
    renderMap();
    renderCities();
  }

  // "Up next": the few things that need attention, so the phone answers "what now?" at a glance
  function renderUpNext() {
    const d = D(), me = S.who, t = new Date().toISOString().slice(0, 10);
    const todos = d.todos.filter((x) => !x.done && (x.owner === me || x.owner === 'both'))
      .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999')).slice(0, 3);
    const nextEv = d.events.filter((e) => e.date && e.date >= t).sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')))[0];
    const waiting = d.places.filter((p) => p.votes[me] == null).length;
    const rows = [
      ...todos.map((x) => `<button type="button" class="un-row" data-go="#next"><svg class="ico"><use href="#i-check"/></svg><span>${esc(x.title)}<small>${x.owner === 'both' ? 'both of you' : 'yours'}</small></span><span class="when ${x.due && x.due < t ? 'late' : ''}">${x.due ? fmtD(x.due) : ''}</span></button>`),
      waiting ? `<button type="button" class="un-row" data-go="#places"><svg class="ico"><use href="#i-pin"/></svg><span>${waiting} ${waiting === 1 ? 'place waits' : 'places wait'} for your vote</span><span class="when"></span></button>` : '',
      nextEv ? `<button type="button" class="un-row" data-go="#kalender"><svg class="ico"><use href="#i-cal"/></svg><span>${esc(nextEv.title)}<small>first in the Kalender</small></span><span class="when">${fmtD(nextEv.date)}${nextEv.start ? ' ' + nextEv.start : ''}</span></button>` : '',
    ].join('');
    $('#upNext').innerHTML = `<div class="kicker">For ${me === 'AT' ? 'Alex' : 'Nico'}</div><h3>Up next</h3><div class="un-list">${rows || '<div class="tray-empty">All clear. Enjoy the planning.</div>'}</div>`;
  }
  $('#upNext').addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go.slice(1)); });

  function renderMap() {
    const M = window.chinaMap, d = D();
    const pad = 14;
    const svg = $('#map');
    svg.setAttribute('viewBox', `${-pad} ${-pad} ${M.width + pad * 2} ${M.height + pad * 2}`);
    const cities = [...d.cities].sort((a, b) => a.order - b.order);
    $('#mapTitle').textContent = `${cities.length} ${cities.length === 1 ? 'city' : 'cities'}, ${S.TRIP_DAYS} days`;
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
        dots.push(`<circle class="mdot" cx="${(x + Math.cos(ang) * 15).toFixed(1)}" cy="${(y + Math.sin(ang) * 15).toFixed(1)}" r="3.4" fill="var(--cin)"><title>${esc(p.title)} · 印 Match</title></circle>`);
      });
    });
    svg.innerHTML = `
      ${M.paths.map((p) => `<path class="land" d="${p}"/>`).join('')}
      ${route ? `<path class="route ink-draw in" d="${route}"/>` : ''}
      ${cities.map((c) => {
        const [x, y] = P(c); const left = x > M.width - 70;
        return `<g class="marker ${selCity === c.id ? 'sel' : ''}" tabindex="0" role="button" aria-label="${esc(c.name)}: show plans and hotels" aria-pressed="${selCity === c.id}" data-city="${c.id}">
          <circle class="halo" cx="${x}" cy="${y}" r="16"/>
          <circle class="node" cx="${x}" cy="${y}" r="9"/>
          ${c.order ? `<text class="order" x="${x}" y="${y + 3.3}">${c.order}</text>` : ''}
          <text class="label" x="${left ? x - 15 : x + 15}" y="${y + 4}" text-anchor="${left ? 'end' : 'start'}">${esc(c.name.toUpperCase())}</text>
        </g>`;
      }).join('')}
      ${dots.join('')}`;
    $('#mapLegend').innerHTML = `<span><i class="node-k"></i>stops in order · tap a city</span><span><i class="dot" style="background:var(--cin);width:6px;height:6px"></i>印 matched place</span>`;
    $$('.marker', svg).forEach((g) => {
      const open = () => selectCity(g.dataset.city);
      g.addEventListener('click', open);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
  }
  const nightsOf = (c) => (c.from && c.to ? Math.round((Date.UTC(...parts(c.to).map((v, i) => i === 1 ? v - 1 : v)) - Date.UTC(...parts(c.from).map((v, i) => i === 1 ? v - 1 : v))) / 86400000) : 0);
  let selCity = null;
  const slug = (n) => n.toLowerCase().replace(/[^a-z]/g, '');
  function selectCity(id) {
    selCity = selCity === id ? null : id;
    renderMap(); renderCities();
    if (selCity) requestAnimationFrame(() => $('#cityDetail').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' }));
  }
  function cityPic(c) {
    const a = ASSETS['city-' + slug(c.name)];
    return a ? `<img src="${a}" alt="" loading="lazy">` : `<svg viewBox="0 0 160 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="160" height="200" fill="#3F4750"/><path d="M0 150 L40 110 L62 128 L96 90 L124 118 L160 100 L160 200 L0 200Z" fill="#2A3036"/></svg>`;
  }
  function renderCities() {
    const d = D(), cs = [...d.cities].sort((a, b) => (a.order || 99) - (b.order || 99) || (a.from || '').localeCompare(b.from || ''));
    $('#coverRoute').innerHTML = cs.map((c) => `<span>${esc(c.name)}</span>`).join('<i aria-hidden="true"></i>');
    $('#cities').innerHTML = cs.map((c, i) => {
      const hotel = d.events.find((e) => e.cat === 'hoteles' && e.date && e.date >= (c.from || '~') && e.date <= (c.to || ''));
      const places = d.places.filter((p) => p.city === c.id), matched = places.filter(S.isMatch).length;
      const evs = d.events.filter((e) => e.city === c.id && e.date && e.cat !== 'hoteles').length;
      const n = nightsOf(c);
      return `<article class="city ${selCity === c.id ? 'sel' : ''}" style="--c:${c.color}" data-city="${c.id}">
        <button type="button" class="city-hit" data-city="${c.id}" aria-pressed="${selCity === c.id}" aria-label="${esc(c.name)}: show plans and hotels"></button>
        <span class="city-node" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
        <div class="city-pic">${cityPic(c)}</div>
        <div class="city-over">
          <span class="city-when">${c.from ? `${fmtD(c.from)} – ${fmtD(c.to)}` : 'no dates yet'} · ${n} ${n === 1 ? 'night' : 'nights'}</span>
          <span class="city-name">${esc(c.name)}</span>
          <span class="city-zh">${esc(c.zh || '')}</span>
          <span class="city-facts"><span>${svgI('c-hoteles', '#fff')}${hotel ? esc(hotel.title) : 'no hotel yet'}</span><span>${evs} plans · ${matched} 印</span></span>
          ${geoTag(c.lat, c.lon, c.name + ', China')}
        </div></article>`;
    }).join('');
    $$('#cities .city-hit').forEach((b) => b.addEventListener('click', () => selectCity(b.dataset.city)));
    renderCityDetail();
  }
  function renderCityDetail() {
    const box = $('#cityDetail'), c = selCity && S.city(selCity);
    if (!c) { box.hidden = true; box.innerHTML = ''; return; }
    const d = D();
    const inCity = (e) => e.city === c.id || (!e.city && e.date && c.from && e.date >= c.from && e.date < c.to);
    const hotels = d.events.filter((e) => e.cat === 'hoteles' && inCity(e)).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    const evs = d.events.filter((e) => e.cat !== 'hoteles' && e.date && inCity(e)).sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')));
    const places = d.places.filter((p) => p.city === c.id).sort((a, b) => prioVal(a) - prioVal(b));
    const row = (e) => `<button type="button" class="cd-row" data-edit="${e.id}"><span class="pr-ico" style="--c:${evColor(e)}">${iconFor(e)}</span><span class="pr-main"><b>${esc(e.title)}</b><small>${typeLabel(e)} · ${fmtD(e.date, true)}${e.endDate ? ' – ' + fmtD(e.endDate, true) : ''}</small></span><span class="pr-time">${e.start && !isStay(e) ? e.start : ''}</span></button>`;
    box.style.setProperty('--c', c.color);
    box.innerHTML = `<div class="cd-head"><div><div class="kicker">${c.from ? `${fmtD(c.from, true)} – ${fmtD(c.to, true)} · ${nightsOf(c)} nights` : 'no dates yet'}</div><h3>${esc(c.name)} <span class="zh">${esc(c.zh || '')}</span></h3></div><button type="button" class="icon-btn" data-close aria-label="Close ${esc(c.name)}">×</button></div>
      <div class="cd-cols">
        <div><div class="cd-title">Hotels</div>${hotels.map(row).join('') || '<div class="tray-empty">No hotel yet.</div>'}</div>
        <div><div class="cd-title">Activities, food &amp; travel</div>${evs.map(row).join('') || '<div class="tray-empty">Nothing planned here yet.</div>'}</div>
        <div><div class="cd-title">Saved places</div>${places.map((p) => `<div class="cd-place"><span>${S.isMatch(p) ? '<b class="seal-s">印</b>' : '<i class="dot" style="background:var(--line-2)"></i>'}</span><span>${esc(p.title)}<small>${S.voteState(p).label}</small></span></div>`).join('') || '<div class="tray-empty">No places saved.</div>'}</div>
      </div>`;
    box.hidden = false;
    $('[data-close]', box).onclick = () => selectCity(c.id);
    $$('[data-edit]', box).forEach((b) => b.addEventListener('click', () => editEvent(b.dataset.edit)));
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
      <label>Add a city <select name="add"><option value="">None</option>${lib.map((l) => `<option>${esc(l.name)}</option>`).join('')}</select></label>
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
     KALENDER: Trip · Month · Week · Day
     Phone: Trip becomes a day-by-day agenda, Week fits one screen,
     Month shows dots and the tapped day's list underneath.
  ============================================================= */
  const DATES = S.tripDates();
  const todayISO = () => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`; };
  const inTrip = (iso) => iso >= DATES[0] && iso <= DATES[DATES.length - 1];
  const mondayOf = (iso) => S.addDays(iso, -((dow(iso) + 6) % 7));
  const WEEKS = [...new Set(DATES.map(mondayOf))];
  const MONTHS = ['2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05'];
  const TRIP_MONTH = '2027-04'; // shown as the trip weeks only, so every day is big
  const MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const narrow = matchMedia('(max-width: 760px)');
  narrow.addEventListener('change', () => renderCal());
  const t0 = todayISO();
  const cal = { view: 'month', week: 0, day: inTrip(t0) ? DATES.indexOf(t0) : 0, month: inTrip(t0) ? t0.slice(0, 7) : '2027-04', sel: inTrip(t0) ? t0 : DATES[0] };
  cal.week = Math.max(0, WEEKS.indexOf(mondayOf(DATES[cal.day])));
  let HOUR = 40, H0 = 0;
  const HINTS = {
    trip: 'Tap an event to edit · tap a date to open the day',
    month: 'Tap a day to see its plan · dotted = to-do due',
    week: 'Tap an event to edit',
    day: 'Tap an event to edit',
  };
  const DESK_HINT = ' · drag events to another day or time';

  $$('.cal-toolbar .seg button').forEach((b) => b.addEventListener('click', () => { cal.view = b.dataset.view; syncSeg(); renderCal(); }));
  $('#addEventBtn').addEventListener('click', () => editEvent(null, cal.view === 'day' ? DATES[cal.day] : cal.view === 'month' && inTrip(cal.sel) ? cal.sel : ''));
  function syncSeg() { $$('.cal-toolbar .seg button').forEach((x) => x.classList.toggle('on', x.dataset.view === cal.view)); }
  function openDay(iso) { const i = DATES.indexOf(iso); if (i < 0) return; cal.view = 'day'; cal.day = i; syncSeg(); renderCal(); go('kalender'); }

  function evColor(e) { return TYPES[typeOf(e)].color; }
  const isStay = (e) => e.endDate && e.endDate > e.date;
  function chipHTML(e) {
    const p = e.placeId && D().places.find((x) => x.id === e.placeId);
    const m = p && S.isMatch(p);
    return `<div class="chip ${m ? 'match' : ''} ${e.noLongerMatch ? 'nlm' : ''}" tabindex="0" role="button" data-ev="${e.id}" style="border-left-color:${evColor(e)}"
      title="${esc(e.title)}${e.start ? ' · ' + e.start + '–' + e.end : ''}${e.noLongerMatch ? ' · no longer a match' : ''}">
      ${e.start ? `<span class="t">${e.start}</span>` : ''}<span>${iconFor(e)}${esc(e.title)}${m ? ' 印' : ''}</span></div>`;
  }
  const dayEvents = (iso) => D().events.filter((e) => e.date === iso && !isStay(e)).sort((a, b) => (a.start || '').localeCompare(b.start || ''));
  const stayOn = (iso) => D().events.filter((e) => isStay(e) && iso >= e.date && iso < e.endDate);
  const navBtns = (label, prevOk, nextOk, what) => `<button type="button" data-step="-1" aria-label="Previous ${what}" ${prevOk ? '' : 'disabled'}><svg class="ico"><use href="#i-left"/></svg></button><span class="lbl">${label}</span><button type="button" data-step="1" aria-label="Next ${what}" ${nextOk ? '' : 'disabled'}><svg class="ico"><use href="#i-right"/></svg></button>`;

  function renderCal() {
    const nav = $('#calNav'), body = $('#calBody');
    $('#calHint').textContent = HINTS[cal.view] + (narrow.matches || !matchMedia('(pointer: fine)').matches ? '' : DESK_HINT);
    if (cal.view === 'trip') { nav.innerHTML = `<span class="lbl">16 – 30 April · 15 days</span>`; body.innerHTML = narrow.matches ? tripAgenda() : tripGrid(); }
    else if (cal.view === 'month') { const mi = MONTHS.indexOf(cal.month); const [y, m] = parts(cal.month + '-01'); nav.innerHTML = navBtns(cal.month === TRIP_MONTH ? `Trip weeks · ${fmtD(WEEKS[0])} – ${fmtD(S.addDays(WEEKS[WEEKS.length - 1], 6))}` : `${MONTH_LONG[m - 1]} ${y}`, mi > 0, mi < MONTHS.length - 1, 'month'); body.innerHTML = monthView(); }
    else if (cal.view === 'week') { const ws = WEEKS[cal.week]; nav.innerHTML = navBtns(`${fmtD(ws)} – ${fmtD(S.addDays(ws, 6))}`, cal.week > 0, cal.week < WEEKS.length - 1, 'week'); body.innerHTML = hourGrid(Array.from({ length: 7 }, (_, i) => S.addDays(ws, i)), true); }
    else { const iso = DATES[cal.day], c = S.cityForDate(iso); nav.innerHTML = navBtns(`${fmtD(iso, true)}${c ? ' · ' + esc(c.name) : ''}`, cal.day > 0, cal.day < DATES.length - 1, 'day'); body.innerHTML = hourGrid([iso], false); }
    // restart the fade so a view change reads as a change
    body.style.animation = 'none'; body.offsetHeight; body.style.animation = '';
    $$('[data-step]', nav).forEach((b) => b.addEventListener('click', () => {
      const s = Number(b.dataset.step);
      if (cal.view === 'week') cal.week = Math.min(WEEKS.length - 1, Math.max(0, cal.week + s));
      else if (cal.view === 'month') cal.month = MONTHS[Math.min(MONTHS.length - 1, Math.max(0, MONTHS.indexOf(cal.month) + s))];
      else cal.day = Math.min(DATES.length - 1, Math.max(0, cal.day + s));
      renderCal();
    }));
    $$('[data-goday]', body).forEach((b) => b.addEventListener('click', () => openDay(b.dataset.goday)));
    $$('[data-msel]', body).forEach((b) => b.addEventListener('click', (e) => { if (e.target.closest('[data-ev]') && !narrow.matches) return; cal.sel = b.dataset.msel; renderCal(); }));
    const hs = $('#hoursScroll'); if (hs && !hs.classList.contains('fit')) hs.scrollTop = Math.max(0, (7 - H0) * HOUR);
    renderPlanPanel();
  }

  function tripGrid() {
    const d = D();
    const hotels = d.events.filter((e) => e.date && isStay(e)).sort((a, b) => a.date.localeCompare(b.date));
    const laneEnds = [];
    const bars = hotels.map((h) => {
      if (h.date > DATES[DATES.length - 1]) return '';
      const a = Math.max(0, DATES.indexOf(h.date)), lastNight = S.addDays(h.endDate, -1);
      let b = DATES.indexOf(lastNight); if (b < 0) b = DATES.length - 1;
      let lane = laneEnds.findIndex((end) => end < a); if (lane < 0) { lane = laneEnds.length; laneEnds.push(-1); } laneEnds[lane] = b;
      return `<div class="hotel-bar" style="grid-column:${a + 1} / ${b + 2};grid-row:${lane + 1};border-left-color:${evColor(h)}" data-ev="${h.id}" tabindex="0" role="button" title="${esc(h.title)} · ${fmtD(h.date)}–${fmtD(h.endDate)}">${iconFor(h)}${esc(h.title)}</div>`;
    }).join('');
    const dayRow = Math.max(1, laneEnds.length) + 1;
    return `<div class="trip">${bars}${DATES.map((iso) => {
      const c = S.cityForDate(iso);
      return `<div class="tday" data-date="${iso}" style="grid-row:${dayRow}">
        <div class="dow">${WD[dow(iso)]}</div><button type="button" class="dnum" data-goday="${iso}" title="Open day view">${parts(iso)[2]}</button>
        <div class="dcity" style="color:${c ? c.color : 'inherit'}">${c ? esc(c.name) : ''}</div>${dayEvents(iso).map(chipHTML).join('')}</div>`;
    }).join('')}</div>`;
  }
  function tripAgenda() {
    const t = todayISO();
    return `<div class="agenda">${DATES.map((iso) => {
      const c = S.cityForDate(iso), stay = stayOn(iso)[0], evs = dayEvents(iso);
      return `<div class="ag-day ${iso === t ? 'today' : ''}" data-date="${iso}">
        <button type="button" class="ag-date" data-goday="${iso}" aria-label="Open ${fmtD(iso, true)}"><small>${WD[dow(iso)]}</small><b>${parts(iso)[2]}</b></button>
        <div class="ag-body"><div class="ag-city">${c ? `<i class="dot" style="background:${c.color}"></i><span style="color:${c.color}">${esc(c.name)}</span>` : '<span class="hotel">no city</span>'}${stay ? `<span class="hotel" data-ev="${stay.id}" role="button" tabindex="0">· ${iconFor(stay)}${esc(stay.title)}</span>` : ''}</div>
        ${evs.map(chipHTML).join('') || '<div class="ag-empty">Free day</div>'}</div></div>`;
    }).join('')}</div>`;
  }
  function monthView() {
    const d = D(), first = cal.month + '-01', [y, m] = parts(first);
    const daysIn = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const tripWeeks = cal.month === TRIP_MONTH;
    const start = tripWeeks ? WEEKS[0] : mondayOf(first), cells = tripWeeks ? WEEKS.length * 7 : Math.ceil(((dow(first) + 6) % 7 + daysIn) / 7) * 7, t = todayISO();
    const head = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((w) => `<div class="mhead">${w}</div>`).join('');
    const body = Array.from({ length: cells }, (_, i) => {
      const iso = S.addDays(start, i), out = tripWeeks ? !inTrip(iso) : iso.slice(0, 7) !== cal.month, c = inTrip(iso) ? S.cityForDate(iso) : null;
      const evs = d.events.filter((e) => e.date === iso).sort((a, b) => (isStay(a) ? 0 : 1) - (isStay(b) ? 0 : 1) || (a.start || '').localeCompare(b.start || ''));
      const todos = d.todos.filter((x) => x.due === iso && !x.done);
      const lines = [...evs.map((e) => `<div class="mline ${isStay(e) ? 'stay' : ''}" style="--tc:${evColor(e)}">${iconFor(e)}<span>${e.start && !isStay(e) ? `<b>${e.start}</b> ` : ''}${esc(e.title)}</span></div>`), ...todos.map((x) => `<div class="mline mtodo">${svgI('i-check', 'var(--tealgrey)')}<span>${esc(x.title)}</span></div>`)];
      const dots = [...evs.map((e) => iconFor(e)), ...todos.map(() => svgI('i-check', 'var(--tealgrey)'))].slice(0, 4).join('');
      return `<button type="button" class="mcell ${out ? 'out' : ''} ${inTrip(iso) ? 'trip' : ''} ${iso === t ? 'today' : ''} ${iso === cal.sel ? 'sel' : ''}" data-msel="${iso}" data-date="${inTrip(iso) ? iso : ''}" aria-label="${fmtD(iso, true)}: ${evs.length} events, ${todos.length} to-dos">
        ${c ? `<span class="band" style="background:${c.color}"></span>` : ''}
        <span class="mnum"><span>${parts(iso)[2]}</span>${c && (iso === c.from || iso === DATES[0]) ? `<i style="color:${c.color}">${esc(c.name)}</i>` : ''}</span>
        ${lines.slice(0, 4).join('')}${lines.length > 4 ? `<span class="mmore">+${lines.length - 4} more</span>` : ''}<span class="mdots">${dots}</span></button>`;
    }).join('');
    // the selected day's plan, right under the grid (thumb-friendly on phones)
    const s = cal.sel, sc = inTrip(s) ? S.cityForDate(s) : null, stay = stayOn(s)[0];
    const sEv = dayEvents(s), sTodo = d.todos.filter((x) => x.due === s);
    const list = [...(stay ? [`<div class="chip" data-ev="${stay.id}" role="button" tabindex="0" style="border-left-color:${evColor(stay)}"><span class="t">night</span><span>${iconFor(stay)}${esc(stay.title)}</span></div>`] : []),
      ...sEv.map(chipHTML), ...sTodo.map((x) => `<div class="chip mtodo" style="border-left-color:var(--tealgrey)"><span class="t">${x.done ? 'done' : 'to-do'}</span><span>${esc(x.title)} · ${x.owner}</span></div>`)];
    return `<div class="month">${head}${body}</div>
      <div class="mday"><div class="mday-head"><div><b>${fmtD(s, true)}</b>${sc ? ` <span style="color:${sc.color};font-weight:600;font-size:12.5px">· ${esc(sc.name)}</span>` : ''}</div>
        ${inTrip(s) ? `<button type="button" class="btn ghost sm" data-goday="${s}">Open day</button>` : ''}</div>
        <div class="mday-list">${list.join('') || '<div class="ag-empty">Nothing planned.</div>'}</div></div>`;
  }
  function hourGrid(cols, isWeek) {
    const d = D(), t = todayISO();
    const timed = cols.flatMap((iso) => dayEvents(iso).filter((e) => e.start));
    H0 = Math.max(0, Math.min(6, ...timed.map((e) => Math.floor(mins(e.start) / 60))));
    const span = 24 - H0;
    const fit = isWeek;
    if (fit) { const avail = narrow.matches ? Math.max(340, innerHeight - 400) : 560; HOUR = Math.max(20, Math.min(36, avail / span)); }
    else HOUR = 48;
    const tiny = isWeek && narrow.matches;
    const tmpl = `${narrow.matches ? 30 : 46}px repeat(${cols.length}, minmax(0,1fr))`;
    const head = `<div class="hours-head" style="grid-template-columns:${tmpl}"><div></div>${cols.map((iso) => { const c = inTrip(iso) ? S.cityForDate(iso) : null; return `<div class="${inTrip(iso) ? '' : 'out'} ${iso === t ? 'today' : ''}">${narrow.matches && isWeek ? WD[dow(iso)].slice(0, 2) : WD[dow(iso)]}<b>${parts(iso)[2]}</b>${narrow.matches || !c ? '' : `<span style="color:${c.color};font-weight:600">${esc(c.name)}</span>`}<span class="cbar" style="background:${c ? c.color : 'transparent'}"></span></div>`; }).join('')}</div>`;
    const allday = `<div class="allday" style="grid-template-columns:${tmpl}"><div style="color:var(--muted);padding-top:5px;font-size:9.5px">${narrow.matches ? '' : 'all day'}</div>${cols.map((iso) => {
      const evs = d.events.filter((e) => (isStay(e) && iso >= e.date && iso < e.endDate) || (e.date === iso && !e.start && !isStay(e)));
      return `<div data-date="${inTrip(iso) ? iso : ''}">${evs.map((e) => tiny ? `<div class="sbar" data-ev="${e.id}" role="button" tabindex="0" title="${esc(e.title)}" style="background:${evColor(e)}"></div>` : chipHTML(e)).join('')}</div>`;
    }).join('')}</div>`;
    const lines = (lab) => Array.from({ length: span }, (_, h) => `<div class="hline" style="height:${HOUR}px">${lab && (!tiny || (h + H0) % 3 === 0) ? String(h + H0).padStart(2, '0') + (narrow.matches ? '' : ':00') : ''}</div>`).join('');
    const colsHTML = cols.map((iso) => {
      const evs = dayEvents(iso).filter((e) => e.start);
      const lanes = [];
      evs.forEach((e) => { const s = mins(e.start); let l = lanes.findIndex((end) => end <= s); if (l < 0) { l = lanes.length; lanes.push(0); } lanes[l] = endMins(e); e._lane = l; });
      const n = Math.max(1, lanes.length);
      return `<div class="hcol ${inTrip(iso) ? '' : 'out'}" data-date="${inTrip(iso) ? iso : ''}">${lines(false)}
        ${evs.map((e) => {
          const s = mins(e.start), en = endMins(e), warn = S.overlaps(e).length > 0;
          const p = e.placeId && d.places.find((x) => x.id === e.placeId);
          return `<div class="hev ${warn ? 'warn' : ''} ${tiny ? 'tiny' : ''}" tabindex="0" role="button" data-ev="${e.id}" style="top:${(s - H0 * 60) / 60 * HOUR}px;height:${Math.max(tiny ? 18 : 22, (en - s) / 60 * HOUR - 2)}px;left:calc(${e._lane / n * 100}% + 2px);width:calc(${100 / n}% - 4px);right:auto;border-left-color:${evColor(e)};background:${evColor(e)}1f"
            title="${esc(e.title)} · ${e.start}–${e.end || '?'}${warn ? ' · overlaps another event (allowed)' : ''}">
            <b>${tiny ? '' : iconFor(e)}${esc(e.title)}${p && S.isMatch(p) ? ' 印' : ''}</b>
            <span class="meta">${e.start}–${e.end || '?'}${e.tzEnd && e.tzEnd !== 'UTC+8' ? ' (arr. ' + esc(e.tzEnd) + ')' : ''} · <span class="owner ${e.owner}" style="height:16px;min-width:22px;font-size:9px">${e.owner}</span>${warn ? ' · ⚠ overlap' : ''}${e.noLongerMatch ? ' · <span class="nlm-tag">no longer a match</span>' : ''}</span>
            <span class="grip" data-grip="${e.id}" aria-hidden="true"></span></div>`;
        }).join('')}</div>`;
    }).join('');
    return `${head}${allday}<div class="hours ${fit ? 'fit' : ''}" id="hoursScroll" style="${fit ? '' : 'max-height:600px'}"><div style="display:grid;grid-template-columns:${tmpl}"><div class="hlabels">${lines(true)}</div>${colsHTML}</div></div>`;
  }
  function endMins(e) { const s = mins(e.start), en = mins(e.end); return en == null || en <= s ? Math.min(24 * 60, s + (en == null ? 60 : 24 * 60 - s)) : en; }

  const PLAN_F = [['all', 'All'], ['vuelos', 'Flights & trains'], ['hoteles', 'Hotels'], ['actividades', 'Activities'], ['comida', 'Restaurants']];
  let planF = 'all';
  $('#planSeg').addEventListener('click', (e) => { const b = e.target.closest('[data-pf]'); if (b) { planF = b.dataset.pf; renderPlanPanel(); } });
  function renderPlanPanel() {
    const d = D();
    $('#planSeg').innerHTML = PLAN_F.map(([k, l]) => `<button type="button" role="tab" data-pf="${k}" class="${planF === k ? 'on' : ''}">${k === 'all' ? '' : CATS[k].icon}${l}</button>`).join('');
    const evs = d.events.filter((e) => e.date && (planF === 'all' || e.cat === planF)).sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')));
    let last = '';
    $('#planLists').innerHTML = evs.map((e) => {
      const c = S.city(e.city) || S.cityForDate(e.date), first = e.date !== last; last = e.date;
      return `<button type="button" class="plan-row ${first ? 'first' : ''}" data-edit="${e.id}">
        <span class="pr-date">${first ? `<small>${WD[dow(e.date)]}</small><b>${parts(e.date)[2]}</b><small>${MON[parts(e.date)[1] - 1]}</small>` : ''}</span>
        <span class="pr-ico" style="--c:${evColor(e)}">${iconFor(e)}</span>
        <span class="pr-main"><b>${esc(e.title)}</b><small>${typeLabel(e)}${c ? ' · ' + esc(c.name) : ''}${e.endDate ? ` · until ${fmtD(e.endDate)}` : ''}</small></span>
        <span class="pr-time">${e.start && !isStay(e) ? e.start : isStay(e) ? `${nightsOf({ from: e.date, to: e.endDate })} n` : ''}</span>
        <span class="pr-status s-${e.status}">${e.status}</span></button>`;
    }).join('') || '<div class="tray-empty">Nothing planned here yet.</div>';
    const tray = d.events.filter((e) => !e.date);
    $('#trayCount').textContent = tray.length;
    $('#tray').innerHTML = tray.map((e) => {
      const p = e.placeId && d.places.find((x) => x.id === e.placeId); const m = p && S.isMatch(p);
      return `<div class="tray-item ${m ? 'match' : ''}" data-ev="${e.id}" tabindex="0" role="button">${iconFor(e)}<b>${esc(e.title)}</b>${e.city ? ' · ' + esc(cityName(e.city)) : ''}
        <div class="sub">${m ? '印 Match · ' : ''}${e.noLongerMatch ? '<span class="nlm-tag">no longer a match</span> · ' : ''}no date yet: tap to pick a day</div></div>`;
    }).join('') || '<div class="tray-empty">All places have a date.</div>';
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
      const end = Math.min(24 * 60 - 1, Math.round((top + h) / HOUR * 60 / 15) * 15 + H0 * 60);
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
      let s = Math.round((e.clientY - dr.offY - r.top) / HOUR * 60 / 15) * 15 + H0 * 60;
      s = Math.max(0, Math.min(24 * 60 - 15, s));
      patch.start = hhmm(s); patch.end = hhmm(Math.min(24 * 60 - 1, s + dur));
    }
    S.moveEvent(ev.id, patch); afterMove(ev);
  });
  function dropTarget(e) {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const t = el && el.closest('#kalender .hcol, #kalender .tday, #kalender .mcell, #kalender .ag-day, #kalender .allday [data-date], #kalender [data-drop=tray]');
    return t && (t.dataset.drop || t.dataset.date) ? t : null;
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
      <div class="grid2"><label>Date (China)<select name="date">${dateOpts(e.date, 'no date: “To schedule”')}</select></label><label>End date <span class="hint">(hotel check-out)</span><select name="endDate">${dateOpts(e.endDate, 'None')}</select></label></div>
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
      <path d="M0 66 L20 46 L32 56 L48 38 L62 52 L84 40 L84 84 L0 84Z" fill="#12484C" opacity=".22"/><use href="#c-${cat}" x="30" y="28" width="24" height="24" fill="none" stroke="#12484C" stroke-width="1.6"/></svg>`;
  }
  const SAMPLE_THUMBS = { p_duck: 'duck', p_summer: 'summer' };
  function placeImg(p) {
    if (p.img) return `<img src="${esc(p.img)}" alt="">`;
    const t = p.thumb || SAMPLE_THUMBS[p.id];   // older saved data has no thumb for these two
    if (t && ASSETS['thumb-' + t]) return `<img src="${ASSETS['thumb-' + t]}" alt="" loading="lazy">`;
    return placeholderImg(p.cat);
  }
  const prioVal = (p) => { const v = S.voteState(p); return v.k === 'match' ? 0 : v.avg ?? (p.votes.AT ?? p.votes.NL ?? 9) + 3; };

  function renderPlaces(justMatched) {
    const d = D(), me = S.who;
    const st = d.places.map(S.voteState);
    const cnt = (k) => st.filter((s) => s.k === k).length;
    $('#strip').innerHTML = `<span class="pill" style="background:var(--cin);color:#fff;box-shadow:none">印 ${cnt('match')} matches</span>
      <span class="pill"><i class="dot" style="background:var(--jade)"></i>${cnt('green')} green</span><span class="pill"><i class="dot" style="background:var(--yel)"></i>${cnt('yellow')} yellow</span>
      <span class="pill"><i class="dot" style="background:var(--red)"></i>${cnt('red')} red</span><span class="pill"><i class="dot" style="background:#BCC5CC"></i>${cnt('wait') + cnt('none')} waiting</span>${exampleTag()}`;
    $('#fCity').innerHTML = cityOpts(pf.city, true); $('#fCat').innerHTML = catOpts(pf.cat, true);
    let list = d.places.filter((p) => (!pf.city || p.city === pf.city) && (!pf.cat || p.cat === pf.cat) && (!pf.mine || p.votes[me] == null));
    if (pf.sort === 'prio') list.sort((a, b) => prioVal(a) - prioVal(b));
    if (pf.sort === 'new') list.reverse();
    if (pf.sort === 'city') list.sort((a, b) => (S.city(a.city)?.order || 99) - (S.city(b.city)?.order || 99));
    const vote = (p, who) => {
      const v = p.votes[who], mine = who === me;
      return `<div class="vote ${who} ${mine ? 'mine' : ''}"><span class="who-l">${who}</span><span class="val">${v ?? '–'}</span>
        ${mine ? `<span class="picker" role="group" aria-label="Your vote for ${esc(p.title)}">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-vote="${p.id}" data-v="${n}" aria-pressed="${v === n}" aria-label="${n}">${n}</button>`).join('')}<button type="button" data-vote="${p.id}" data-v="" aria-pressed="${v == null}" aria-label="undecided" title="undecided">?</button></span>`
          : `<span class="lock">${v == null ? 'not voted yet' : who === 'AT' ? 'Alex voted' : 'Nico voted'}</span>`}</div>`;
    };
    $('#cards').innerHTML = list.map((p) => {
      const s = S.voteState(p), M = s.k === 'match';
      const ev = p.eventId && d.events.find((e) => e.id === p.eventId);
      const priceTxt = Number(p.price) > 0 ? `${p.cur === 'CNY' ? '¥' : '€'}${p.price} ${p.per === 'pp' ? 'pp' : 'for both'}` : 'Free / no price';
      const order = me === 'AT' ? ['NL', 'AT'] : ['AT', 'NL']; // the other person's vote first, yours (with the picker) last
      return `<article class="ticket ${s.k} ${justMatched === p.id && !reduced ? 'just-matched' : ''}" data-id="${p.id}" aria-label="${esc(p.title)}, ${s.label}">
        <div class="t-img">${placeImg(p)}<span class="t-cat">${CATS[p.cat].icon}${CATS[p.cat].label}</span>${M ? '<span class="seal">印 Match</span>' : `<span class="t-state">${s.label}</span>`}
          <div class="t-over"><span class="t-meta"><span>${esc(cityName(p.city) || 'No city')}</span><span>${priceTxt}</span></span>
            <h3 class="t-title">${esc(p.title)}</h3>
            ${geoTag(null, null, p.title + (cityName(p.city) ? ', ' + cityName(p.city) : '') + ', China')}</div></div>
        <div class="t-body">
          <p class="t-desc">${esc(p.desc)}</p>
          <div class="t-foot">${ev ? `<span class="t-when"><svg class="ico sm"><use href="#i-cal"/></svg>${ev.date ? fmtD(ev.date) + (ev.start ? ' · ' + ev.start : '') : 'To schedule'}</span>` : ''}${ev?.noLongerMatch ? '<span class="nlm-tag">no longer a match</span>' : ''}${p.link ? `<a href="${esc(p.link)}" target="_blank" rel="noopener">Link ↗</a>` : ''}
            <span class="t-actions">${ev ? '' : `<button type="button" data-sched="${p.id}">+ Kalender</button>`}<button type="button" data-editp="${p.id}" aria-label="Edit ${esc(p.title)}">Edit</button><button type="button" data-delp="${p.id}" aria-label="Delete ${esc(p.title)}">×</button></span></div>
        </div>
        <div class="t-votes">${vote(p, order[0])}${vote(p, order[1])}</div></article>`;
    }).join('') + (list.length ? '' : '<div class="empty">No places match these filters.</div>');
  }
  $('#newPlaceBtn').addEventListener('click', () => editPlace(null));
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
    const pct = (v) => Math.max(0, v / Math.max(1, b.total) * 100);
    $('#totals').innerHTML = `<div class="b-hero">
        <div><div class="lab">Left to spend ${exampleTag()}</div><div class="big" style="color:${b.remaining < 0 ? 'var(--red)' : 'var(--ink)'}">${eur(b.remaining)}</div><div class="lab">of ${eur(b.total)} for both of us${b.outside.length ? ', flights not included' : ''}</div></div>
        <div class="b-mini"><div><b>${eur(b.used)}</b><span>used (committed + paid)</span></div><div><b>${eur(est)}</b><span>estimates, not counted yet</span></div></div></div>
      <div class="stack" role="img" aria-label="${eur(b.used)} used of ${eur(b.total)}">${b.rows.filter((r) => r.used > 0).map((r) => `<i style="width:${pct(r.used)}%;background:${CATS[r.k].color}" title="${CATS[r.k].label}: ${eur(r.used)}"></i>`).join('')}<i class="est" style="width:${pct(est)}%"></i></div>
      ${b.outside.length ? `<div class="b-outside">${svgI('c-vuelos', CATS.vuelos.color)}<span><b>Outside the budget</b> ${b.outside.map((c) => `${esc(c.label)}: ${eur(S.toEur(c))}${c.per === 'pp' ? ` (${c.cur === 'CNY' ? '¥' : '€'}${c.amount} each)` : ''}`).join(' · ')}</span></div>` : ''}`;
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
      return [p ? p.title : '', e ? (e.date ? fmtD(e.date) : 'to schedule') : ''].filter(Boolean).join(' · ') || 'not linked';
    };
    $('#costList').innerHTML = d.costs.map((c) => `<div class="cost" style="--c:${CATS[c.cat].color}">
      <div class="lbl"><b>${esc(c.label)}</b><small>${CATS[c.cat].icon} ${CATS[c.cat].label} · ${esc(linkName(c))}${c.outside ? ' · <span class="out-tag">outside budget</span>' : ''}</small></div>
      <div class="amt">${eur(S.toEur(c))}<small>${c.cur === 'CNY' ? '¥' + c.amount : '€' + c.amount}${c.per === 'pp' ? ' pp × 2' : ''}</small></div>
      <select data-cstatus="${c.id}" class="status-${c.status}" aria-label="Status of ${esc(c.label)}">${['estimate', 'committed', 'paid'].map((s) => `<option ${s === c.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <button type="button" class="icon-btn" data-cedit="${c.id}" aria-label="Edit ${esc(c.label)}"><svg class="ico sm" viewBox="0 0 24 24"><path d="M5 19h4L19 9l-4-4L5 15z"/></svg></button></div>`).join('') || '<div class="tray-empty">No costs yet.</div>';
    const rt = d.budget.rate;
    $('#rate').innerHTML = `Exchange rate: 1 EUR = <input type="number" step="0.01" min="0.01" id="rateVal" value="${rt.cnyPerEur}" aria-label="CNY per EUR"> CNY · as of <input type="date" id="rateDate" value="${rt.date}" style="width:auto" aria-label="Rate date"> <span>· set by hand</span>`;
    $('#rateVal').onchange = (e) => { const v = Number(e.target.value); if (v > 0) { d.budget.rate.cnyPerEur = v; S.commit(); } };
    $('#rateDate').onchange = (e) => { d.budget.rate.date = e.target.value; S.commit(); };
    const R = 36, L = 2 * Math.PI * R;
    if ($('#rings')) $('#rings').innerHTML = b.rows.map((r) => {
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
      <div class="grid2"><label>Linked event<select name="eventId"><option value="">None</option>${d.events.map((e) => `<option value="${e.id}" ${e.id === c.eventId ? 'selected' : ''}>${esc(e.title)}</option>`).join('')}</select></label>
        <label>Linked place<select name="placeId"><option value="">None</option>${d.places.map((p) => `<option value="${p.id}" ${p.id === c.placeId ? 'selected' : ''}>${esc(p.title)}</option>`).join('')}</select></label></div>
      <label class="check"><input type="checkbox" name="outside" ${c.outside ? 'checked' : ''}> Outside the budget (paid separately, like the international flights)</label>
      <div class="hint">colchón is the reserve: move money out of it with “Transfer from colchón”.</div>
      <div class="actions">${isNew ? '' : '<button class="btn danger left" value="delete" formnovalidate>Delete</button>'}${cancelBtn}<button class="btn" value="ok">Save</button></div>`);
    if (!r) return;
    if (r.act === 'delete') { if (await confirmBox('Delete this cost?', `“${esc(c.label)}” is removed from the Budget. Linked places and events stay.`)) S.deleteCost(c.id); return; }
    const f = r.fd;
    Object.assign(c, { label: f.label, cat: f.cat, amount: Number(f.amount), cur: f.cur, per: f.per, status: f.status, eventId: f.eventId, placeId: f.placeId, outside: !!f.outside });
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
        <button type="button" class="del" data-del="${l.id}" aria-label="Delete ${esc(l.title)}">×</button></div>`).join('') || '<div class="tray-empty">No links yet.</div>';
      $('#nextAdd').innerHTML = `<input name="title" placeholder="Link name (e.g. Embassy)" required aria-label="Link name"><input name="url" type="url" placeholder="https://" required aria-label="URL" style="flex:1;min-width:160px"><button class="btn">Add</button>`;
      return;
    }
    const filt = (t) => ns.filter === 'all' || (ns.filter === 'mine' ? t.owner === me || t.owner === 'both' : t.owner === ns.filter || t.owner === 'both');
    const shown = list.filter(filt);
    const done = list.filter((t) => t.done).length;
    $('#progress').innerHTML = `${done} / ${list.length} done<div class="track"><div class="fill" style="width:${list.length ? done / list.length * 100 : 0}%"></div></div>`;
    $('#nextFilters').innerHTML = [['all', 'All'], ['mine', 'Mine'], ['NL', 'Nico'], ['AT', 'Alex']].map(([k, l]) => `<button type="button" data-nf="${k}" class="${ns.filter === k ? 'on' : ''}">${l}</button>`).join('');
    $('#nextList').innerHTML = shown.map((t) => `<div class="todo ${t.done ? 'done' : ''}">
      <button type="button" class="chkb" data-tog="${t.id}" role="checkbox" aria-checked="${t.done}" aria-label="${t.done ? 'Reopen' : 'Complete'}: ${esc(t.title)}">${t.done ? '✓' : ''}</button>
      <span class="tt"><button type="button" class="tlink" data-tedit="${t.id}">${esc(t.title)}</button>${t.suggestion ? ' <span class="example">suggestion</span>' : ''}${t.notes || t.link ? `<small>${esc(t.notes)}${t.link ? ` · <a href="${esc(t.link)}" target="_blank" rel="noopener">link</a>` : ''}</small>` : ''}</span>
      <button type="button" class="owner ${t.owner}" data-own="${t.id}" title="Click to reassign" style="border:0;cursor:pointer">${t.owner}</button>
      ${ns.tab === 'todos' ? `<span class="due ${!t.done && t.due && t.due < today ? 'late' : ''}">${t.due ? fmtD(t.due) + (t.due.slice(0, 4) !== '2027' ? ' ' + t.due.slice(0, 4) : '') : ''}</span>` : '<span></span>'}
      <button type="button" class="del" data-del="${t.id}" aria-label="Delete ${esc(t.title)}">×</button></div>`).join('') || '<div class="tray-empty">Nothing here.</div>';
    $('#nextAdd').innerHTML = `<input name="title" placeholder="${ns.tab === 'todos' ? 'New to-do…' : 'Add to the packing list…'}" required aria-label="Title">
      <select name="owner" aria-label="Owner">${ownerOpts(me)}</select>${ns.tab === 'todos' ? '<input type="date" name="due" aria-label="Due date">' : ''}<button class="btn">Add</button>`;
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
  const OLD_COL = { '#861211': '#9E1B1B', '#C9A227': '#2F4A63', '#2B7574': '#16191D', '#063154': '#7A8590', '#2E7D5B': '#5A7A94', '#8D99AE': '#A9B1B8', '#B54949': '#C0392B', '#12484C': '#3F4750' };
  function renderAll() {
    D().cities.forEach((c) => { if (OLD_COL[c.color]) c.color = OLD_COL[c.color]; });
    renderTop(); renderHome(); renderCal(); renderPlaces(); renderBudget(); renderNext();
    $('#mapPop').hidden = true;
  }
  S.on(renderAll);
  renderAll();
  probeAssets().then(() => { applyArtLayers(); renderPlaces(); renderCities(); });
})();
