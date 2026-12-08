# BizControl: portal de venta

Página de venta de **BizControl** (gestión para contratistas), con un estilo inspirado en las páginas de producto de Apple. Las capturas salen de la app real (`EdgarOmarOrtiz/BizControl`), con su hoja de estilos, su fuente y datos de ejemplo.

Sitio estático (HTML + CSS + JS), sin build.

## Ver en local

```bash
python3 -m http.server 8080
# abre http://localhost:8080
```

## Configurar (js/config.js)

- `plans`: nombre, descripción, dispositivos y precios de Basic / Pro / Enterprise. Usa los mismos que en la app (Admin > Planes).
- `salesWhatsapp` / `salesEmail`: contacto de ventas ("Hablar con ventas").
- `appUrl`: dirección de la app; activa el enlace "Entrar a BizControl".
- `orderEndpoint`: URL opcional que recibe en JSON (POST) la solicitud de cuenta. Si está vacío, la solicitud se envía por correo a `salesEmail`.

El flujo de compra sigue el de la app: el cliente pide su cuenta → tú la creas en Admin > Clientes con su licencia → le envías el enlace de pago de Stripe y cada pago renueva la licencia.

## Capturas de pantalla

`screens-src/` contiene las pantallas (Resumen, Proyectos, Calendario, Finanzas, Cotizar y Pago) armadas con `app.css`, una copia de `app/globals.css` de la app. Para regenerar `assets/screens/` después de cambiar el diseño de la app:

```bash
cp ../bizcontrol/bizcontrol-saas/app/globals.css screens-src/app.css   # si cambió
python3 -m http.server 8765 &
node screens-src/capture.js
```
