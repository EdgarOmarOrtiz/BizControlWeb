# BizControl: portal de venta

Página de venta de **BizControl** (gestión para negocios de todo tipo), con un estilo inspirado en las páginas de producto de Apple. Las capturas salen de la app real (`EdgarOmarOrtiz/BizControl`), con su hoja de estilos, su fuente y datos de ejemplo.

Sitio estático (HTML + CSS + JS), sin build.

Cada vez que cambies `css/` o `js/`, sube el número `?v=` de esos archivos en `index.html` para que los navegadores descarguen la versión nueva.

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
- La tabla "Compara los planes" está en `js/main.js` (`COMPARE`): cada función indica en `from` el plan más bajo que la incluye.
- `salesWhatsapp` / `salesEmail`: contacto de ventas ("Hablar con ventas").
- `appUrl`: dirección de la app; activa el enlace "Entrar a BizControl".
- `orderEndpoint`: URL opcional que recibe en JSON (POST) la solicitud de cuenta. Si está vacío, se abre un correo a `salesEmail` y la página le pide al cliente que lo envíe. El servidor no debe fiarse del precio que llega en la solicitud: tómalo del plan.

`index.html` tiene una Content-Security-Policy: si usas `plansUrl` u `orderEndpoint` en otro dominio, añádelo a `connect-src`.

El flujo de compra sigue el de la app: el cliente pide su cuenta → tú la creas en Admin > Clientes con su licencia → le envías el enlace de pago de Stripe y cada pago renueva la licencia.

## Capturas de pantalla

`screens-src/` contiene las pantallas (Resumen, Proyectos, Calendario, Finanzas, Cotizar y Pago) armadas con `app.css`, una copia de `app/globals.css` de la app. Para regenerar `assets/screens/` después de cambiar el diseño de la app:

```bash
cp ../bizcontrol/bizcontrol-saas/app/globals.css screens-src/app.css   # si cambió
python3 -m http.server 8765 &
node screens-src/capture.js
```

## Video anuncio

`assets/video/bizcontrol-anuncio.mp4` (35 s, 1080p, H.264 + AAC) se muestra en la sección "Míralo en acción" debajo de la portada; el enlace "Ver el anuncio" de la portada baja hasta él y lo reproduce. La imagen de portada del video es `assets/video/bizcontrol-anuncio-poster.jpg`. Para cambiar el video, reemplaza el MP4 (con `-movflags +faststart` para que empiece rápido) y regenera la portada:

```bash
ffmpeg -ss 3 -i assets/video/bizcontrol-anuncio.mp4 -frames:v 1 -vf scale=1280:-1 -q:v 3 assets/video/bizcontrol-anuncio-poster.jpg
```
