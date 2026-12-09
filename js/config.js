/* =========================================================
   BizControl — configuración del portal de venta
   Edita estos valores; no necesitas tocar main.js.
   ========================================================= */
window.BIZ_CONFIG = {
  // Dirección donde corre la app (ej. "https://app.tudominio.com"). Activa "Entrar a BizControl".
  appUrl: "",

  // Número de WhatsApp de ventas en formato internacional sin "+" (ej. "17875551234").
  salesWhatsapp: "",

  // Correo de ventas: si no hay endpoint, la solicitud se envía por correo con los datos.
  salesEmail: "ventas@bizcontrol.app",

  // Opcional: URL que recibe la solicitud en JSON (POST). Ej. un formulario de Formspree,
  // una función serverless o una ruta /api/leads de la app.
  orderEndpoint: "",

  // Planes: mismos códigos que la tabla `plans` de la app (Admin > Planes).
  // Basic: cotizaciones, trabajos y facturas. Pro: todo menos Finanzas. Enterprise: todo, con Finanzas.
  // `includes` muestra "Todo lo de <plan>, más:" antes de la lista de funciones (cada una con ✓).
  // La tabla "Compara los planes" está en main.js (COMPARE); si mueves una función de plan, cámbiala en los dos.
  // Los precios son de referencia: pon aquí los mismos que publiques en la app.
  plans: [
    {
      code: "basic", name: "Basic", icon: "B", grad: "linear-gradient(135deg,#7b9bff,#3361ff)",
      desc: "Para empezar: cotizaciones, trabajos y facturas.",
      month: 29, year: 290,
      features: [
        "Cotizaciones por horas o precio fijo",
        "PDF con tu logo",
        "Clientes con historial",
        "Proyectos en 4 pasos, con minutas y fotos",
        "Facturas con enlace de pago",
        "Cobros con ATH Móvil, PayPal y tarjeta",
      ],
    },
    {
      code: "pro", name: "Pro", icon: "P", grad: "linear-gradient(135deg,#3361ff,#7b5cfa)", featured: true,
      desc: "Para equipos: todas las funciones, excepto Finanzas.",
      month: 59, year: 590,
      includes: "Basic",
      features: [
        "Calendario por día, semana o mes para visibilidad de ventas",
        "Equipo con acceso propio",
        "Cotizaciones hechas por empleados",
        "Control de inventario",
        "Exportación de datos",
      ],
    },
    {
      code: "enterprise", name: "Enterprise", icon: "E", grad: "linear-gradient(135deg,#34d399,#0a9f5a)",
      desc: "Todo BizControl, con Finanzas para saber cuánto ganas.",
      month: 119, year: 1190,
      includes: "Pro",
      features: [
        "Finanzas: ventas, beneficio y margen real",
        "Flujo de caja y cuentas por cobrar",
        "Rentabilidad por cliente y por trabajo",
        "ProfitScore: la salud de tu negocio",
        "Informes financieros en PDF y CSV",
      ],
    },
  ],
};
