/* =========================================================
   BizControl — configuración del portal de venta
   Edita estos valores; no necesitas tocar main.js.
   ========================================================= */
window.BIZ_CONFIG = {
  // Dirección donde corre la app (ej. "https://app.tudominio.com"). Activa "Entrar a BizControl" y "Empieza gratis":
  // los botones de los planes llevan a <appUrl>/registro, donde la persona crea su cuenta sola y elige su plan al entrar.
  // Si queda vacío, "Comprar" abre la solicitud de cuenta (por correo o a orderEndpoint), como antes.
  appUrl: "https://bizcontrol-phi.vercel.app",

  // Días gratis la primera vez que una cuenta contrata (TRIAL_DAYS en lib/billing.ts de la app). 0 = sin oferta.
  trialDays: 30,

  // Número de WhatsApp de ventas en formato internacional sin "+" (ej. "17875551234").
  salesWhatsapp: "",

  // Correo de ventas: si no hay endpoint, la solicitud se envía por correo con los datos.
  salesEmail: "ventas@bizcontrol.app",

  // Opcional: URL que recibe la solicitud en JSON (POST). Ej. un formulario de Formspree,
  // una función serverless o una ruta /api/leads de la app.
  // Si su dominio no es el de plansUrl, añádelo a connect-src en la Content-Security-Policy de index.html.
  orderEndpoint: "",

  // De aquí salen los planes que muestra la web: descripción, funciones y precios se editan en la app (Admin > Planes).
  // Si la app no responde (o esto queda vacío), se usan los planes de abajo como respaldo.
  plansUrl: "https://bizcontrol-phi.vercel.app/api/planes",

  // Planes de respaldo (los de verdad vienen de plansUrl): mismos códigos que la tabla `plans` de la app (Admin > Planes); Premium usa el código "enterprise".
  // Basic: cotizaciones, trabajos y facturas. Pro: todo menos Finanzas. Premium: todo, con Finanzas.
  // `users`: usuarios incluidos. `extraUser`: precio al mes de cada usuario por encima de `users` (sin él, no se pueden añadir).
  // `includes` muestra "Todo lo de <plan>, más:" antes de la lista de funciones (cada una con ✓).
  // La tabla "Compara los planes" está en main.js (COMPARE); si mueves una función de plan, cámbiala en los dos.
  // Los precios son de referencia: pon aquí los mismos que publiques en la app.
  plans: [
    {
      code: "basic", name: "Basic", icon: "B", grad: "linear-gradient(135deg,#7b9bff,#3361ff)",
      desc: "Para empezar: cotizaciones, trabajos y facturas.",
      month: 24.99, year: 249.90, users: 1,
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
      month: 49.99, year: 499.90, users: 5,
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
      code: "enterprise", name: "Premium", icon: "★", grad: "linear-gradient(135deg,#34d399,#0a9f5a)",
      desc: "Todo BizControl, con Finanzas para saber cuánto ganas.",
      month: 99.99, year: 999.90, users: 15, extraUser: 5,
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

  // Textos de los planes en la página en inglés (en/index.html), por código. Los precios y usuarios siguen saliendo de la app
  // (o de `plans`); si la app tiene un plan que no está aquí, se muestra con su texto en español.
  plansEn: {
    basic: {
      desc: "To get started: quotes, jobs and invoices.",
      features: [
        "Quotes by the hour or at a fixed price",
        "PDF with your logo",
        "Customers with history",
        "4-step projects, with notes and photos",
        "Invoices with a payment link",
        "Payments by ATH Móvil, PayPal and card",
      ],
    },
    pro: {
      desc: "For teams: every feature except Finances.",
      features: [
        "Calendar by day, week or month for sales visibility",
        "Team members with their own login",
        "Quotes made by employees",
        "Inventory control",
        "Data export",
      ],
    },
    enterprise: {
      desc: "All of BizControl, with Finances to know what you earn.",
      features: [
        "Finances: sales, profit and real margin",
        "Cash flow and accounts receivable",
        "Profitability by customer and by job",
        "ProfitScore: your business health",
        "Financial reports in PDF and CSV",
      ],
    },
  },
};
