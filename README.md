# BizControl: portal de venta

Página de venta de **BizControl** (gestión para negocios de todo tipo), con un estilo inspirado en las páginas de producto de Apple. Las capturas salen de la app real (`EdgarOmarOrtiz/BizControl`), con su hoja de estilos, su fuente y datos de ejemplo.

Sitio estático (HTML + CSS + JS), sin build.

## Español e inglés

- `index.html` es la página en español y `en/index.html` la página en inglés, con la misma estructura y las mismas secciones. El botón **EN / ES** de la barra de arriba (y el enlace del pie) cambia de una a otra.
- Si cambias un texto o una sección en una página, haz el mismo cambio en la otra.
- Los textos que pinta `js/main.js` (planes, tabla de comparación, solicitud de cuenta) van en pares `t("español", "English")`; el idioma sale del `lang` de `<html>`.
- En inglés, el nombre, la descripción y las funciones de cada plan salen de `plansEn` en `js/config.js` (por código); los precios y usuarios siguen saliendo de la app.
- Las capturas de la página en inglés están en `assets/screens/en/` (mismos nombres y encuadres que las de español). Salen de las copias de las pantallas de la app en `video-src/screens/en/`, sin tener la app corriendo:
  ```bash
  node video-src/translate-screens.js    # pantallas en inglés con el diccionario de la app (video-src/app-en.json)
  python3 -m http.server 8080 &
  node screens-src/capture-en.js         # escribe assets/screens/en/*.png
  ```
  `video-src/app-en.json` es una copia de `lib/dict.ts` de la app (las traducciones oficiales); si la app cambia sus textos, actualízala con `APP_DIR=../BizControl/bizcontrol-saas node video-src/translate-screens.js --dict`.
  `video-src/screens/resumen.html` (el Resumen del dueño) está armado con el mismo marcado que `app/panel/page.tsx` y los datos de ejemplo de la captura en español; las demás pantallas son copias de `snapshot.js`.

Cada vez que cambies `css/`, `js/` o el video, sube el número `?v=` de esos archivos en `index.html` y `en/index.html` para que los navegadores descarguen la versión nueva.

## Ver en local

```bash
python3 -m http.server 8080
# abre http://localhost:8080
```

## Configurar (js/config.js)

- `plans`: nombre, descripción, precios, usuarios y funciones (lista con ✓) de Basic / Pro / Premium. Usa los mismos precios que en la app (Admin > Planes).
  - Basic ($24.99/mes, 1 usuario): cotizaciones, trabajos y facturas.
  - Pro ($49.99/mes, hasta 5 usuarios): todas las funciones de la app, excepto Finanzas.
  - Premium ($99.99/mes, hasta 15 usuarios y después +$5/mes por usuario): todo, con Finanzas. Su código es `enterprise`, el mismo de la app.
  - `users` es el número de usuarios incluidos y `extraUser` el precio al mes de cada usuario adicional. El precio anual (`year`) equivale a 10 meses ("2 meses gratis").
- La tabla "Compara los planes" está en `js/main.js` (`COMPARE`): cada función indica en `from` el plan más bajo que la incluye. El asistente con IA sale como "Complemento" en los tres planes: en la app se activa por licencia (Admin → Licencias), no depende del plan.
- `salesWhatsapp` / `salesEmail`: contacto de ventas ("Hablar con ventas" y "Pregúntanos cómo activarlo" del asistente).
- `appUrl`: dirección de la app (`https://bizcontrol-phi.vercel.app`). Activa "Entrar a BizControl" y el registro: los botones de cada plan dicen "Empieza gratis" y llevan a `<appUrl>/registro`, donde la persona crea su cuenta y elige el plan al entrar (la app no recibe el plan desde la web). Los demás "Empieza gratis" bajan a los planes. Si `appUrl` queda vacío, vuelve la solicitud de cuenta de antes ("Comprar" con su panel).
- `trialDays`: días gratis la primera vez que una cuenta contrata (`TRIAL_DAYS` en la app, hoy 30). Muestra "Primer mes gratis" en la franja, la portada, los planes y el FAQ; con 0 se esconde.
- `orderEndpoint`: solo sin `appUrl`. URL opcional que recibe en JSON (POST) la solicitud de cuenta. Si está vacío, se abre un correo a `salesEmail` y la página le pide al cliente que lo envíe. El servidor no debe fiarse del precio que llega en la solicitud: tómalo del plan.

`index.html` tiene una Content-Security-Policy: si usas `plansUrl` u `orderEndpoint` en otro dominio, añádelo a `connect-src`.

El flujo de compra es el de la app: la persona crea su cuenta en `/registro` → elige su plan y pone su tarjeta en Stripe (primer mes gratis) → Stripe cobra solo y cada pago renueva la licencia. Las cuentas que crees tú en Admin > Clientes siguen funcionando igual.

