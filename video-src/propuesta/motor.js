// Motor del anuncio "Esferas": todo depende solo del tiempo t (segundos), así se puede grabar cuadro por cuadro.
// 120 pulsos por minuto: un pulso = 0.5 s, un compás = 2 s. Los rebotes caen en los pulsos de la música (sonido.py).
const G = 5200; // gravedad en px/s²
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, u) => a + (b - a) * u;
const E = {
  lin: (u) => u, in: (u) => u * u * u, out: (u) => 1 - (1 - u) ** 3, ease: (u) => (u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2),
  expo: (u) => (u >= 1 ? 1 : 1 - 2 ** (-10 * u)), back: (u) => 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2, inback: (u) => 2.2 * u ** 3 - 1.2 * u ** 2,
};
const seg = (t, a, b, e = E.lin) => e(clamp((t - a) / (b - a)));
// Resorte: 0 antes de t0, llega a 1 y se pasa un poco (f = rapidez, z = freno)
const spring = (t, t0, f = 2.4, z = 0.5) => {
  const x = t - t0; if (x <= 0) return 0;
  const w = 2 * Math.PI * f, d = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * x) * (Math.cos(d * x) + ((z * w) / d) * Math.sin(d * x));
};
// Golpe que se amortigua (para lo que recibe el rebote: palabras, filas, botones)
const hit = (t, t0, f = 4, d = 8) => { const x = t - t0; return x <= 0 ? 0 : Math.exp(-d * x) * Math.sin(2 * Math.PI * f * x) };
const money = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Colores de las esferas: [claro, base]
const COL = {
  azul: ['#8FB0FF', '#2A57FF'], verde: ['#86F2B8', '#0FAE66'], morado: ['#C3A6FF', '#6A35F2'], ambar: ['#FFE06B', '#FF9A0A'], coral: ['#FFA48F', '#FA3E50'],
  noche: ['#170D4A', '#130A40'], claro: ['#F2F3F7', '#F2F3F7'], logo1: ['#147D5C', '#147D5C'], logo2: ['#34D399', '#34D399'],
};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, u) => { const A = rgb(a), B = rgb(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], u))).join(',')})` };

// Espacios: transformaciones de tarjetas y teléfonos a los que una esfera puede quedar pegada (x' = x0 + s·x)
const SPACE = {};
const world = (p, t) => { const f = p.sp && SPACE[p.sp]; if (!f) return p; const q = f(t); return { ...p, x: q.x + q.s * p.x, y: q.y + q.s * p.y, w: p.w * q.s, h: p.h * q.s, r: p.r == null ? null : p.r * q.s } };

class Ball {
  constructor(name, col) {
    this.name = name; this.k = []; this.col = col; this.fn = null;
    this.el = document.createElement('div'); this.el.className = 'ball'; this.el.innerHTML = '<span class="in"></span>'; this.in = this.el.firstChild;
  }
  at(t, p) { this.k.push({ t, ty: 'set', o: {}, p: { op: 1, col: this.col, r: null, sp: null, z: 1, txt: '', txtOp: 1, ...(this.k.length ? this.k[this.k.length - 1].p : {}), ...p } }); return this }
  to(t, p, ty = 'ease', o = {}) { this.k.push({ t, ty, o, p: { ...this.k[this.k.length - 1].p, ...p } }); return this }
  hop(t, p, o = {}) { return this.to(t, p, 'hop', o) }
  fall(t, p, o = {}) { return this.to(t, p, 'fall', o) }
  raw(t) {
    const k = this.k; if (!k.length || t < k[0].t) return null;
    let i = k.length - 1; while (k[i].t > t) i--;
    const a = k[i], b = k[i + 1]; if (!b || b.ty === 'set') return world(a.p, t);
    const A = world(a.p, t), B = world(b.p, t), T = b.t - a.t, u = (t - a.t) / T, m = { ...A, z: Math.max(A.z, B.z) };
    let ux = u, uy = u, us = E.ease(clamp(u * 1.0));
    if (b.ty === 'hop') { const H = b.o.H ?? (G * T * T) / 8; m.x = lerp(A.x, B.x, u); m.y = lerp(A.y, B.y, u) - 4 * H * u * (1 - u) }
    else {
      if (b.ty === 'fall') { ux = u; uy = u * u } else if (b.ty === 'spring') { ux = uy = us = spring(t, a.t, b.o.f ?? 2.4, b.o.z ?? 0.5) } else ux = uy = us = (E[b.ty] || E.ease)(u);
      m.x = lerp(A.x, B.x, ux); m.y = lerp(A.y, B.y, uy);
    }
    m.w = lerp(A.w, B.w, us); m.h = lerp(A.h, B.h, us); m.op = lerp(A.op, B.op, u);
    const ra = A.r ?? Math.min(A.w, A.h) / 2, rb = B.r ?? Math.min(B.w, B.h) / 2; m.r = A.r == null && B.r == null ? null : lerp(ra, rb, clamp(us));
    if (A.col !== B.col) { m.c2 = B.col; m.cu = clamp(b.o.cu ? seg(u, ...b.o.cu) : us) }
    m.txt = u > 0.6 ? B.txt : A.txt; m.txtOp = A.txt === B.txt ? 1 : u > 0.6 ? (u - 0.6) / 0.4 : clamp(1 - u / 0.4);
    return m;
  }
  // Aplastarse al caer y estirarse con la velocidad
  squash(t) {
    let S = 0, near = 0;
    for (const k of this.k) if ((k.ty === 'hop' || k.ty === 'fall') && k.o.land !== false) {
      const d = t - k.t; if (Math.abs(d) > 0.9) continue;
      const A = k.o.sq ?? 0.17; S += A * Math.exp(-((d / 0.045) ** 2)); near = Math.max(near, Math.exp(-((d / 0.06) ** 2)));
      const rest = !this.k.some((n) => n.t > k.t && n.t <= k.t + 0.55 && (n.ty === 'hop' || n.ty === 'fall')) && !this.k.some((n, j) => this.k[j - 1] === k && n.ty === 'hop');
      if (rest && d > 0) S += A * 0.75 * Math.exp(-7 * d) * Math.sin(2 * Math.PI * 3.4 * d - 0.5) * (1 - Math.exp(-((d / 0.05) ** 2)));
    }
    return [S, near];
  }
  draw(t) {
    const m = this.fn && this.fn(t) || this.raw(t), s = this.el.style;
    if (!m || m.op <= 0.003 || m.w < 0.6) { s.display = 'none'; return }
    let { x, y, w, h } = m; let S = m.S ?? 0;
    if (m.S == null) {
      const [q, near] = this.squash(t), e = 1 / 120, p = this.raw(t - e) || m, n = this.raw(t + e) || m, vx = (n.x - p.x) / (2 * e), vy = (n.y - p.y) / (2 * e);
      const st = clamp(Math.max(Math.abs(vy) - Math.abs(vx) * 0.8, 0) / 2600, 0, 1) * 0.15 * (1 - near) * (m.w < 420 ? 1 : 0); S = q - st;
    }
    const nh = h * (1 - S), nw = w * (1 + S * (S > 0 ? 0.62 : 0.6)); y += S > 0 ? (h - nh) / 2 : 0; w = nw; h = nh;
    const c = COL[m.col], c2 = m.c2 && COL[m.c2], u = m.cu ?? 0, l = c2 ? mix(c[0], c2[0], u) : c[0], b = c2 ? mix(c[1], c2[1], u) : c[1];
    s.display = 'block'; s.zIndex = m.z; s.opacity = m.op; s.width = w + 'px'; s.height = h + 'px'; s.transform = `translate(${x - w / 2}px,${y - h / 2}px)`;
    s.borderRadius = m.r != null ? m.r + 'px' : S > 0 && Math.abs(m.w - m.h) < 1 ? '50%' : Math.min(w, h) / 2 + 'px';
    s.background = `radial-gradient(${m.w > m.h * 1.6 || m.h > m.w * 1.6 ? 'farthest-side' : 'circle'} at 66% 27%, ${l} 0%, ${mixCss(l, b, 0.42)} 38%, ${b} 82%)`;
    if (this.in._h !== m.txt) { this.in.innerHTML = m.txt; this.in._h = m.txt } this.in.style.opacity = m.txtOp; this.in.style.fontSize = Math.min(w, h) * 0.36 + 'px';
  }
}
const mixCss = (a, b, u) => { const p = (c) => (c[0] === '#' ? rgb(c) : c.match(/\d+/g).map(Number)), A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], u))).join(',')})` };

