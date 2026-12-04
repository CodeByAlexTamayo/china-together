/* =================================================================
   Motion for Status 2
   1. silk threads on the cover that bend away from the mouse / finger
   2. sections and cards rise in as they scroll into view
   Everything stays still when the person prefers reduced motion.
================================================================= */
(function () {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. threads ---------- */
  const cv = document.getElementById('threads');
  const cover = document.querySelector('.cover');
  if (cv && cover) {
    const ctx = cv.getContext('2d');
    const LINES = 11, STEP = 14, R = 150, PUSH = 46;
    let W = 0, H = 0, dpr = 1, lines = [], t = 0, running = false;
    const ptr = { x: -9999, y: -9999, on: false };

    function build() {
      const r = cover.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      const n = Math.ceil(W / STEP) + 2;
      lines = Array.from({ length: LINES }, (_, i) => ({
        base: H * (0.56 + i * 0.022),                  // a loose band across the lower middle
        amp: 10 + (i % 4) * 5, freq: 0.0028 + (i % 3) * 0.0009, phase: i * 0.9, speed: 0.35 + (i % 5) * 0.08,
        red: i === 6,
        off: new Float32Array(n),                       // eased push per point
      }));
    }
    function frame() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      lines.forEach((L) => {
        ctx.beginPath();
        for (let k = 0; k < L.off.length; k++) {
          const x = (k - 1) * STEP;
          let y = L.base + Math.sin(x * L.freq + L.phase + t * L.speed) * L.amp + Math.sin(x * L.freq * 2.3 + t * 0.6) * L.amp * 0.25;
          // the pointer pushes the thread away, it springs back when it leaves
          let target = 0;
          if (ptr.on) {
            const dx = x - ptr.x, dy = y - ptr.y, d = Math.hypot(dx, dy);
            if (d < R) { const f = 1 - d / R; target = (dy >= 0 ? 1 : -1) * f * f * PUSH; }
          }
          L.off[k] += (target - L.off[k]) * 0.12;
          y += L.off[k];
          k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.lineWidth = L.red ? 1.3 : 0.7;
        ctx.strokeStyle = L.red ? 'rgba(158, 27, 27, .8)' : 'rgba(22, 25, 29, .32)';
        ctx.shadowBlur = 0;
        ctx.stroke();
      });
    }
    function loop() { if (!running) return; t += 0.016; frame(); requestAnimationFrame(loop); }
    function start() { if (running || reduced) return; running = true; requestAnimationFrame(loop); }
    function stop() { running = false; }

    const move = (cx, cy) => { const r = cover.getBoundingClientRect(); ptr.x = cx - r.left; ptr.y = cy - r.top; ptr.on = true; };
    cover.addEventListener('pointermove', (e) => move(e.clientX, e.clientY), { passive: true });
    cover.addEventListener('pointerdown', (e) => move(e.clientX, e.clientY), { passive: true });
    cover.addEventListener('pointerleave', () => { ptr.on = false; });
    cover.addEventListener('touchend', () => { ptr.on = false; }, { passive: true });

    build(); frame();
    let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { build(); frame(); }, 120); });
    if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => (en.isIntersecting ? start() : stop())).observe(cover);
    else start();
  }

  /* ---------- 2. reveal on scroll ---------- */
  document.documentElement.classList.add('motion');
  const targets = document.querySelectorAll('.page-head, .map-panel, .cal-main, .plan-grid, #cities, .city-detail, #totals, .budget-grid, .strip, .filters, #cards, .next-panel, .next-extra');
  if (reduced || !('IntersectionObserver' in window)) { targets.forEach((el) => el.classList.add('in')); return; }
  const io = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  targets.forEach((el) => { el.classList.add('rv'); io.observe(el); });
})();
