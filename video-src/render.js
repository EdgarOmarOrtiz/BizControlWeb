// Graba video-src/anuncio.html cuadro por cuadro (1920×1080, 30 fps, 35 s) y lo une con la música del anuncio.
// Uso: python3 -m http.server 8080 &   y luego   node video-src/render.js
// En inglés: VIDEO_LANG=en node video-src/render.js  (antes, node video-src/translate-screens.js). Sale bizcontrol-anuncio-en.mp4.
// Necesita ffmpeg. La música sale de video-src/musica.m4a (la pista del primer anuncio).
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const ROOT = path.join(__dirname, '..');
const LANG = process.env.VIDEO_LANG === 'en' ? 'en' : 'es';
const SUF = LANG === 'en' ? '-en' : '';
const URL = (process.env.URL || 'http://localhost:8080/video-src/anuncio.html') + (LANG === 'en' ? '?lang=en' : '');
const FPS = 30, SECONDS = 35;
const OUT = path.join(ROOT, 'assets', 'video', `bizcontrol-anuncio${SUF}.mp4`);
const POSTER = path.join(ROOT, 'assets', 'video', `bizcontrol-anuncio${SUF}-poster.jpg`);
const AUDIO = path.join(__dirname, 'musica.m4a');

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'anuncio-'));
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto(URL);
  await p.evaluate(() => window.ready); // espera a que carguen las pantallas de la app (iframes), fuentes e imágenes
  const total = FPS * SECONDS;
  for (let f = 0; f < total; f++) {
    await p.evaluate((t) => window.render(t), f / FPS);
    await p.screenshot({ path: path.join(dir, `f${String(f).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 95 });
    if (f % 150 === 0) console.log(`cuadro ${f}/${total}`);
  }
  await b.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(dir, 'f%05d.jpg'), '-i', AUDIO,
    '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
    '-c:a', 'copy', '-shortest', '-movflags', '+faststart', OUT], { stdio: 'inherit' });
  // Portada: el tablero de Proyectos (segundo 11.5)
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', '11.5', '-i', OUT, '-frames:v', '1', '-vf', 'scale=1280:-1', '-q:v', '3', POSTER], { stdio: 'inherit' });
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('listo:', OUT);
})().catch((e) => { console.error(e); process.exit(1); });
