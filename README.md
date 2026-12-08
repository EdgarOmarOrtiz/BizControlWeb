# BizControl — Portal de venta

Landing page de producto + flujo de compra para la app **BizControl**, con un estilo inspirado en las páginas de producto de Apple.

Sitio estático (HTML + CSS + JS, sin dependencias ni build).

## Ejecutar en local

```bash
python3 -m http.server 8080
# abre http://localhost:8080
```

## Estructura

```
index.html        Estructura y contenido de todas las secciones
css/styles.css    Estilos, animaciones y responsive
js/main.js        Interacciones, planes, tabla comparativa y checkout
assets/           Favicon
```

## Personalizar

- **Precios y planes:** `PLANS` al inicio de `js/main.js`.
- **Tabla comparativa:** `COMPARE` en `js/main.js`.
- **Complementos / usuarios extra:** `ADDONS` y `USER_PRICE` en `js/main.js`.
- **Pasarela de pago:** reemplaza `submitOrder()` en `js/main.js` por una llamada a tu backend (p. ej. crear una sesión de Stripe Checkout y redirigir).