// Simulación del desorden: círculos con gravedad que chocan entre sí. Es siempre igual (semilla fija).
function simulate({ floor, t0, t1, balls }) {
  const dt = 1 / 960, rec = balls.map(() => []), contacts = balls.map(() => []), ev = [];
  const b = balls.map((q) => ({ ...q, on: false })); let n = 0;
  for (let t = t0; t <= t1 + 1e-6; t += dt, n++) {
    b.forEach((q, i) => {
      if (!q.on && t >= q.t) q.on = true; if (!q.on) return;
      q.vy += G * dt; q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.y + q.r > floor && q.vy > 0) { const v = q.vy; q.y = floor - q.r; q.vy = -v * q.e; if (v > 420) { contacts[i].push([t, clamp(v / 3200)]); ev.push({ t, i, v: clamp(v / 3000), x: q.x }) } if (Math.abs(q.vy) < 160) q.vy = -(900 + ((i * 397) % 700)) }
      if (q.x - q.r < 0 && q.vx < 0) q.vx *= -0.9; if (q.x + q.r > 1920 && q.vx > 0) q.vx *= -0.9;
    });
    for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
      const p = b[i], q = b[j]; if (!p.on || !q.on) continue;
      const dx = q.x - p.x, dy = q.y - p.y, R = p.r + q.r, d2 = dx * dx + dy * dy; if (d2 >= R * R || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, mp = p.r ** 2, mq = q.r ** 2, rel = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny, ov = R - d;
      p.x -= (nx * ov * mq) / (mp + mq); p.y -= (ny * ov * mq) / (mp + mq); q.x += (nx * ov * mp) / (mp + mq); q.y += (ny * ov * mp) / (mp + mq);
      if (rel < 0) { const J = (-(1.92) * rel) / (1 / mp + 1 / mq); p.vx -= (J * nx) / mp; p.vy -= (J * ny) / mp; q.vx += (J * nx) / mq; q.vy += (J * ny) / mq; if (-rel > 900) ev.push({ t, i: p.r < q.r ? i : j, v: clamp(-rel / 4200) * 0.7, x: (p.x + q.x) / 2 }) }
    }
    if (n % 4 === 0) b.forEach((q, i) => rec[i].push(q.on ? [q.x, q.y] : null));
  }
  const step = dt * 4;
  return {
    ev,
    pos: (i, t) => { const f = clamp((t - t0) / step, 0, rec[i].length - 1.001), a = Math.floor(f), A = rec[i][a], B = rec[i][a + 1]; return A && B ? { x: lerp(A[0], B[0], f - a), y: lerp(A[1], B[1], f - a) } : null },
    squash: (i, t) => { let S = 0; for (const [c, v] of contacts[i]) { const d = t - c; if (Math.abs(d) < 0.2) S += 0.2 * v * Math.exp(-((d / 0.045) ** 2)) } return S },
  };
}
