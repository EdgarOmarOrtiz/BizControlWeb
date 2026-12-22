// Graba el anuncio: node grabar.js [es|en]  → bizcontrol-esferas[-en].mp4 (1080p, 60 cuadros por segundo) y su portada.
// 4 navegadores en paralelo; necesita ffmpeg y python3 con numpy.
const { chromium } = require('playwright'); const { execFileSync, spawnSync } = require('child_process'); const fs = require('fs'), os = require('os'), path = require('path');
const LANG = process.argv[2] === 'en' ? 'en' : 'es', SUF = LANG === 'en' ? '-en' : '', FPS = 60, W = 4, OUT = path.join(__dirname, `bizcontrol-esferas${SUF}.mp4`);
(async () => {
  const d = fs.mkdtempSync(path.join(process.env.TMP_VIDEO || os.tmpdir(), 'esferas-')), url = 'file://' + path.join(__dirname, 'anuncio.html') + (LANG === 'en' ? '?lang=en' : ''); let total = 0, ev;
  await Promise.all(Array.from({ length: W }, async (_, k) => {
    const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); await p.goto(url); await p.evaluate(() => window.ready);
    total = FPS * (await p.evaluate(() => window.DUR)); if (!k) ev = await p.evaluate(() => window.EVENTS); const c = await p.context().newCDPSession(p);
    for (let f = Math.floor((total * k) / W); f < Math.floor((total * (k + 1)) / W); f++) { await p.evaluate((t) => window.render(t), f / FPS); const { data } = await c.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true }); fs.writeFileSync(path.join(d, `f${String(f).padStart(5, '0')}.png`), Buffer.from(data, 'base64')) }
    await b.close();
  }));
  fs.writeFileSync(path.join(d, 'eventos.json'), JSON.stringify(ev)); execFileSync('python3', [path.join(__dirname, 'sonido.py'), path.join(d, 'eventos.json'), path.join(d, 'musica.wav')], { stdio: 'inherit' });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', FPS, '-i', path.join(d, 'f%05d.png'), '-i', path.join(d, 'musica.wav'), '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-profile:v', 'high', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', OUT], { stdio: 'inherit' });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(d, `f${String(Math.round(6.2 * FPS)).padStart(5, '0')}.png`), '-q:v', '3', OUT.replace('.mp4', '-portada.jpg')]);
  if (LANG === 'es') execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(d, 'musica.wav'), '-c:a', 'aac', '-b:a', '192k', path.join(__dirname, 'musica.m4a')]);
  if (!process.env.GUARDAR) fs.rmSync(d, { recursive: true }); console.log('listo', OUT, (fs.statSync(OUT).size / 1e6).toFixed(1) + ' MB');
})().catch((e) => { console.error(e); process.exit(1) });