## Capturas de pantalla

Las capturas de `assets/screens/` salen de la **app real** (repo `EdgarOmarOrtiz/BizControl`) con datos de ejemplo de "Rivera Construction", no de maquetas. Hacen falta la app corriendo contra una base de **prueba** (nunca la de producción) y una cuenta de dueño con plan Premium y el asistente activado.

1. En la base de prueba: aplica `supabase/schema.sql` de la app, crea el usuario de ejemplo y su cliente, y dale una licencia `enterprise` con `assistant = true`.
2. Siembra los datos desde la carpeta de la app (usa su `@supabase/supabase-js`) y arregla las fechas del historial:
   ```bash
   SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node ../BizControlWeb/screens-src/seed.js <client_id> [AAAA-MM-DD]
   psql "<conexión a la base de prueba>" -f ../BizControlWeb/screens-src/seed-historial.sql
   ```
3. Arranca la app (`npm run build && npm start`), entra con la cuenta y en **Asistente** toca *Encender el asistente*.
4. Genera las capturas (escritorio 1440×900 y teléfono 390×844, a 2×):
   ```bash
   APP=http://localhost:3000 EMAIL=… PASSWORD=… node screens-src/capture.js
   ```
   Los enlaces de pago se muestran como `https://bizcontrol.app/pay/…` (cámbialo con `SHOWN_URL`).

Capturas: `resumen`, `proyectos` (tablero), `agenda`, `finanzas`, `asistente` y, en teléfono, `resumen-movil`, `cotizar-movil`, `proyectos-movil`, `pago-movil` y `asistente-movil`.

## Video anuncio

`assets/video/bizcontrol-anuncio.mp4` (35 s, 1080p, 30 fps, H.264 + AAC) se muestra en la sección "Míralo en acción" debajo de la portada; el enlace "Ver el anuncio" de la portada baja hasta él y lo reproduce. La portada del video es `assets/video/bizcontrol-anuncio-poster.jpg` (el segundo 11.5, el tablero de Proyectos).

El video usa pantallas reales de la app y las anima por dentro, con las mismas animaciones del primer anuncio: pantallas que entran oscuras y se encienden, títulos que aparecen desenfocados, cambios de escena con desenfoque, materiales que entran uno a uno con el total contando, la tarjeta que se arrastra a "En proceso", el calendario filtrado por empleado, la minuta que se escribe y las fotos, el pago con "Procesando…" y "Pago recibido", el mensaje del Asistente que se escribe solo, y las cifras y barras de Finanzas que crecen.

- `video-src/snapshot.js`: entra a la app (con los datos de `screens-src/seed.js`) y guarda copias estáticas de las pantallas en `video-src/screens/` (HTML + `app.css`, sin scripts). Usa las mismas variables que `screens-src/capture.js` (`APP`, `EMAIL`, `PASSWORD`).
- `video-src/anuncio.html`: las escenas y sus tiempos (`SCENES`), alineados con la música (entrada hasta 3.5 s y cierre en 30 s). Carga las pantallas de `video-src/screens/` y las anima en `ANIM`; todo depende solo del tiempo `t`. Ábrelo con `?play` para verlo en el navegador o con `?t=12` para un momento concreto.
- `video-src/musica.m4a`: la música del anuncio.
- **Versión en inglés** (`assets/video/bizcontrol-anuncio-en.mp4` y su portada `bizcontrol-anuncio-en-poster.jpg`, en `en/index.html`): el mismo video, con las mismas escenas, tiempos, animaciones y música. `anuncio.html?lang=en` usa los títulos de `TEXT.en`, los textos animados de `STR.en` y las pantallas de `video-src/screens/en/`, que crea `video-src/translate-screens.js` traduciendo las de `video-src/screens/` (los nombres de clientes y empleados y los montos no cambian). Si agregas una pantalla o cambia un texto de la app, añade su traducción en `translate-screens.js`.
- `video-src/render.js`: graba la página cuadro por cuadro y la une con la música (necesita ffmpeg), y regenera la portada:
  ```bash
  python3 -m http.server 8080 &
  node video-src/render.js                                              # español
  node video-src/translate-screens.js && VIDEO_LANG=en node video-src/render.js   # inglés
  ```

Si cambia la app: corre `snapshot.js` (y `translate-screens.js`), revisa `?t=` de cada escena (las animaciones buscan elementos por clase y texto, como `.job-card` o "Guardar minuta") y vuelve a grabar. Cambia también el `?v=` del video y la portada en `index.html`.

Escenas: Tu negocio en control → Cotizar → Proyectos → Calendario → Notas y fotos → Cobros → Asistente con IA → Finanzas → cierre con "Primer mes gratis · Desde $24.99 al mes".
