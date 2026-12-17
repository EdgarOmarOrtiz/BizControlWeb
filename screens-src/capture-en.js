// Capturas en inglés para en/index.html (assets/screens/en/), sin la app corriendo: salen de las copias de las pantallas
// reales en video-src/screens/en/ (snapshot.js + translate-screens.js), con el mismo tamaño, posición y marco de teléfono
// que capture.js. Uso: python3 -m http.server 8080 &   y luego   node screens-src/capture-en.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'assets', 'screens', 'en');
const BASE = (process.env.URL || 'http://localhost:8080') + '/video-src/screens/en/';
const DESK = { width: 1440, height: 900 }, PHONE = { width: 390, height: 844 };

// [archivo, tamaño, pantalla, preparar(page)]: los mismos encuadres que capture.js
const SHOTS = [
  ['resumen', DESK, 'resumen.html'],
  ['proyectos', DESK, 'proyectos.html'],
  ['agenda', DESK, 'agenda.html'],
  ['finanzas', DESK, 'finanzas.html', (p) => scrollTo(p, 'How you did', 110)],
  ['asistente', DESK, 'asistente.html'],
  ['resumen-movil', PHONE, 'resumen.html'],
  ['cotizar-movil', PHONE, 'cotizar.html', (p) => p.evaluate(() => { const k = document.querySelector('.picker'); if (k) k.parentElement.style.display = 'none'; document.querySelectorAll('details').forEach((d) => d.removeAttribute('open')); })],
  ['proyectos-movil', PHONE, 'proyectos.html'],
  ['pago-movil', PHONE, 'pago.html', (p) => p.evaluate(() => window.scrollTo(0, document.body.scrollHeight))],
  ['asistente-movil', PHONE, 'asistente.html', (p) => scrollTo(p, /^Payments(?! to)/, 70)],
];

async function scrollTo(p, text, offset = 0) {
  await p.getByText(text, { exact: false }).first().evaluate((el, o) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - o), offset);
}

// Barra de estado y barra de inicio de un iPhone para que las capturas móviles se vean reales
function addPhoneChrome() {
  const css = `
    .sb{position:fixed;top:0;left:0;right:0;height:50px;z-index:9999;display:flex;justify-content:space-between;align-items:center;padding:4px 30px 0 46px;font:600 17px -apple-system,"SF Pro Text","Poppins",sans-serif;color:#1b2559;background:var(--bg,#f4f7fe)}
    .sb span{display:flex;gap:6px;align-items:center}
    .hi{position:fixed;left:50%;bottom:6px;width:134px;height:5px;margin-left:-67px;border-radius:9px;background:#1b2559;z-index:10000}
    html{scroll-padding-top:50px}
    body{border-top:50px solid var(--bg,#f4f7fe)}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const sb = document.createElement('div'); sb.className = 'sb';
  sb.innerHTML = `<b style="font-weight:600">9:41</b><span>
    <svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" fill="currentColor"/><rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="currentColor"/><rect x="10" y="3" width="3" height="9" rx="1" fill="currentColor"/><rect x="15" y="0" width="3" height="12" rx="1" fill="currentColor"/></svg>
    <svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.3A10.4 10.4 0 0 0 8 .4 10.4 10.4 0 0 0 .8 3.3L2 4.6a8.6 8.6 0 0 1 6-2.4Zm0 3.6c1.3 0 2.5.5 3.4 1.3l1.2-1.3A6.8 6.8 0 0 0 8 4a6.8 6.8 0 0 0-4.6 1.8l1.2 1.3c.9-.8 2.1-1.3 3.4-1.3Zm0 3.5c-.6 0-1.1.2-1.5.6L8 11.6l1.5-1.7c-.4-.4-.9-.6-1.5-.6Z" fill="currentColor"/></svg>
    <svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="20" height="9" rx="2" fill="currentColor"/><path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z" fill="currentColor" opacity=".5"/></svg></span>`;
  document.body.appendChild(sb);
  const hi = document.createElement('div'); hi.className = 'hi'; document.body.appendChild(hi);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  for (const [name, vp, file, prepare] of SHOTS) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: vp.width < 500, isMobile: vp.width < 500 });
    const p = await ctx.newPage();
    await p.goto(BASE + file, { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready);
    if (prepare) await prepare(p);
    if (vp.width < 500) await p.evaluate(addPhoneChrome);
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(OUT, name + '.png') });
    console.log('✓', name);
    await ctx.close();
  }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
