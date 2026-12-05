/* ------------------------------------------------------------------
   store.js: the ONE data module (BRIEF §11).
   Phase 1: everything lives in this browser's localStorage.
   Phase 2: swap load()/persist() for a shared database (e.g. Supabase);
   the rest of the app only talks to `store`, so nothing else changes.
------------------------------------------------------------------- */
(function () {
  const KEY = 'china2027.s2.data.v1';
  const WHO_KEY = 'china2027.s2.who';           // remembered per device

  /* ---------- reference lists ---------- */
  const CATS = {
    vuelos:      { label: 'vuelos',      icon: '✈️', color: '#2F6FB0', text: '#fff' },
    hoteles:     { label: 'hoteles',     icon: '🏨', color: '#6C5FA7', text: '#fff' },
    comida:      { label: 'comida',      icon: '🍜', color: '#D9822B', text: '#fff' },
    actividades: { label: 'actividades', icon: '🎎', color: '#C0392B', text: '#fff' },
    extras:      { label: 'extras',      icon: '✨', color: '#6B7680', text: '#fff' },
    colchon:     { label: 'colchón',     icon: '🛟', color: '#A9B1B8', text: '#0E2931' },
  };
  const CAT_ORDER = ['vuelos', 'hoteles', 'comida', 'actividades', 'extras', 'colchon'];

  // City list with built-in coordinates (BRIEF §10). Extend freely.
  const CITY_LIB = [
    { name: 'Beijing',   zh: '北京', lon: 116.40, lat: 39.90 },
    { name: "Xi'an",     zh: '西安', lon: 108.94, lat: 34.34 },
    { name: 'Chengdu',   zh: '成都', lon: 104.07, lat: 30.67 },
    { name: 'Shanghai',  zh: '上海', lon: 121.47, lat: 31.23 },
    { name: 'Chongqing', zh: '重庆', lon: 106.55, lat: 29.56 },
    { name: 'Guilin',    zh: '桂林', lon: 110.29, lat: 25.27 },
    { name: 'Hangzhou',  zh: '杭州', lon: 120.16, lat: 30.27 },
    { name: 'Suzhou',    zh: '苏州', lon: 120.58, lat: 31.30 },
    { name: 'Zhangjiajie', zh: '张家界', lon: 110.48, lat: 29.12 },
    { name: 'Kunming',   zh: '昆明', lon: 102.83, lat: 24.88 },
    { name: 'Guangzhou', zh: '广州', lon: 113.26, lat: 23.13 },
    { name: 'Hong Kong', zh: '香港', lon: 114.17, lat: 22.32 },
    { name: 'Harbin',    zh: '哈尔滨', lon: 126.63, lat: 45.75 },
    { name: 'Lhasa',     zh: '拉萨', lon: 91.11, lat: 29.65 },
  ];
  const CITY_COLORS = ['#9E1B1B', '#2F4A63', '#16191D', '#7A8590', '#C0392B', '#5A7A94', '#3F4750', '#A9B1B8'];

  const TRIP_START = '2027-04-16';
  const TRIP_DAYS = 15;
  const SAMPLE_REV = 2;   // bump when the example plan changes

  /* ---------- helpers ---------- */
  const uid = (p) => p + '_' + Math.random().toString(36).slice(2, 9);
  // Dates are plain 'YYYY-MM-DD' strings (China local), never Date objects with a TZ,
  // so nothing shifts when the planner is opened from Germany (BRIEF §6).
  function addDays(iso, n) {
    const [y, m, d] = iso.split('-').map(Number);
    const t = new Date(Date.UTC(y, m - 1, d + n));
    return t.toISOString().slice(0, 10);
  }
  const tripDates = () => Array.from({ length: TRIP_DAYS }, (_, i) => addDays(TRIP_START, i));

  /* ---------- sample data (clearly labelled) ---------- */
  function sample() {
    // Land in Beijing on the 17th (early morning), fly home from Shanghai on the 30th.
    const cities = [
      { id: 'c_bj', name: 'Beijing',  zh: '北京', lon: 116.40, lat: 39.90, color: '#9E1B1B', from: '2027-04-17', to: '2027-04-21', order: 1 },
      { id: 'c_xa', name: "Xi'an",    zh: '西安', lon: 108.94, lat: 34.34, color: '#2F4A63', from: '2027-04-21', to: '2027-04-24', order: 2 },
      { id: 'c_cd', name: 'Chengdu',  zh: '成都', lon: 104.07, lat: 30.67, color: '#16191D', from: '2027-04-24', to: '2027-04-27', order: 3 },
      { id: 'c_sh', name: 'Shanghai', zh: '上海', lon: 121.47, lat: 31.23, color: '#7A8590', from: '2027-04-27', to: '2027-04-30', order: 4 },
    ];
    const P = (o) => Object.assign({ id: uid('p'), desc: '', link: '', notes: '', price: 0, cur: 'EUR', per: 'pp',
      date: '', time: '', createdBy: 'AT', votes: { AT: null, NL: null }, img: '', thumb: '', eventId: '', costId: '' }, o);
    // prices are rough 2026 ticket prices in yuan, check before booking
    const places = [
      P({ id: 'p_forbid', title: 'Forbidden City', city: 'c_bj', cat: 'actividades', thumb: 'forbidden',
          desc: 'Palace museum. Tickets open 7 days ahead and sell out: book on the official site. Closed on Mondays.', price: 60, cur: 'CNY', per: 'pp',
          date: '2027-04-18', time: '08:30', votes: { AT: 1, NL: 1 }, createdBy: 'AT' }),
      P({ id: 'p_terra', title: 'Terracotta Army', city: 'c_xa', cat: 'actividades', thumb: 'terracotta',
          desc: '8,000 clay warriors. Go early, before the tour buses. About 1 h from the city.', price: 120, cur: 'CNY', per: 'pp',
          date: '2027-04-22', time: '08:30', votes: { AT: 1, NL: 1 }, createdBy: 'AT' }),
      P({ id: 'p_panda', title: 'Giant Panda Base', city: 'c_cd', cat: 'actividades', thumb: 'panda',
          desc: 'Morning feeding time, the pandas are most active. Be there at opening.', price: 55, cur: 'CNY', per: 'pp',
          date: '2027-04-25', time: '07:30', votes: { AT: 1, NL: 1 }, createdBy: 'NL' }),
      P({ id: 'p_bund', title: 'The Bund at night', city: 'c_sh', cat: 'actividades', thumb: 'bund',
          desc: 'Walk along the river when the lights come on.', price: 0, votes: { AT: 3, NL: 2 }, createdBy: 'NL' }),
      P({ id: 'p_tea', title: 'Tea & little streets', city: 'c_cd', cat: 'comida', thumb: 'tea',
          desc: "Teahouse in People's Park, then Kuanzhai Alley.", price: 60, cur: 'CNY', per: 'both', votes: { AT: 2, NL: 3 }, createdBy: 'AT' }),
      P({ id: 'p_duck', title: 'Peking duck', city: 'c_bj', cat: 'comida', thumb: 'duck',
          desc: 'The classic, in an old restaurant.', price: 450, cur: 'CNY', per: 'both', votes: { AT: 5, NL: 4 }, createdBy: 'NL' }),
      P({ id: 'p_summer', title: 'Summer Palace', city: 'c_bj', cat: 'actividades', thumb: 'summer',
          desc: 'Lake, pavilions, boat ride.', price: 60, cur: 'CNY', per: 'pp', votes: { AT: 2, NL: null }, createdBy: 'AT' }),
    ];
    const E = (o) => Object.assign({ id: uid('e'), title: '', cat: 'actividades', city: '', date: '', endDate: '', start: '', end: '',
      owner: 'both', notes: '', link: '', status: 'idea', placeId: '', costId: '', noLongerMatch: false, tzStart: 'UTC+8', tzEnd: 'UTC+8' }, o);
    const events = [
      // travel
      E({ id: 'e_fl1', title: 'Flight Cologne → Beijing, via Istanbul', cat: 'vuelos', city: 'c_bj', date: '2027-04-16', status: 'booked',
          notes: 'Lands in Beijing the next morning (17 Apr). Flight numbers and times live in your private plan file, not on the public site.', tzStart: 'UTC+2' }),
      E({ id: 'e_tr1', title: "Train Beijing → Xi'an", cat: 'vuelos', city: 'c_xa', date: '2027-04-21', start: '09:00', end: '13:30', costId: 'k_tr1',
          notes: 'High-speed G train from Beijing West, about 4.5 h. Tickets open 15 days ahead (12306 or Trip.com).' }),
      E({ id: 'e_tr2', title: 'Train Xi\'an → Chengdu', cat: 'vuelos', city: 'c_cd', date: '2027-04-24', start: '10:00', end: '13:30', costId: 'k_tr2',
          notes: 'High-speed train through the mountains, about 3.5 h.' }),
      E({ id: 'e_fl3', title: 'Flight Chengdu → Shanghai', cat: 'vuelos', city: 'c_sh', date: '2027-04-27', start: '10:00', end: '12:45', costId: 'k_fl3',
          notes: 'About 2.5 h. The train takes 11+ h, so flying saves a day.' }),
      E({ id: 'e_fl4', title: 'Flight Shanghai → Cologne, via Istanbul', cat: 'vuelos', city: 'c_sh', date: '2027-04-30', status: 'booked',
          notes: 'Very early departure from Pudong (PVG): book a taxi the night before. Details in your private plan file.', tzEnd: 'UTC+2' }),
      // hotels
      E({ id: 'e_h1', title: 'Hotel in Beijing, near the hutongs', cat: 'hoteles', city: 'c_bj', date: '2027-04-17', endDate: '2027-04-21', costId: 'k_h1',
          notes: 'Dongcheng: walkable to the Forbidden City. Ask for early check-in (we land at dawn).' }),
      E({ id: 'e_h2', title: "Hotel inside Xi'an city wall", cat: 'hoteles', city: 'c_xa', date: '2027-04-21', endDate: '2027-04-24', costId: 'k_h2' }),
      E({ id: 'e_h3', title: 'Chengdu hotel, Chunxi Road area', cat: 'hoteles', city: 'c_cd', date: '2027-04-24', endDate: '2027-04-27', costId: 'k_h3' }),
      E({ id: 'e_h4', title: 'Shanghai hotel, near the Bund', cat: 'hoteles', city: 'c_sh', date: '2027-04-27', endDate: '2027-04-30', costId: 'k_h4' }),
      // Beijing
      E({ id: 'e_hut', title: 'Hutongs + Jingshan Park at sunset', city: 'c_bj', date: '2027-04-17', start: '15:00', end: '18:30', notes: 'Easy first day after the night flight.' }),
      E({ id: 'e_qian', title: 'Qianmen street food', cat: 'comida', city: 'c_bj', date: '2027-04-18', start: '18:30', end: '20:00' }),
      E({ id: 'e_wall', title: 'Great Wall, Mutianyu', city: 'c_bj', date: '2027-04-19', start: '07:30', end: '15:00', costId: 'k_wall',
          notes: 'Day trip, about 1.5 h each way. Cable car up, toboggan down.' }),
      E({ id: 'e_toh', title: 'Temple of Heaven, morning tai chi', city: 'c_bj', date: '2027-04-20', start: '08:00', end: '10:30', costId: 'k_toh' }),
      E({ id: 'e_spal', title: 'Summer Palace, boat on the lake', city: 'c_bj', date: '2027-04-20', start: '13:30', end: '17:00' }),
      E({ id: 'e_duckd', title: 'Peking duck dinner', cat: 'comida', city: 'c_bj', date: '2027-04-20', start: '19:00', end: '21:00' }),
      // Xi'an
      E({ id: 'e_mq', title: 'Muslim Quarter food street', cat: 'comida', city: 'c_xa', date: '2027-04-21', start: '18:30', end: '20:30' }),
      E({ id: 'e_goose', title: 'Big Wild Goose Pagoda, fountain show', city: 'c_xa', date: '2027-04-22', start: '20:00', end: '21:00' }),
      E({ id: 'e_bike', title: 'City wall by bike', city: 'c_xa', date: '2027-04-23', start: '09:00', end: '11:30', costId: 'k_bike' }),
      E({ id: 'e_noodle', title: 'Biangbiang noodles', cat: 'comida', city: 'c_xa', date: '2027-04-23', start: '12:30', end: '13:30' }),
      E({ id: 'e_shm', title: 'Shaanxi History Museum', city: 'c_xa', date: '2027-04-23', start: '14:30', end: '17:00', notes: 'Free, but book a time slot.' }),
      // Chengdu
      E({ id: 'e_hotpot', title: 'Sichuan hotpot', cat: 'comida', city: 'c_cd', date: '2027-04-24', start: '19:00', end: '21:00' }),
      E({ id: 'e_opera', title: 'Sichuan opera, face changing', city: 'c_cd', date: '2027-04-25', start: '19:30', end: '21:00', costId: 'k_opera' }),
      E({ id: 'e_cq', title: 'Day trip: Chongqing, the futuristic mountain city', city: 'c_cd', date: '2027-04-26', start: '08:00', end: '21:00', costId: 'k_cq',
          notes: '1 h by high-speed train. Hongyadong at night, the monorail through a building (Liziba), river views. Optional: swap for the Leshan Giant Buddha.' }),
      // Shanghai
      E({ id: 'e_cruise', title: 'Huangpu river cruise at night', city: 'c_sh', date: '2027-04-27', start: '19:30', end: '21:00', costId: 'k_cruise' }),
      E({ id: 'e_yu', title: 'Yu Garden + old town', city: 'c_sh', date: '2027-04-28', start: '09:00', end: '12:00', costId: 'k_yu' }),
      E({ id: 'e_tower', title: 'Shanghai Tower, sunset from the top', city: 'c_sh', date: '2027-04-28', start: '17:00', end: '19:00', costId: 'k_tower' }),
      E({ id: 'e_fc', title: 'French Concession, Wukang Road, cafés', city: 'c_sh', date: '2027-04-29', start: '10:00', end: '15:00' }),
      E({ id: 'e_bye', title: 'Farewell dinner', cat: 'comida', city: 'c_sh', date: '2027-04-29', start: '19:00', end: '21:00' }),
    ];
    // Estimates for the €3,000 (both of us). International flights are outside this budget.
    const K = (o) => Object.assign({ id: uid('k'), label: '', cat: 'extras', amount: 0, cur: 'EUR', per: 'both', status: 'estimate', placeId: '', eventId: '' }, o);
    const costs = [
      K({ id: 'k_h1', label: 'Beijing hotel, 4 nights', cat: 'hoteles', amount: 360, eventId: 'e_h1' }),
      K({ id: 'k_h2', label: "Xi'an hotel, 3 nights", cat: 'hoteles', amount: 225, eventId: 'e_h2' }),
      K({ id: 'k_h3', label: 'Chengdu hotel, 3 nights', cat: 'hoteles', amount: 225, eventId: 'e_h3' }),
      K({ id: 'k_h4', label: 'Shanghai hotel, 3 nights', cat: 'hoteles', amount: 330, eventId: 'e_h4' }),
      K({ id: 'k_tr1', label: "Train Beijing → Xi'an, 2nd class", cat: 'vuelos', amount: 515, cur: 'CNY', per: 'pp', eventId: 'e_tr1' }),
      K({ id: 'k_tr2', label: "Train Xi'an → Chengdu, 2nd class", cat: 'vuelos', amount: 263, cur: 'CNY', per: 'pp', eventId: 'e_tr2' }),
      K({ id: 'k_fl3', label: 'Flight Chengdu → Shanghai', cat: 'vuelos', amount: 90, per: 'pp', eventId: 'e_fl3' }),
      K({ id: 'k_food', label: 'Food & drinks, 14 days (about €40 a day for two)', cat: 'comida', amount: 560 }),
      K({ id: 'k_wall', label: 'Great Wall: entry, cable car, bus', cat: 'actividades', amount: 200, cur: 'CNY', per: 'pp', eventId: 'e_wall' }),
      K({ id: 'k_toh', label: 'Temple of Heaven', cat: 'actividades', amount: 34, cur: 'CNY', per: 'pp', eventId: 'e_toh' }),
      K({ id: 'k_bike', label: "Xi'an city wall + bike", cat: 'actividades', amount: 100, cur: 'CNY', per: 'pp', eventId: 'e_bike' }),
      K({ id: 'k_opera', label: 'Sichuan opera', cat: 'actividades', amount: 180, cur: 'CNY', per: 'pp', eventId: 'e_opera' }),
      K({ id: 'k_cq', label: 'Chongqing day trip, train return', cat: 'actividades', amount: 200, cur: 'CNY', per: 'pp', eventId: 'e_cq' }),
      K({ id: 'k_cruise', label: 'Huangpu river cruise', cat: 'actividades', amount: 120, cur: 'CNY', per: 'pp', eventId: 'e_cruise' }),
      K({ id: 'k_yu', label: 'Yu Garden', cat: 'actividades', amount: 40, cur: 'CNY', per: 'pp', eventId: 'e_yu' }),
      K({ id: 'k_tower', label: 'Shanghai Tower', cat: 'actividades', amount: 180, cur: 'CNY', per: 'pp', eventId: 'e_tower' }),
      K({ id: 'k_local', label: 'Metro, DiDi taxis, airport trains', cat: 'extras', amount: 150 }),
      K({ id: 'k_misc', label: 'eSIM for 2', cat: 'extras', amount: 30 }),
    ];
    const T = (title, owner, due, done) => ({ id: uid('t'), title, owner, due, done: !!done, notes: '', link: '', suggestion: true });
    return {
      version: 1,
      sample: true,
      sampleRev: SAMPLE_REV,
      cities, places, events, costs,
      budget: {
        // €3,000 for both of us, international flights NOT included (they are marked "outside")
        alloc: { vuelos: 400, hoteles: 1150, comida: 650, actividades: 400, extras: 200, colchon: 200 },
        rate: { cnyPerEur: 7.8, date: '2026-12-01' },
        transfers: [],
      },
      todos: [
        T('Agree the route', 'both', '2026-12-10', true),
        T('Book flights', 'AT', '2026-12-01', true),
        T('Book Forbidden City tickets (open 7 days ahead)', 'AT', '2027-04-11'),
        T('Book train tickets (open 15 days ahead)', 'NL', '2027-04-06'),
        T('Check visa / entry rules', 'NL', '2026-12-20', true),
        T('Shortlist hotels', 'AT', '2027-01-10'),
        T('Set up Alipay + WeChat Pay', 'NL', '2027-03-01'),
        T('eSIM / VPN', 'NL', '2027-04-01'),
        T('Travel insurance', 'AT', '2027-03-01'),
        T('Create the packing list', 'both', '2027-04-01'),
      ],
      packing: [
        { id: uid('k'), title: 'Passports', owner: 'both', done: false },
        { id: uid('k'), title: 'Power adapter (type A/I)', owner: 'NL', done: false },
        { id: uid('k'), title: 'Comfortable walking shoes', owner: 'both', done: true },
        { id: uid('k'), title: 'Rain jacket', owner: 'AT', done: false },
      ],
      links: [
        { id: uid('l'), title: 'Example: Chinese embassy, visa info', url: 'https://example.com', note: 'Replace with the real link' },
      ],
    };
  }

  /* ---------- core ---------- */
  let data;
  const listeners = [];
  function load() {
    try { data = JSON.parse(localStorage.getItem(KEY)); } catch (e) { data = null; }
    if (!data || data.version !== 1 || (data.sample && data.sampleRev !== SAMPLE_REV)) { data = freshSample(); persist(); }
  }
  function freshSample() {
    data = sample();
    data.places.forEach((p) => { syncPlaceCost(p); syncMatch(p); });
    return data;
  }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); return true; }
    catch (e) { alert('Could not save. The browser storage may be full (large pictures?).'); return false; }
  }
  // source: 'local' (an edit on this device → sync pushes it) or 'remote' (arrived from the shared plan)
  function commit(source = 'local') { persist(); listeners.forEach((fn) => fn(data, source)); }

  /* ---------- votes & Match (BRIEF §7 + §10) ---------- */
  function voteState(p) {
    const a = p.votes.AT, n = p.votes.NL;
    if (a == null && n == null) return { k: 'none', label: 'not rated' };
    if (a == null || n == null) return { k: 'wait', label: '1 of 2 votes' };
    if (a === 1 && n === 1) return { k: 'match', label: '印 Match', avg: 1 };
    const avg = (a + n) / 2;
    if (avg <= 2) return { k: 'green', label: 'avg ' + avg, avg };
    if (avg < 4) return { k: 'yellow', label: 'avg ' + avg, avg };
    return { k: 'red', label: 'avg ' + avg, avg };
  }
  const isMatch = (p) => voteState(p).k === 'match';

  function ensureEventForPlace(p) {
    let ev = data.events.find((e) => e.id === p.eventId || e.placeId === p.id);
    if (!ev) {
      ev = { id: uid('e'), title: p.title, cat: p.cat, city: p.city, date: p.date || '', endDate: '', start: p.time || '',
        end: p.time ? addMinutes(p.time, 120) : '', owner: 'both', notes: '', link: p.link || '', status: 'idea',
        placeId: p.id, costId: p.costId || '', noLongerMatch: false, tzStart: 'UTC+8', tzEnd: 'UTC+8' };
      data.events.push(ev);
    }
    p.eventId = ev.id;
    return ev;
  }
  function addMinutes(hhmm, mins) {
    const [h, m] = hhmm.split(':').map(Number);
    const t = Math.min(23 * 60 + 59, h * 60 + m + mins);
    return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
  }
  // After any vote change: a Match auto-schedules; losing a Match only tags the event.
  function syncMatch(p) {
    const ev = data.events.find((e) => e.id === p.eventId);
    if (isMatch(p)) {
      const e2 = ensureEventForPlace(p);
      e2.noLongerMatch = false;
      return !ev; // true = newly added
    } else if (ev) {
      ev.noLongerMatch = true;
    }
    return false;
  }

  /* ---------- costs (BRIEF §8) ---------- */
  function toEur(c) {
    const amt = Number(c.amount) || 0;
    const eur = c.cur === 'CNY' ? amt / (data.budget.rate.cnyPerEur || 1) : amt;
    return c.per === 'pp' ? eur * 2 : eur;
  }
  function syncPlaceCost(p) {
    let c = data.costs.find((k) => k.id === p.costId || k.placeId === p.id);
    if (!(Number(p.price) > 0)) { return; }
    if (!c) {
      c = { id: uid('k'), label: p.title, cat: p.cat, amount: Number(p.price), cur: p.cur, per: p.per, status: 'estimate', placeId: p.id, eventId: p.eventId || '' };
      data.costs.push(c);
    } else if (c.status === 'estimate') {
      // editing an estimate never overwrites a confirmed price
      Object.assign(c, { amount: Number(p.price), cur: p.cur, per: p.per, cat: p.cat, label: p.title });
    }
    p.costId = c.id;
  }
  function effectiveAlloc() {
    const a = Object.assign({}, data.budget.alloc);
    data.budget.transfers.forEach((t) => { a[t.from] = (a[t.from] || 0) - t.amount; a[t.to] = (a[t.to] || 0) + t.amount; });
    return a;
  }
  function budgetSummary() {
    const alloc = effectiveAlloc();
    const rows = CAT_ORDER.map((k) => {
      const cs = data.costs.filter((c) => c.cat === k && !c.outside);
      const used = cs.filter((c) => c.status !== 'estimate').reduce((s, c) => s + toEur(c), 0); // committed + paid, once
      const est = cs.filter((c) => c.status === 'estimate').reduce((s, c) => s + toEur(c), 0);
      return { k, alloc: alloc[k] || 0, used, est };
    });
    const total = Object.values(data.budget.alloc).reduce((s, v) => s + (Number(v) || 0), 0);
    const used = rows.reduce((s, r) => s + r.used, 0);
    const outside = data.costs.filter((c) => c.outside);
    return { rows, total, used, remaining: total - used, outside, outsideSum: outside.reduce((s, c) => s + toEur(c), 0) };
  }

  /* ---------- public API ---------- */
  window.store = {
    CATS, CAT_ORDER, CITY_LIB, CITY_COLORS, TRIP_START, TRIP_DAYS,
    uid, addDays, addMinutes, tripDates, voteState, isMatch, toEur, budgetSummary, effectiveAlloc,
    get data() { return data; },
    on(fn) { listeners.push(fn); },
    commit,
    get who() { return localStorage.getItem(WHO_KEY) || 'AT'; },
    set who(v) { localStorage.setItem(WHO_KEY, v); listeners.forEach((fn) => fn(data, 'who')); },
    /* Phase 2 hook: the sync module swaps in the shared plan without echoing it back */
    replaceAll(d, source = 'remote') { data = d; commit(source); },
    city(id) { return data.cities.find((c) => c.id === id); },
    cityForDate(iso) {
      const cs = [...data.cities].sort((a, b) => a.order - b.order);
      // the city you wake up in: from <= date < to (last city includes its end date)
      return cs.find((c, i) => c.from && c.to && iso >= c.from && (iso < c.to || (i === cs.length - 1 && iso <= c.to)));
    },

    /* places */
    savePlace(p) {
      const i = data.places.findIndex((x) => x.id === p.id);
      if (i < 0) data.places.push(p); else data.places[i] = p;
      syncPlaceCost(p);
      const ev = data.events.find((e) => e.id === p.eventId);
      if (ev) { ev.title = p.title; ev.cat = p.cat; ev.city = p.city; if (p.costId) ev.costId = p.costId; }
      const added = syncMatch(p);
      const c = data.costs.find((k) => k.id === p.costId); if (c && p.eventId) c.eventId = p.eventId;
      commit();
      return added;
    },
    vote(placeId, who, v) {
      const p = data.places.find((x) => x.id === placeId);
      p.votes[who] = v;
      const added = syncMatch(p);
      const c = data.costs.find((k) => k.id === p.costId); if (c && p.eventId) c.eventId = p.eventId;
      commit();
      return added;
    },
    scheduleManually(placeId) {
      const p = data.places.find((x) => x.id === placeId);
      const ev = ensureEventForPlace(p); // never duplicates
      if (p.costId) { ev.costId = p.costId; const c = data.costs.find((k) => k.id === p.costId); if (c) c.eventId = ev.id; }
      commit();
      return ev;
    },
    deletePlace(id) {
      const p = data.places.find((x) => x.id === id);
      data.places = data.places.filter((x) => x.id !== id);
      data.events.forEach((e) => { if (e.placeId === id) { e.placeId = ''; } });
      data.costs.forEach((c) => { if (c.placeId === id) c.placeId = ''; });
      commit();
      return p;
    },

    /* events */
    saveEvent(e) {
      const i = data.events.findIndex((x) => x.id === e.id);
      if (i < 0) data.events.push(e); else data.events[i] = e;
      commit();
    },
    moveEvent(id, patch) { // changes time only, never copies
      const e = data.events.find((x) => x.id === id);
      Object.assign(e, patch);
      commit();
    },
    deleteEvent(id, alsoCost) {
      const e = data.events.find((x) => x.id === id);
      data.events = data.events.filter((x) => x.id !== id);
      data.places.forEach((p) => { if (p.eventId === id) p.eventId = ''; });
      if (alsoCost && e.costId) data.costs = data.costs.filter((c) => c.id !== e.costId);
      else data.costs.forEach((c) => { if (c.eventId === id) c.eventId = ''; });
      commit();
    },
    overlaps(e) {
      if (!e.date || !e.start || !e.end || e.endDate) return [];
      return data.events.filter((x) => x.id !== e.id && x.date === e.date && x.start && x.end && !x.endDate && x.start < e.end && e.start < x.end);
    },

    /* costs */
    saveCost(c) {
      const i = data.costs.findIndex((x) => x.id === c.id);
      if (i < 0) data.costs.push(c); else data.costs[i] = c;
      commit();
    },
    deleteCost(id) {
      data.costs = data.costs.filter((c) => c.id !== id);
      data.places.forEach((p) => { if (p.costId === id) p.costId = ''; });
      data.events.forEach((e) => { if (e.costId === id) e.costId = ''; });
      commit();
    },

    /* generic list helpers for todos / packing / links / cities */
    upsert(list, item) {
      const arr = data[list];
      const i = arr.findIndex((x) => x.id === item.id);
      if (i < 0) arr.push(item); else arr[i] = item;
      commit();
    },
    remove(list, id) { data[list] = data[list].filter((x) => x.id !== id); commit(); },

    reset() { freshSample(); commit(); },
    exportJSON() { return JSON.stringify(data, null, 2); },
    importJSON(txt) { const d = JSON.parse(txt); if (d.version !== 1) throw new Error('Unknown format'); data = d; commit(); },
  };
  load();
})();
