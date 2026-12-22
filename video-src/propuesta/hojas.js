// Hoja de contactos para revisar: node hojas.js salida.jpg 0 56 0.5 [columnas] [es|en]
const { chromium } = require('playwright'); const { execFileSync } = require('child_process'); const fs = require('fs'), os = require('os'), path = require('path');
const [, , out, a, b, step, cols = 4, lang = 'es'] = process.argv;
(async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'hoja-')), br = await chromium.launch(), p = await br.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', (e) => console.log('ERROR', e.message)); p.on('console', (m) => console.log('consola:', m.text()));
  await p.goto('file://' + path.join(__dirname, 'anuncio.html') + (lang === 'en' ? '?lang=en' : '')); await p.evaluate(() => window.ready);
  let n = 0; for (let t = +a; t <= +b + 1e-6; t += +step) { await p.evaluate((t) => window.render(t), t); await p.screenshot({ path: `${d}/${String(n++).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 85 }) }
  if (process.env.EVENTOS) fs.writeFileSync(process.env.EVENTOS, JSON.stringify(await p.evaluate(() => window.EVENTS)));
  await br.close(); execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', `${d}/%04d.jpg`, '-vf', `scale=${Math.floor(1920 / cols)}:-1,tile=${cols}x${Math.ceil(n / cols)}:padding=4`, '-frames:v', '1', '-q:v', '3', out]); fs.rmSync(d, { recursive: true });
})();
