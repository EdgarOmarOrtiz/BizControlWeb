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

  // Planes: mismos códigos y dispositivos que la tabla `plans` de la app (Admin > Planes).
  // Todos los planes incluyen todas las funciones; cambia el número de dispositivos.
  // Los precios son de referencia: pon aquí los mismos que publiques en la app.
  plans: [
    {
      code: "basic", name: "Basic", icon: "B", grad: "linear-gradient(135deg,#7b9bff,#3361ff)",
      desc: "Para empezar: cotizaciones, trabajos y facturas.",
      month: 29, year: 290, devices: 1,
      features: ["1 dispositivo", "Todas las funciones incluidas", "Ideal para el dueño que trabaja solo"],
    },
    {
      code: "pro", name: "Pro", icon: "P", grad: "linear-gradient(135deg,#3361ff,#7b5cfa)", featured: true,
      desc: "Para equipos: empleados, inventario y agenda.",
      month: 59, year: 590, devices: 3,
      features: ["3 dispositivos", "Todas las funciones incluidas", "Ideal para un equipo en campo"],
    },
    {
      code: "enterprise", name: "Enterprise", icon: "E", grad: "linear-gradient(135deg,#34d399,#0a9f5a)",
      desc: "Para empresas con varios equipos y dispositivos.",
      month: 119, year: 1190, devices: 10,
      features: ["10 dispositivos", "Todas las funciones incluidas", "Ideal para varias cuadrillas"],
    },
  ],
};
