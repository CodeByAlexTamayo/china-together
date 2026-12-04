/* ------------------------------------------------------------------
   sync.js: Phase 2 shared plan (BRIEF §11) on Supabase.
   - Sign-in by e-mail link (no passwords). Only addresses in the
     `members` table can read or write (row-level security).
   - The whole plan is one row in `plans` with a version number.
     Saves only succeed if nobody saved in between; otherwise the
     other person's version is fetched, merged (merge.js) and saved again.
   - Live: the other person's saves arrive within a second or two.
   - localStorage stays as an offline cache; edits made offline are
     merged and saved when the connection is back.
   With an empty js/config.js nothing here runs: this-device-only mode.
------------------------------------------------------------------- */
const CFG = window.CHINA_CONFIG || {};
const S = window.store;
const BASE_KEY = 'china2027.s2.sync.base';
const $ = (s) => document.querySelector(s);

window.sync = { active: false };

if (CFG.supabaseUrl && CFG.supabaseAnonKey) start().catch((e) => { console.error(e); status('error', 'Sync could not start: ' + e.message); });

async function start() {
  status('wait', 'Connecting…');
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  const sb = createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: true, detectSessionInUrl: true, flowType: 'pkce' } });
  const PLAN = CFG.planId || 'china-2027';

  let { data: { session } } = await sb.auth.getSession();
  if (!session) {
    status('off', 'Sign in to sync');
    const pill = $('#syncStatus');
    if (pill) { pill.setAttribute('role', 'button'); pill.tabIndex = 0; pill.style.cursor = 'pointer';
      pill.addEventListener('click', () => { if (!window.sync.active) showSignIn(sb); });
      pill.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !window.sync.active) showSignIn(sb); }); }
    showSignIn(sb);
    sb.auth.onAuthStateChange((ev, s) => { if (s && !window.sync.active) { hideSignIn(); boot(sb, PLAN, s); } });
    return;
  }
  boot(sb, PLAN, session);
}

/* ---------------- after sign-in ---------------- */
async function boot(sb, PLAN, session) {
  if (window.sync.booted) return;
  window.sync.booted = true;
  const email = (session.user.email || '').toLowerCase();
  const { data: mem, error: memErr } = await sb.from('members').select('initials').eq('email', email).maybeSingle();
  if (memErr || !mem) {
    status('error', `${email} is not on the trip list`);
    showSignIn(sb, `<b>${esc(email)}</b> isn't on the trip list yet. Ask Alex to add it in Supabase (table <i>members</i>), or sign in with another address.`);
    await sb.auth.signOut(); window.sync.booted = false;
    return;
  }
  const me = mem.initials, other = me === 'AT' ? 'Nico' : 'Alex';
  S.who = me;
  document.querySelectorAll('.who-btn').forEach((b) => { b.disabled = b.dataset.who !== me; b.title = b.dataset.who === me ? `Signed in as ${email}` : 'Only they can vote for themselves'; });
  Object.assign(window.sync, { active: true, email, me, signOut: async () => { await sb.auth.signOut(); localStorage.removeItem(BASE_KEY); location.reload(); } });
  addMenuItem();

  // base = last version both sides agreed on (kept across reloads for offline edits)
  let base = null, baseVersion = 0;
  try { const b = JSON.parse(localStorage.getItem(BASE_KEY)); if (b && b.plan === PLAN) { base = b.data; baseVersion = b.version; } } catch (e) {}
  const setBase = (d, v) => { base = JSON.parse(JSON.stringify(d)); baseVersion = v; localStorage.setItem(BASE_KEY, JSON.stringify({ plan: PLAN, version: v, data: base })); };
  const dirty = () => !base || JSON.stringify(base) !== JSON.stringify(S.data);

  async function fetchRemote() {
    const { data, error } = await sb.from('plans').select('data, version, updated_by, updated_at').eq('id', PLAN).maybeSingle();
    if (error) throw error;
    return data;
  }

  // 1) first load: adopt, merge, or create the shared plan
  let remote = await fetchRemote();
  if (!remote) {
    const { error } = await sb.from('plans').insert({ id: PLAN, data: S.data, version: 1, updated_by: me });
    if (error) throw error;
    setBase(S.data, 1);
    toast('Shared plan created from this device ✓');
  } else if (base && dirty() && remote.version !== baseVersion) {
    absorb(remote, true);
  } else if (base && dirty()) {
    queuePush(); // offline edits on top of the current version
  } else {
    if (!base) localStorage.setItem('china2027.s2.data.before-sync', JSON.stringify(S.data)); // safety copy
    setBase(remote.data, remote.version);
    S.replaceAll(JSON.parse(JSON.stringify(remote.data)), 'remote');
  }
  status('ok', 'Synced');

  // apply the other person's version (merging if this device has unsaved edits)
  function absorb(rem, announce) {
    if (dirty()) {
      const { plan, conflicts } = window.mergePlans(base, S.data, rem.data);
      setBase(rem.data, rem.version);
      S.replaceAll(plan, 'remote');
      if (dirty()) queuePush();
      if (announce) toast(conflicts ? `Merged with ${other}'s changes · ${conflicts} field(s) you both edited kept your version` : `Merged with ${other}'s changes ✓`);
    } else {
      setBase(rem.data, rem.version);
      S.replaceAll(JSON.parse(JSON.stringify(rem.data)), 'remote');
      if (announce && rem.updated_by && rem.updated_by !== me) toast(`${other} updated the plan`);
    }
  }

  // 2) saving: every local edit → debounced compare-and-set on the version
  let timer = null, pushing = false, again = false;
  function queuePush(delay = 700) { clearTimeout(timer); timer = setTimeout(push, delay); status('wait', 'Saving…'); }
  async function push() {
    if (pushing) { again = true; return; }
    pushing = true;
    try {
      for (let i = 0; i < 5 && dirty(); i++) {
        const snapshot = JSON.parse(JSON.stringify(S.data));
        const { data: rows, error } = await sb.from('plans')
          .update({ data: snapshot, version: baseVersion + 1, updated_by: me, updated_at: new Date().toISOString() })
          .eq('id', PLAN).eq('version', baseVersion).select('version');
        if (error) throw error;
        if (rows && rows.length) { setBase(snapshot, rows[0].version); continue; }
        const rem = await fetchRemote();          // someone saved in between → merge and retry
        absorb(rem, true);
      }
      status('ok', 'Synced');
    } catch (e) {
      console.error(e);
      status('error', navigator.onLine ? 'Not saved · retrying' : 'Offline · saved on this device');
      setTimeout(() => queuePush(0), 15000);
    } finally {
      pushing = false;
      if (again) { again = false; queuePush(0); }
    }
  }
  S.on((d, source) => { if (source === 'local') queuePush(); });

  // 3) live: hear the other person's saves; refetch also when the tab comes back
  async function pull() {
    if (pushing) return;
    try { const rem = await fetchRemote(); if (rem && rem.version > baseVersion) absorb(rem, true); status('ok', 'Synced'); }
    catch (e) { status('error', 'Offline · saved on this device'); }
  }
  sb.channel('plan-' + PLAN)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'plans', filter: `id=eq.${PLAN}` }, (p) => { if (!p.new || p.new.version > baseVersion) pull(); })
    .subscribe();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); });
  window.addEventListener('online', () => (dirty() ? queuePush(0) : pull()));
}

