// Guarda copias estáticas de pantallas de la app real (HTML + CSS de la app) en video-src/screens/, para que
// anuncio.html las anime (contar números, mover tarjetas, escribir notas…) igual que el primer anuncio.
// Necesita la app corriendo con los datos de ejemplo (ver screens-src/ y el README), como capture.js.
// Uso: APP=http://localhost:3000 EMAIL=… PASSWORD=… node video-src/snapshot.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const APP = (process.env.APP || 'http://localhost:3000').replace(/\/$/, '');
const OUT = path.join(__dirname, 'screens');
const DESK = { width: 1440, height: 900 }, PHONE = { width: 390, height: 844 };

// [archivo, tamaño, ruta o función que la encuentra, preparar(page)]
const PAGES = [
  ['cotizar', PHONE, '/panel/cotizar', fillQuote],
  ['proyectos', DESK, '/panel/trabajos'],
  ['agenda', DESK, '/panel/agenda'],
  ['notas', PHONE, async (p) => `${await jobHref(p, 'Remodelación de cocina')}?tab=minutas`],
  ['pago', PHONE, async (p) => payHref(p)],
  ['asistente', DESK, '/panel/asistente'],
  ['finanzas', DESK, '/panel/finanzas'],
];

async function jobHref(p, project) {
  await p.goto(APP + '/panel/proyectos', { waitUntil: 'networkidle' });
  return p.locator('a', { hasText: project }).first().getAttribute('href');
}
async function payHref(p) {
  await p.goto(APP + '/panel/asistente', { waitUntil: 'networkidle' });
  return ((await p.content()).match(/\/pay\/[0-9a-f-]{36}/) || [])[0];
}
async function fillQuote(p) {
  await p.locator('input[role=combobox]').fill('Residencia Mo');
  await p.locator('#cust-list li').first().click();
  await p.getByLabel('Proyecto / servicio').fill('Remodelación de baño');
  await p.getByLabel('Horas requeridas').fill('32');
  await p.getByLabel('Tarifa al cliente ($/h)').fill('70');
  await p.getByLabel('Costo interno ($/h)').fill('45');
  await p.getByLabel('IVU %').fill('11.5');
  const inv = p.getByPlaceholder('Buscar en tu inventario');
  for (const [name, qty] of [['Pintura interior', 14], ['Cemento', 10], ['Breaker', 4]]) {
    await inv.fill(name);
    await p.locator('button:has-text("Añadir")').first().click();
    await p.locator('input.qty').last().fill(String(qty));
  }
  await inv.fill('');
  await p.evaluate(() => document.activeElement?.blur());
}

// Pasa a atributos lo que el navegador guarda solo en propiedades (valores de campos), quita los scripts
// y deja el HTML listo para abrir sin la app
function freeze() {
  document.querySelectorAll('input').forEach((i) => {
    if (i.type === 'checkbox' || i.type === 'radio') i.checked ? i.setAttribute('checked', '') : i.removeAttribute('checked');
    else i.setAttribute('value', i.value);
  });
  document.querySelectorAll('textarea').forEach((t) => { t.textContent = t.value; });
  document.querySelectorAll('select').forEach((s) => [...s.options].forEach((o) => o.selected ? o.setAttribute('selected', '') : o.removeAttribute('selected')));
  document.querySelectorAll('script, link, next-route-announcer, nextjs-portal, .topbar-progress').forEach((e) => e.remove());
  document.querySelectorAll('[href]').forEach((a) => a.setAttribute('href', '#'));
  document.querySelectorAll('form[action]').forEach((f) => f.removeAttribute('action'));
  const st = document.createElement('link'); st.rel = 'stylesheet'; st.href = 'app.css'; document.head.prepend(st);
  return '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
}

(async () => {
  if (!process.env.EMAIL || !process.env.PASSWORD) throw new Error('Faltan EMAIL y PASSWORD');
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const ctx = await b.newContext();
  await ctx.addCookies([{ name: 'lang', value: 'es', url: APP }, { name: 'theme', value: 'light', url: APP }]);
  const lp = await ctx.newPage();
  await lp.goto(APP + '/login');
  await lp.fill('input[name=email]', process.env.EMAIL);
  await lp.fill('input[name=password]', process.env.PASSWORD);
  await Promise.all([lp.waitForURL(/\/panel/, { timeout: 30000 }), lp.click('button.block')]);
  // CSS de la app con las fuentes del sitio (las mismas Poppins)
  const cssHref = await lp.evaluate(() => document.querySelector('link[rel=stylesheet]').href);
  let css = await (await lp.request.get(cssHref)).text();
  css = css.replace(/url\(\/_next\/static\/media\/poppins-latin-(\d+)-normal\.[a-z0-9]+\.woff2\) format\("woff2"\),url\([^)]*\) format\("woff"\)/g,
    'url(../../assets/fonts/poppins-latin-$1-normal.woff2) format("woff2")');
  fs.writeFileSync(path.join(OUT, 'app.css'), css);
  const state = await ctx.storageState();

  for (const [name, vp, route, prepare] of PAGES) {
    const c = await b.newContext({ viewport: vp, storageState: state, isMobile: vp.width < 500, hasTouch: vp.width < 500 });
    const p = await c.newPage();
    const r = typeof route === 'function' ? await route(p) : route;
    await p.goto(APP + r, { waitUntil: 'networkidle' });
    await p.waitForSelector('main#main h1, main h1, .auth, .pay, body', { timeout: 15000 });
    await p.waitForTimeout(800);
    if (prepare) await prepare(p);
    const html = (await p.evaluate(freeze)).split(APP).join('https://bizcontrol.app');
    fs.writeFileSync(path.join(OUT, name + '.html'), html);
    console.log('✓', name, (html.length / 1024).toFixed(0) + ' KB');
    await c.close();
  }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
