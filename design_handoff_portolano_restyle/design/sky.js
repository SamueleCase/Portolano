// Port of Portolano's frontend/src/design/background/constellation.ts (120 points, 12% big,
// links under 170px), plus an optional cursor link for the redesign.
(function () {
  const TAU = Math.PI * 2, LINK2 = 170 * 170;
  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let v = s;
      v = Math.imul(v ^ (v >>> 15), v | 1);
      v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
      return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
    };
  }
  const skies = new Set();
  let raf = 0, last = 0;
  function draw(s, dt, t) {
    const c = s.canvas, W = c.width / 2, H = c.height / 2, x = s.ctx, o = s.opts;
    x.setTransform(2, 0, 0, 2, 0, 0);
    x.clearRect(0, 0, W, H);
    if (o.alpha <= 0) return;
    const pts = s.pts, step = dt * o.speed;
    for (const p of pts) {
      p.x = p.x + (p.vx * step) / W; p.x -= Math.floor(p.x);
      p.y = p.y + (p.vy * step) / H; p.y -= Math.floor(p.y);
    }
    x.lineWidth = 1;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      for (let j = i + 1; j < pts.length; j++) {
        const b = pts[j], dx = (a.x - b.x) * W, dy = (a.y - b.y) * H, d = dx * dx + dy * dy;
        if (d >= LINK2) continue;
        x.strokeStyle = `rgba(${o.line},${(1 - d / LINK2) * 0.34 * o.alpha})`;
        x.beginPath(); x.moveTo(a.x * W, a.y * H); x.lineTo(b.x * W, b.y * H); x.stroke();
      }
    }
    const cur = o.cursor && s.cursor;
    pts.forEach((p, i) => {
      const px = p.x * W, py = p.y * H;
      if (cur) {
        const dx = px - cur.x, dy = py - cur.y, d = dx * dx + dy * dy;
        if (d < LINK2) {
          x.strokeStyle = `rgba(${o.point},${(1 - d / LINK2) * 0.8 * o.alpha})`;
          x.lineWidth = 1.4;
          x.beginPath(); x.moveTo(cur.x, cur.y); x.lineTo(px, py); x.stroke();
          x.lineWidth = 1;
        }
      }
      x.fillStyle = `rgba(${o.point},${0.75 * o.alpha})`;
      x.beginPath(); x.arc(px, py, p.big ? 3 : 1.7, 0, TAU); x.fill();
      if (p.big) {
        x.strokeStyle = `rgba(${o.point},${0.3 * o.alpha})`;
        x.beginPath(); x.arc(px, py, 7 + 5 * (0.5 + 0.5 * Math.sin(t * 1.6 + i)), 0, TAU); x.stroke();
      }
    });
  }
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    skies.forEach((s) => { if (!s.canvas.isConnected) skies.delete(s); else draw(s, dt, now / 1000); });
    raf = skies.size ? requestAnimationFrame(tick) : 0;
  }
  window.PortolanoSky = {
    mount(canvas, opts) {
      let s = canvas.__sky;
      if (!s) {
        const r = rng(Number(canvas.dataset.seed || 7));
        s = canvas.__sky = {
          canvas, ctx: canvas.getContext('2d'), cursor: null, opts: {},
          pts: Array.from({ length: 120 }, () => ({ x: r(), y: r(), vx: (r() - 0.5) * 26, vy: (r() - 0.5) * 26, big: r() < 0.12 })),
        };
        const host = canvas.parentElement;
        host.addEventListener('pointermove', (e) => {
          const b = canvas.getBoundingClientRect();
          s.cursor = { x: ((e.clientX - b.left) / b.width) * (canvas.width / 2), y: ((e.clientY - b.top) / b.height) * (canvas.height / 2) };
        }, { passive: true });
        host.addEventListener('pointerleave', () => { s.cursor = null; });
      }
      s.opts = Object.assign({ line: '201,195,182', point: '127,194,160', speed: 1, alpha: 1, cursor: false }, opts);
      skies.add(s);
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
      return s;
    },
  };
})();
