// Crea la versión en inglés de las pantallas del video y de las capturas: lee video-src/screens/*.html y escribe
// video-src/screens/en/*.html traduciendo los textos visibles (y title, placeholder, aria-label, alt y algunos value).
// Primero usa el diccionario de la propia app (video-src/app-en.json, copia de lib/dict.ts del repo BizControl), así los
// textos son los mismos que ve un usuario con la app en inglés; lo que no está ahí (datos de ejemplo, fechas, mensajes del
// asistente) sale de las listas de abajo. Los nombres de clientes y empleados, los montos y los números de documento no cambian.
// Uso: node video-src/translate-screens.js   (vuelve a correrlo después de snapshot.js)
// Para actualizar app-en.json desde la app: APP_DIR=../BizControl/bizcontrol-saas node video-src/translate-screens.js --dict
const fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, 'screens'), OUT = path.join(SRC, 'en');
const DICT = path.join(__dirname, 'app-en.json');
if (process.argv.includes('--dict')) {
  const ts = fs.readFileSync(path.join(process.env.APP_DIR || '../BizControl/bizcontrol-saas', 'lib', 'dict.ts'), 'utf8');
  const obj = new Function(ts.replace(/export const EN[^=]*=/, 'return'))();
  fs.writeFileSync(DICT, JSON.stringify(obj, null, 1) + '\n');
  console.log('app-en.json:', Object.keys(obj).length, 'textos');
}
const APP = JSON.parse(fs.readFileSync(DICT, 'utf8'));
// Textos de la app con huecos ({n}, {p}…): "{n} facturas vencidas" → /^(.+?) facturas vencidas$/
const APP_TPL = Object.keys(APP).filter((k) => /\{\w+\}/.test(k) && k.replace(/\{\w+\}/g, '').replace(/[^A-Za-zÁÉÍÓÚáéíóúñ]/g, '').length >= 4)
  .map((k) => {
    const names = [...k.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
    const re = new RegExp('^' + k.split(/\{\w+\}/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.+?)') + '$');
    return { re, names, to: APP[k], lit: k.replace(/\{\w+\}/g, '').length };
  })
  .sort((a, b) => b.lit - a.lit); // el más específico primero ("vence en {n} días" antes que "vence {d}")

// Textos completos (el texto entero del nodo, sin espacios alrededor)
const EXACT = {
  'Saltar al contenido': 'Skip to content', General: 'General', Resumen: 'Overview', Clientes: 'Customers', Cotizaciones: 'Quotes',
  Asistente: 'Assistant', 'Operación': 'Operations', Proyectos: 'Projects', Calendario: 'Calendar', Inventario: 'Inventory',
  Equipo: 'Team', 'Análisis': 'Analysis', Finanzas: 'Finances', Ajustes: 'Settings', 'Más': 'More', Salir: 'Sign out',
  Administrador: 'Administrator', 'Menú principal': 'Main menu', 'Buscar clientes, proyectos o cotizaciones': 'Search customers, projects or quotes',
  Buscar: 'Search', 'Carlos Rivera · Ajustes': 'Carlos Rivera · Settings', Vista: 'View',
  // Calendario
  'Ve quién trabaja dónde y cuándo.': 'See who is working where, and when.', Lista: 'List', Tablero: 'Board', Hoy: 'Today',
  'Día': 'Day', Semana: 'Week', Mes: 'Month', 'Todo el equipo': 'Whole team', 'Todos los clientes': 'All customers',
  'Todos los estados': 'All statuses', Pendiente: 'Pending', Programado: 'Scheduled', 'En proceso': 'In progress', Retrasado: 'Delayed',
  Completado: 'Completed', 'Toda prioridad': 'Any priority', Alta: 'High', Media: 'Medium', Baja: 'Low', Filtrar: 'Filter',
  dom: 'Sun', lun: 'Mon', mar: 'Tue', 'mié': 'Wed', jue: 'Thu', vie: 'Fri', 'sáb': 'Sat', '· Varios días': '· Multiple days',
  'Por programar': 'To schedule', Programar: 'Schedule', Anterior: 'Previous', Siguiente: 'Next', Periodo: 'Period',
  Responsable: 'Assignee', Cliente: 'Customer', Estado: 'Status', Prioridad: 'Priority',
  // Proyectos
  'Cada trabajo nace al aceptar una cotización y avanza por 4 pasos.': 'Every job starts when a quote is accepted and moves through 4 steps.',
  'Sin fecha': 'No date', 'Sin asignar': 'Unassigned', 'Ver detalles': 'View details', Programados: 'Scheduled', Iniciar: 'Start',
  Completar: 'Complete', Completados: 'Completed', 'Ver todos': 'View all', 'Buscar cliente o proyecto': 'Search customer or project',
  // Asistente
  'Prepara los mensajes de cotizaciones y cobros. Tú decides cuáles salen.': 'Drafts your quote and payment messages. You decide which ones go out.',
  'Buscar pendientes ahora': 'Check for pending items now', 'Por revisar': 'To review', Historial: 'History', 'Pagos por confirmar': 'Payments to confirm',
  'Estos clientes avisaron desde su enlace que ya pagaron por fuera de la app. Mira tu cuenta y confírmalo: el cobro se registra solo.':
    'These customers said through their link that they already paid outside the app. Check your account and confirm it: the payment is recorded automatically.',
  'Pagado por ATH Móvil hoy en la mañana.': 'Paid by ATH Móvil this morning.',
  'Confírmalo solo si ya ves el dinero en tu cuenta o lo tienes en la mano.': 'Only confirm it if you can see the money in your account or have it in hand.',
  'Recibí': 'Received', 'Confirmar y registrar': 'Confirm and record', 'No lo veo': "I don't see it", Cobros: 'Payments',
  'Enviar por correo': 'Send by email', 'Enviar por WhatsApp': 'Send by WhatsApp', Editar: 'Edit', Descartar: 'Discard', 'Ya me pagó': 'Already paid',
  Monto: 'Amount',
  // Cotizar
  'Nueva cotización': 'New quote', 'Completa los datos; el total y el margen se calculan al instante.': 'Fill in the details; the total and margin are calculated instantly.',
  '1. Datos generales': '1. General details', Cambiar: 'Change', 'Proyecto / servicio': 'Project / service', Fecha: 'Date',
  'Vigencia (días)': 'Valid for (days)', 'Margen objetivo %': 'Target margin %', '2. Mano de obra (horas)': '2. Labor (hours)',
  'Indica las horas necesarias y la tarifa por hora; el valor se calcula solo.': 'Enter the hours needed and the hourly rate; the amount is calculated for you.',
  'Horas requeridas': 'Hours required', 'Tarifa al cliente ($/h)': 'Customer rate ($/h)', 'Costo interno ($/h)': 'Internal cost ($/h)',
  'Sujeta a IVU': 'Subject to sales tax', 'Tarifa según margen objetivo': 'Rate from target margin', '3. Materiales': '3. Materials',
  'Toca un artículo de tu inventario para agregarlo a la cotización.': 'Tap an item from your inventory to add it to the quote.',
  'Añadir': 'Add', 'Agregado a esta cotización': 'Added to this quote', Detalles: 'Details', 'Descripción': 'Description',
  'Categoría': 'Category', Materiales: 'Materials', Subcontrato: 'Subcontract', Otros: 'Other', Unidad: 'Unit',
  'Costo interno': 'Internal cost', 'Precio al cliente': 'Customer price', 'Mostrar en PDF': 'Show on PDF',
  'Precio según margen objetivo': 'Price from target margin', '+ Línea libre (no está en el inventario)': '+ Custom line (not in inventory)',
  '4. Precio final': '4. Final price', 'Calcular automáticamente (horas + materiales)': 'Calculate automatically (hours + materials)',
  'Fijar un precio final (ignora el cálculo)': 'Set a final price (ignores the calculation)', 'Descuento %': 'Discount %', 'IVU %': 'Sales tax %',
  '5. Condiciones y notas': '5. Terms and notes', Opcional: 'Optional', 'Condiciones de pago': 'Payment terms', 'Garantía': 'Warranty',
  'Notas para el cliente': 'Notes for the customer', 'Notas internas (privadas, nunca salen en el PDF)': 'Internal notes (private, never on the PDF)',
  '6. Qué verá tu cliente en el PDF': '6. What your customer sees on the PDF', 'Recomendado: detallado': 'Recommended: detailed',
  'Los costos internos, el margen y las notas internas nunca aparecen en el PDF.': 'Internal costs, margin and internal notes never appear on the PDF.',
  'Nivel de detalle': 'Level of detail', 'Detallado (línea por línea)': 'Detailed (line by line)', 'Resumido por categoría': 'Summarized by category',
  'Solo el total': 'Total only', 'Cantidades y precios unitarios': 'Quantities and unit prices', 'Horas y tarifa por hora': 'Hours and hourly rate',
  'Desglose de impuestos': 'Tax breakdown', 'Vista previa': 'Preview', 'Cant.': 'Qty', Precio: 'Price', Importe: 'Amount',
  'Mano de obra': 'Labor', Subtotal: 'Subtotal', 'IVU (11.5%)': 'Sales tax (11.5%)', TOTAL: 'TOTAL', 'Guardar cotización': 'Save quote',
  'Buscar en tu inventario': 'Search your inventory', Cantidad: 'Quantity', Quitar: 'Remove',
  // Finanzas
  'Se calcula solo con tus trabajos, facturas y caja.': 'Calculated automatically from your jobs, invoices and cash.',
  'Por cobrar': 'Receivables', Caja: 'Cash', 'Este mes': 'This month', '30 días': '30 days', Trimestre: 'Quarter', 'Este año': 'This year',
  Todo: 'All', 'Fechas exactas o cliente': 'Exact dates or customer', Desde: 'From', Hasta: 'To', Todos: 'All', Aplicar: 'Apply',
  '1 clientes avisaron que pagaron. Revisa y confirma →': '1 customer said they paid. Review and confirm →',
  'Cómo te fue · Este año': 'How you did · This year', Ventas: 'Sales', '14 trabajos completados, sin IVU': '14 jobs completed, before sales tax',
  Beneficio: 'Profit', 'Margen real 34.0%': 'Real margin 34.0%', 'Cómo estás hoy': 'Where you stand today', 'Te deben': 'Owed to you',
  'Saldo de caja': 'Cash balance', 'Ver movimientos →': 'View transactions →', 'Ventas y beneficio por mes': 'Sales and profit by month',
  'Ventas / Beneficio': 'Sales / Profit', 'Mejores clientes': 'Top customers', 'Ver rentabilidad por cliente →': 'View profitability by customer →',
  'Secciones de finanzas': 'Finance sections', Filtros: 'Filters',
  // Notas
  'Minutas (1)': 'Notes (1)', Fotos: 'Photos', 'Nueva minuta': 'New note', 'Solo yo la veo (el equipo no)': 'Only I can see it (not the team)',
  'Guardar minuta': 'Save note', 'Llegamos al lugar y revisamos el área con el cliente. Material completo.': 'We arrived on site and reviewed the area with the customer. All materials on hand.',
  'José Medina ·': 'José Medina ·', Eliminar: 'Delete', 'Confirmar: eliminar minuta': 'Confirm: delete note', Progreso: 'Progress',
  'Secciones del trabajo': 'Job sections', 'Qué se acordó, qué se hizo o qué falta…': 'What was agreed, what was done or what is left…',
  // Pago
  Factura: 'Invoice', Pagado: 'Paid', Balance: 'Balance', '50% de anticipo, 50% al terminar': '50% deposit, 50% on completion',
  '1 año en mano de obra': '1 year on labor', 'Pagar con tarjeta': 'Pay by card', 'Pagar con PayPal': 'Pay with PayPal',
  'Si pagas por PayPal, ATH Móvil u otro medio, avísale a Rivera Construction aquí abajo para que registre tu pago.':
    'If you pay by PayPal, ATH Móvil or another method, let Rivera Construction know below so they can record your payment.',
  'Ya pagué por otro medio: avisar': 'I paid another way: let them know', '¿Cómo pagaste?': 'How did you pay?', Efectivo: 'Cash',
  Cheque: 'Check', Transferencia: 'Bank transfer', Otro: 'Other', 'Monto pagado': 'Amount paid',
  'Número de confirmación o de cheque (opcional)': 'Confirmation or check number (optional)', 'Nota (opcional)': 'Note (optional)',
  'Avisar que pagué': "Let them know I paid", 'Tu factura se marca pagada cuando Rivera Construction confirme que recibió el dinero.':
    'Your invoice is marked paid once Rivera Construction confirms they received the money.',
};

// Frases dentro de textos más largos (títulos de trabajos, artículos, unidades…). Se aplican de la más larga a la más corta.
const PHRASES = {
  'Baño de visitas': 'Guest bathroom', 'Pintura de fachada': 'Facade painting', 'Cableado de sala de reuniones': 'Conference room wiring',
  'Remodelación de cocina': 'Kitchen remodel', 'Portón y verja': 'Gate and fence', 'Sellado de techo': 'Roof sealing',
  'Instalación eléctrica': 'Electrical installation', 'Pintura exterior elastomérica (cubeta)': 'Elastomeric exterior paint (bucket)',
  'Pintura exterior': 'Exterior painting', 'Baño principal': 'Main bathroom', 'Pintura de 6 salones': 'Painting of 6 classrooms',
  'Reparación de balcones': 'Balcony repair', 'Remodelación del área de caja': 'Checkout area remodel', 'Remodelación de baño': 'Bathroom remodel',
  'Ampliación del almacén': 'Warehouse expansion', 'Planta eléctrica de respaldo': 'Backup generator', 'Terraza techada': 'Covered terrace',
  'Impermeabilización de techo': 'Roof waterproofing', 'Pintura de consultorios': 'Office painting', 'Terraza y pérgola': 'Terrace and pergola',
  'Iluminación LED en 3 pisos': 'LED lighting on 3 floors',
  'Cable de cobre 12 AWG (pie)': '12 AWG copper wire (ft)', 'Cemento (saco 94 lb)': 'Cement (94 lb bag)', 'Gabinete de cocina (pie lineal)': 'Kitchen cabinet (linear ft)',
  'Loseta cerámica 12x12': 'Ceramic tile 12x12', 'Pintura interior (gal)': 'Interior paint (gal)', 'Sellador de techo (5 gal)': 'Roof sealant (5 gal)',
  'Mano de obra': 'Labor', 'Total materiales': 'Materials total', 'Calculado': 'Calculated', 'partidas': 'items',
  'Descuento': 'Discount', 'Costo': 'Cost', 'Beneficio': 'Profit', 'Margen': 'Margin', 'Venta': 'Sale',
  'En la cotización': 'In quote', 'Saldo': 'Balance', 'Ref.': 'Ref.', 'Cotización': 'Quote', 'Factura': 'Invoice', 'Cliente:': 'Customer:',
  'Emitida': 'Issued', 'Vence': 'Due',
  'vencido · Ver facturas →': 'overdue · View invoices →', 'Última revisión:': 'Last checked:', 'Avisó que pagó': 'Said they paid',
  ' / unidad': ' / unit', ' / saco': ' / bag', ' / pie': ' / ft', ' / cubeta': ' / bucket', ' unidad': ' unit', ' saco': ' bag',
  'IVU': 'Sales tax', 'Sra. ': 'Mrs. ', 'mano de obra': 'labor',
  ' · Completado': ' · Completed', ' · Retrasado': ' · Delayed', ' · En proceso': ' · In progress', ' · Programado': ' · Scheduled',
  ' · Alta': ' · High', ' · Media': ' · Medium', ' · Baja': ' · Low',
};

const MONTHS = { ene: 'Jan', feb: 'Feb', mar: 'Mar', abr: 'Apr', may: 'May', jun: 'Jun', jul: 'Jul', ago: 'Aug', sep: 'Sep', oct: 'Oct', nov: 'Nov', dic: 'Dec' };
const DAYS = { domingo: 'Sunday', lunes: 'Monday', martes: 'Tuesday', 'miércoles': 'Wednesday', jueves: 'Thursday', viernes: 'Friday', 'sábado': 'Saturday' };
const MONTHS_LONG = { enero: 'January', febrero: 'February', marzo: 'March', abril: 'April', mayo: 'May', junio: 'June', julio: 'July', agosto: 'August',
  septiembre: 'September', octubre: 'October', noviembre: 'November', diciembre: 'December' };

const RULES = [
  // Mensajes del asistente
  [/^Hola, ([^.]+)\. Le recuerdo que la factura (\S+) venció el (\d+) de (\w+) y tiene un saldo de (\$[\d,.]+)\. Puede pagarla aquí: (\S+)\nSi ya la pagó, no haga caso a este mensaje\. ¡Gracias!/,
    (_, n, f, d, m, s, u) => `Hi ${n}, this is a reminder that invoice ${f} was due on ${MONTHS_LONG[m]} ${d} and has a balance of ${s}. You can pay it here: ${u}\nIf you have already paid, please disregard this message. Thank you!`],
  [/^Hola, ([^.]+)\. Le escribo para saber si pudo ver la cotización (\S+) de (.+?)\. Si tiene alguna duda o quiere ajustar algo, con gusto le ayudo\./,
    (_, n, c, p) => `Hi ${n}, I'm following up to see if you had a chance to review quote ${c} for ${p}. If you have any questions or would like to adjust anything, I'm happy to help.`],
  [/^Envía (\$[\d,.]+) a (\S+) e indica el número (\S+?)\.$/, 'Send $1 to $2 and include number $3.'],
  [/^(\d+) días vencida$/, (_, n) => `${n} days overdue`],
  [/^vence en (\d+) días$/, (_, n) => `due in ${n} days`],
  [/^(\d+) en este periodo$/, (_, n) => `${n} this period`],
  [/^(\w+) de (\d{4})$/, (s, m, y) => (MONTHS_LONG[m] ? `${MONTHS_LONG[m]} ${y}` : s)],
  // Fechas como las da la app en inglés (lib/agenda.ts con en-US)
  [/^(domingo|lunes|martes|miércoles|jueves|viernes|sábado), (\d+) de (\w+)$/i, (s, d, n, m) => (MONTHS_LONG[m] ? `${DAYS[d.toLowerCase()]}, ${MONTHS_LONG[m]} ${n}` : s)],
  [/^(\d+) (\w{3})$/, (s, n, m) => (MONTHS[m] ? `${MONTHS[m]} ${n}` : s)],
  [/\b(\d{2})\/(\d{2})\/(\d{4}), /g, (_, mo, d, y) => `${Object.values(MONTHS)[+mo - 1]} ${+d}, ${y}, `],
  // Fechas y horas
  [/\b(domingo|lunes|martes|miércoles|jueves|viernes|sábado), (\d+) (\w{3})\b/g, (s, d, n, m) => (MONTHS[m] ? `${DAYS[d]}, ${MONTHS[m]} ${n}` : s)],
  [/(\d) a\. m\./g, '$1 AM'], [/(\d) p\. m\./g, '$1 PM'],
  [/\b(\d+) h\b/g, '$1 h'],
];

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PH = Object.keys(PHRASES).sort((a, b) => b.length - a.length);
const PHRE = new RegExp(PH.map(esc).join('|'), 'g');

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, '\u00a0');
const encode = (s, attr) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(attr ? /"/g : /$^/, '&quot;');

const tr = (raw) => {
  const t = raw.trim();
  if (!t || !/[A-Za-zÁÉÍÓÚáéíóúñ]/.test(t)) return raw;
  return raw.replace(t, trText(t));
};
const trText = (t) => {
  if (APP[t] !== undefined) return APP[t];
  if (EXACT[t]) return EXACT[t];
  for (const { re, names, to } of APP_TPL) {
    const m = re.exec(t);
    if (m) return names.reduce((out, n, i) => out.split(`{${n}}`).join(trText(m[i + 1])), to);
  }
  // Partes separadas por " · " (cliente · fecha · estado…): cada una por su lado
  if (t.includes(' · ') && !t.includes('\n')) return t.split(' · ').map((x) => (x.trim() ? trText(x.trim()) : x)).join(' · ');
  let s = t;
  for (const [re, to] of RULES) s = s.replace(re, to);
  s = s.replace(PHRE, (m) => PHRASES[m]);
  return s;
};

const translate = (html) => {
  // Solo el texto fuera de <style>/<script>; los atributos visibles aparte
  return html.split(/(<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>)/).map((part, i) => {
    if (i % 2) return part;
    return part
      .replace(/>([^<]+)</g, (_, txt) => '>' + encode(tr(decode(txt))) + '<')
      .replace(/\b(title|placeholder|aria-label|alt)="([^"]*)"/g, (_, a, v) => `${a}="${encode(tr(decode(v)), true)}"`)
      .replace(/\bvalue="([^"]*)"/g, (m, v) => { const d = decode(v); const v2 = APP[d] || EXACT[d] || PHRASES[d]; return v2 ? `value="${encode(v2, true)}"` : m; });
  }).join('')
    .replace('<html lang="es"', '<html lang="en"')
    .replace('href="app.css"', 'href="../app.css"')
    // Selector de idioma de la página de pago: marca EN
    .replace('<button type="button" class="on" aria-pressed="true">ES</button><button type="button" class="" aria-pressed="false">EN</button>',
      '<button type="button" class="" aria-pressed="false">ES</button><button type="button" class="on" aria-pressed="true">EN</button>');
};

fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(SRC).filter((f) => f.endsWith('.html'))) {
  fs.writeFileSync(path.join(OUT, f), translate(fs.readFileSync(path.join(SRC, f), 'utf8')));
  console.log('en/' + f);
}