/* ---------------- small UI bits ---------------- */
function status(kind, text) {
  const el = $('#syncStatus'); if (!el) return;
  el.textContent = ({ ok: '● ', wait: '◌ ', error: '⚠ ', off: '○ ' }[kind] || '') + text;
  el.dataset.state = kind;
  el.title = window.sync.email ? `Signed in as ${window.sync.email}` : el.title;
}
function toast(msg) { const t = $('#toast'); if (!t) return; t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 3600); }
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function addMenuItem() {
  const menu = $('#dataMenu'); if (!menu || menu.querySelector('[data-act="signout"]')) return;
  const b = document.createElement('button'); b.type = 'button'; b.dataset.act = 'signout';
  b.textContent = `Sign out (${window.sync.email})`;
  b.addEventListener('click', () => window.sync.signOut());
  menu.appendChild(b);
}

function showSignIn(sb, note) {
  hideSignIn();
  const wrap = document.createElement('div');
  wrap.className = 'signin-wrap'; wrap.id = 'signin';
  wrap.innerHTML = `<form class="glass signin" autocomplete="on">
      <div class="zh signin-seal">印</div>
      <h3>Sign in to our shared plan</h3>
      <p>Enter your e-mail. You'll get a link; open it on this device and you're in. No password.</p>
      ${note ? `<p class="signin-note">${note}</p>` : ''}
      <input type="email" name="email" required placeholder="you@example.com" aria-label="E-mail address" autocomplete="email">
      <button class="btn" type="submit">Send me the link</button>
      <button class="btn ghost" type="button" data-skip>Just look around (this device only)</button>
      <p class="signin-msg" role="status" aria-live="polite"></p>
    </form>`;
  document.body.appendChild(wrap);
  const form = wrap.querySelector('form'), msg = wrap.querySelector('.signin-msg');
  wrap.querySelector('[data-skip]').addEventListener('click', hideSignIn);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = form.email.value.trim().toLowerCase();
    msg.textContent = 'Sending…';
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } });
    msg.textContent = error ? 'Could not send: ' + error.message : `Link sent to ${email}. Check your inbox (and spam), then click it on this device.`;
  });
  form.email.focus();
}
function hideSignIn() { const el = document.getElementById('signin'); if (el) el.remove(); }
