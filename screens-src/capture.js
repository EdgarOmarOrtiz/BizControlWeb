// Genera las capturas de assets/screens desde la app real de BizControl (repo EdgarOmarOrtiz/BizControl).
// Necesita la app corriendo con datos de ejemplo (ver screens-src/seed.js y el README) y una cuenta Premium con asistente.
// Uso: APP=http://localhost:3000 EMAIL=… PASSWORD=… node screens-src/capture.js
const { chromium } = require('playwright');
const path = require('path');
const OUT = path.join(__dirname, '..', 'assets', 'screens');
const APP = (process.env.APP || 'http://localhost:3000').replace(/\/$/, '');
const EMAIL = process.env.EMAIL, PASSWORD = process.env.PASSWORD;
// Dirección que se muestra en los enlaces de pago de las capturas, en lugar de la del servidor local
const SHOWN_URL = process.env.SHOWN_URL || 'https://bizcontrol.app';
const DESK = { width: 1440, height: 900 }, PHONE = { width: 390, height: 844 };

// [archivo, tamaño, ruta, preparar(page)]
const SHOTS = [
  ['resumen', DESK, '/panel'],
  ['proyectos', DESK, '/panel/trabajos'],
  ['agenda', DESK, '/panel/agenda'],
  ['finanzas', DESK, '/panel/finanzas', (p) => scrollTo(p, 'Cómo te fue', 110)],
  ['asistente', DESK, '/panel/asistente'],
  ['resumen-movil', PHONE, '/panel'],
  ['cotizar-movil', PHONE, '/panel/cotizar', fillQuote],
  ['proyectos-movil', PHONE, '/panel/trabajos'],
  ['pago-movil', PHONE, 'PAY', (p) => p.evaluate(() => window.scrollTo(0, document.body.scrollHeight))],
  ['asistente-movil', PHONE, '/panel/asistente', (p) => scrollTo(p, /^Cobros/, 70)],
];

// Baja hasta el primer elemento con ese texto, dejándolo a `offset` px del borde superior
async function scrollTo(p, text, offset = 0) {
  await p.getByText(text, { exact: false }).first().evaluate((el, o) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - o), offset);
}

// Cotización nueva a medio llenar: cliente, proyecto, horas y dos materiales del inventario
async function fillQuote(p) {
  const cust = p.locator('input[role=combobox]');
  await cust.fill('Residencia Mo');
  await p.locator('#cust-list li').first().click();
  await p.getByLabel('Proyecto / servicio').fill('Pintura interior y reparación de paredes');
  await p.getByLabel('Horas requeridas').fill('32');
  await p.getByLabel('Tarifa al cliente ($/h)').fill('70');
  await p.getByLabel('Costo interno ($/h)').fill('45');
  await p.getByLabel('IVU %').fill('11.5');
  const inv = p.getByPlaceholder('Buscar en tu inventario');
  for (const [name, qty] of [['Pintura interior', 14], ['Cemento', 10]]) {
    await inv.fill(name);
    await p.locator('button:has-text("Añadir")').first().click();
    await p.locator('input.qty').last().fill(String(qty));
  }
  await inv.fill('');
  await p.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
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

// Cambia la dirección del servidor local por la que se muestra en las capturas
function hideLocalUrl([from, to]) {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) if (n.nodeValue.includes(from)) n.nodeValue = n.nodeValue.split(from).join(to);
  document.querySelectorAll('textarea,input').forEach((el) => { if (el.value.includes(from)) el.value = el.value.split(from).join(to); });
}

(async () => {
  if (!EMAIL || !PASSWORD) throw new Error('Faltan EMAIL y PASSWORD de la cuenta de ejemplo');
  const b = await chromium.launch();
  const login = await b.newContext();
  await login.addCookies([{ name: 'lang', value: 'es', url: APP }, { name: 'theme', value: 'light', url: APP }]);
  const lp = await login.newPage();
  await lp.goto(APP + '/login');
  await lp.fill('input[name=email]', EMAIL);
  await lp.fill('input[name=password]', PASSWORD);
  await Promise.all([lp.waitForURL(/\/panel/, { timeout: 30000 }), lp.click('button.block')]);
  // Enlace de pago de una factura con saldo (para "pago-movil")
  // (sale del primer mensaje de cobro del asistente)
  await lp.goto(APP + '/panel/asistente');
  const pay = process.env.PAY_PATH || ((await lp.content()).match(/\/pay\/[0-9a-f-]{36}/) || [])[0];
  const state = await login.storageState();
  await login.close();

  for (const [name, vp, route, prepare] of SHOTS) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, storageState: state, hasTouch: vp.width < 500, isMobile: vp.width < 500 });
    const p = await ctx.newPage();
    const url = route === 'PAY' ? (pay && new URL(pay, APP).href) : APP + route;
    if (!url) { console.warn('Sin enlace de pago: omito', name); await ctx.close(); continue; }
    await p.goto(url, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    if (prepare) await prepare(p);
    await p.evaluate(hideLocalUrl, [APP, SHOWN_URL]);
    if (vp.width < 500) await p.evaluate(addPhoneChrome);
    await p.waitForTimeout(400);
    await p.screenshot({ path: path.join(OUT, name + '.png') });
    console.log('✓', name);
    await ctx.close();
  }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
