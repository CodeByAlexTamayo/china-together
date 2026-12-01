/* ------------------------------------------------------------------
   merge.js: three-way merge of the plan, so one person's edits never
   silently overwrite the other's (BRIEF §11).
   base   = the last version both devices agreed on
   local  = this device's version (with its unsaved edits)
   remote = the version the other person just saved
   Rules: whatever only one side changed wins; records are matched by id;
   an edit beats a delete; if both changed the SAME field, this device's
   value is kept and counted as a conflict (so the UI can say so).
------------------------------------------------------------------- */
(function (root) {
  const LISTS = ['cities', 'places', 'events', 'costs', 'todos', 'packing', 'links'];
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

  function mergeValue(b, l, r, stats) {
    if (same(l, b)) return clone(r);
    if (same(r, b) || same(l, r)) return clone(l);
    if (isObj(l) && isObj(r)) {
      const out = {};
      const keys = new Set([...Object.keys(l), ...Object.keys(r), ...Object.keys(isObj(b) ? b : {})]);
      keys.forEach((k) => {
        const v = mergeValue(isObj(b) ? b[k] : undefined, l[k], r[k], stats);
        if (v !== undefined) out[k] = v;
      });
      return out;
    }
    if (Array.isArray(l) && Array.isArray(r) && [...l, ...r].every((x) => isObj(x) && x.id)) {
      return mergeList(Array.isArray(b) ? b : [], l, r, stats);
    }
    stats.conflicts++;
    return clone(l);
  }

  function mergeList(b, l, r, stats) {
    const B = new Map(b.map((x) => [x.id, x])), L = new Map(l.map((x) => [x.id, x])), R = new Map(r.map((x) => [x.id, x]));
    const order = [...r.map((x) => x.id), ...l.map((x) => x.id).filter((id) => !R.has(id))];
    const out = [];
    order.forEach((id) => {
      const bv = B.get(id), lv = L.get(id), rv = R.get(id);
      let v;
      if (same(lv, bv)) v = rv;                        // only remote changed (or deleted)
      else if (same(rv, bv)) v = lv;                   // only local changed (or deleted)
      else if (lv === undefined) v = rv;               // deleted here, edited there → keep the edit
      else if (rv === undefined) v = lv;               // edited here, deleted there → keep the edit
      else v = mergeValue(bv, lv, rv, stats);          // both edited → field by field
      if (v !== undefined) out.push(clone(v));
    });
    return out;
  }

  function mergePlans(base, local, remote) {
    const stats = { conflicts: 0 };
    base = base || {};
    const out = clone(remote);
    LISTS.forEach((k) => { out[k] = mergeList(base[k] || [], local[k] || [], remote[k] || [], stats); });
    out.budget = mergeValue(base.budget, local.budget, remote.budget, stats);
    out.sample = !!(local.sample && remote.sample);
    return { plan: out, conflicts: stats.conflicts };
  }

  root.mergePlans = mergePlans;
  if (typeof module !== 'undefined') module.exports = { mergePlans };
})(typeof window !== 'undefined' ? window : globalThis);
