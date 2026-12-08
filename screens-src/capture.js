// Genera las capturas de assets/screens a partir de estas pantallas.
// Uso: node screens-src/capture.js   (con el servidor local: python3 -m http.server 8765)
const { chromium } = require('playwright');
const path = require('path');
const OUT = path.join(__dirname, '..', 'assets', 'screens');
const BASE = process.env.BASE || 'http://localhost:8765/screens-src/';
const SHOTS = [
  ['resumen', { width: 1440, height: 900 }],
  ['proyectos', { width: 1440, height: 900 }],
  ['agenda', { width: 1440, height: 900 }],
  ['finanzas', { width: 1440, height: 900 }],
  ['resumen', { width: 390, height: 844 }, 'resumen-movil'],
  ['cotizar', { width: 390, height: 844 }, 'cotizar-movil'],
  ['proyectos', { width: 390, height: 844 }, 'proyectos-movil'],
  ['pago', { width: 390, height: 844 }, 'pago-movil'],
];
(async () => {
  const b = await chromium.launch();
  for (const [page, vp, name] of SHOTS) {
    const p = await b.newPage({ viewport: vp, deviceScaleFactor: 2 });
    await p.goto(BASE + page + '.html');
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(OUT, (name || page) + '.png') });
    await p.close();
  }
  await b.close();
})();
