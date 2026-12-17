// Datos de ejemplo (Rivera Construction) para las capturas de assets/screens. Solo para una base de PRUEBA:
// inserta clientes, inventario, ~30 cotizaciones, trabajos, facturas, pagos y caja en la cuenta indicada.
// Uso (desde la carpeta de la app, para usar su @supabase/supabase-js):
//   SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node ../BizControlWeb/screens-src/seed.js <client_id> [AAAA-MM-DD de "hoy"]
// Después corre seed-historial.sql en esa base y enciende el asistente en la app (Asistente > Encender el asistente).
const { createClient } = require(require.resolve('@supabase/supabase-js', { paths: [process.cwd()] }))
const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
const CID = process.argv[2]
if (!CID || !process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) { console.error('Faltan client_id, SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY'); process.exit(1) }
const r2 = (n) => Math.round(n * 100) / 100
// Fecha de "hoy" en Puerto Rico: los trabajos de la semana y las facturas vencidas se calculan desde aquí
const TODAY = new Date((process.argv[3] || new Date(Date.now() - 4 * 36e5).toISOString().slice(0, 10)) + 'T12:00:00-04:00')
const day = (n) => { const d = new Date(TODAY.getTime() + n * 864e5); return d.toISOString().slice(0, 10) }
const ts = (n, h = 10) => new Date(new Date(day(n) + 'T00:00:00-04:00').getTime() + h * 36e5).toISOString()
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const ok = (r, w) => { if (r.error) { console.error(w, r.error); process.exit(1) } return r.data }

;(async () => {
  const emps = ok(await db.from('employees').insert([
    { client_id: CID, name: 'José Medina', position: 'Capataz', phone: '787-555-0101', email: 'jose@riveraconstruction.com' },
    { client_id: CID, name: 'Luis Rosa', position: 'Técnico', phone: '787-555-0102', email: 'luis@riveraconstruction.com' },
    { client_id: CID, name: 'Ana Vega', position: 'Electricista', phone: '787-555-0103', email: 'ana@riveraconstruction.com' },
    { client_id: CID, name: 'Pedro Colón', position: 'Ayudante', phone: '787-555-0104', email: 'pedro@riveraconstruction.com' },
  ]).select(), 'emps')
  const custNames = [
    ['Familia Ortiz', 'Marta Ortiz', 'Bayamón'], ['Colmado La Esquina', 'Rafael Díaz', 'Caguas'], ['Clínica San Juan', 'Dra. Irma López', 'San Juan'],
    ['Condominio Vista Mar', 'Junta de Condómines', 'Carolina'], ['Sra. Martínez', 'Carmen Martínez', 'Guaynabo'], ['Café Central', 'Luis Burgos', 'Ponce'],
    ['Oficinas Delta', 'Ivelisse Cruz', 'San Juan'], ['Garaje Vázquez', 'Héctor Vázquez', 'Toa Baja'], ['Residencia Morales', 'Ana Morales', 'Dorado'],
    ['Escuela Montessori del Este', 'Lourdes Rivera', 'Humacao'], ['Panadería Santa Ana', 'Jorge Santana', 'Arecibo'], ['Hotel Playa Azul', 'Gabriel Ruiz', 'Fajardo'],
  ]
  const custs = ok(await db.from('customers').insert(custNames.map(([name, contact, city], i) => ({
    client_id: CID, name, contact_name: contact, city, phone: `787-555-${String(200 + i).padStart(4, '0')}`, email: `contacto${i + 1}@ejemplo.com`, address: `Calle ${['Luna', 'Sol', 'Mar', 'Flores', 'Palma', 'Ceiba'][i % 6]} ${100 + i * 7}`,
  }))).select(), 'custs')
  const C = (n) => custs.find((c) => c.name === n)
  const inv = ok(await db.from('inventory_items').insert([
    { client_id: CID, sku: 'PNT-01', name: 'Pintura interior (gal)', unit: 'gal', cost: 35, price: 52, stock: 40, min_stock: 10 },
    { client_id: CID, sku: 'PNT-02', name: 'Pintura exterior elastomérica (cubeta)', unit: 'cubeta', cost: 120, price: 175, stock: 14, min_stock: 6 },
    { client_id: CID, sku: 'WIR-12', name: 'Cable de cobre 12 AWG (pie)', unit: 'pie', cost: 0.6, price: 1.1, stock: 500, min_stock: 100 },
    { client_id: CID, sku: 'TLE-30', name: 'Loseta cerámica 12x12', unit: 'unidad', cost: 2.5, price: 4.2, stock: 8, min_stock: 20 },
    { client_id: CID, sku: 'SEL-05', name: 'Sellador de techo (5 gal)', unit: 'cubeta', cost: 95, price: 140, stock: 22, min_stock: 8 },
    { client_id: CID, sku: 'BRK-20', name: 'Breaker 20A', unit: 'unidad', cost: 9, price: 16, stock: 35, min_stock: 10 },
    { client_id: CID, sku: 'CEM-94', name: 'Cemento (saco 94 lb)', unit: 'saco', cost: 14, price: 21, stock: 60, min_stock: 25 },
    { client_id: CID, sku: 'GAB-01', name: 'Gabinete de cocina (pie lineal)', unit: 'pie', cost: 160, price: 240, stock: 4, min_stock: 6 },
  ]).select(), 'inv')
  const it = (sku, qty) => { const x = inv.find((i) => i.sku === sku); return { inv_id: x.id, desc: x.name, category: 'Materiales', qty, unit: x.unit, cost: x.cost, price: x.price, taxable: true, show: true } }

  // [cliente, proyecto, materiales, horas, estado cotización, días desde emisión, estado trabajo, empleado, días programado, hora, prioridad, retrasado]
  const P = [
    // pasado (completados y facturados)
    ['Hotel Playa Azul', 'Pintura de 24 habitaciones', [it('PNT-01', 60)], 180, 'accepted', -175, 'done', 0, -160],
    ['Panadería Santa Ana', 'Instalación eléctrica del horno', [it('WIR-12', 400), it('BRK-20', 6)], 40, 'accepted', -150, 'done', 2, -140],
    ['Escuela Montessori del Este', 'Sellado de techo', [it('SEL-05', 18)], 90, 'accepted', -130, 'done', 1, -118],
    ['Garaje Vázquez', 'Reparación de techo', [it('SEL-05', 8), it('CEM-94', 20)], 60, 'accepted', -110, 'done', 0, -98],
    ['Café Central', 'Pintura interior', [it('PNT-01', 22)], 48, 'accepted', -95, 'done', 3, -85],
    ['Hotel Playa Azul', 'Remodelación del lobby', [it('TLE-30', 600), it('CEM-94', 30)], 220, 'accepted', -80, 'done', 0, -66],
    ['Oficinas Delta', 'Iluminación LED en 3 pisos', [it('WIR-12', 900), it('BRK-20', 12)], 110, 'accepted', -70, 'done', 2, -58],
    ['Residencia Morales', 'Terraza y pérgola', [it('CEM-94', 40), it('PNT-02', 4)], 130, 'accepted', -60, 'done', 1, -45],
    ['Clínica San Juan', 'Pintura de consultorios', [it('PNT-01', 30)], 70, 'accepted', -50, 'done', 3, -38],
    ['Condominio Vista Mar', 'Impermeabilización de techo', [it('SEL-05', 30)], 150, 'accepted', -40, 'done', 0, -28],
    ['Colmado La Esquina', 'Remodelación del área de caja', [it('TLE-30', 220), it('GAB-01', 8)], 80, 'accepted', -32, 'done', 1, -20],
    ['Familia Ortiz', 'Baño de visitas', [it('TLE-30', 150), it('CEM-94', 10)], 56, 'accepted', -28, 'done', 0, -16],
    ['Panadería Santa Ana', 'Pintura de fachada', [it('PNT-02', 6)], 40, 'accepted', -22, 'done', 3, -12],
    ['Oficinas Delta', 'Cableado de sala de reuniones', [it('WIR-12', 300), it('BRK-20', 4)], 30, 'accepted', -18, 'done', 2, -8],
    // en curso
    ['Familia Ortiz', 'Remodelación de cocina', [it('GAB-01', 18), it('TLE-30', 180)], 120, 'accepted', -12, 'in_progress', 0, -3, '08:00', 'high', true],
    ['Garaje Vázquez', 'Portón y verja', [it('CEM-94', 12)], 36, 'accepted', -10, 'in_progress', 1, -2, '07:30', 'medium', false, 2],
    // programados próximos 7 días
    ['Colmado La Esquina', 'Sellado de techo', [it('SEL-05', 10)], 40, 'accepted', -8, 'scheduled', 1, 1, '07:30', 'medium'],
    ['Clínica San Juan', 'Instalación eléctrica', [it('WIR-12', 650), it('BRK-20', 10)], 64, 'accepted', -7, 'scheduled', 2, 2, '09:00', 'high'],
    ['Condominio Vista Mar', 'Pintura exterior', [it('PNT-02', 20)], 160, 'accepted', -6, 'scheduled', 0, 3, '08:00', 'medium'],
    ['Sra. Martínez', 'Baño principal', [it('TLE-30', 120), it('CEM-94', 8)], 48, 'accepted', -5, 'scheduled', 3, 6, '10:00', 'low'],
    ['Escuela Montessori del Este', 'Pintura de 6 salones', [it('PNT-01', 36)], 80, 'accepted', -4, 'scheduled', 3, 9, '08:00', 'medium'],
    ['Hotel Playa Azul', 'Reparación de balcones', [it('CEM-94', 25), it('PNT-02', 5)], 90, 'accepted', -3, 'pending', null, null, null, 'medium'],
    // abiertas
    ['Residencia Morales', 'Remodelación de baño', [it('TLE-30', 140)], 40, 'sent', -16],
    ['Café Central', 'Terraza techada', [it('CEM-94', 30), it('PNT-02', 3)], 110, 'sent', -9],
    ['Oficinas Delta', 'Planta eléctrica de respaldo', [it('WIR-12', 250), it('BRK-20', 6)], 70, 'sent', -6],
    ['Panadería Santa Ana', 'Ampliación del almacén', [it('CEM-94', 80), it('PNT-01', 12)], 200, 'sent', -21],
    ['Sra. Martínez', 'Cocina completa', [it('GAB-01', 16), it('TLE-30', 160)], 110, 'draft', -1],
    ['Condominio Vista Mar', 'Áreas comunes: pintura', [it('PNT-01', 40)], 96, 'draft', 0],
    ['Clínica San Juan', 'Rampa de acceso', [it('CEM-94', 18)], 30, 'rejected', -45],
  ]
  let qn = 1, fn = 1
  for (const p of P) {
    const [cust, project, items, hours, qstatus, qd, jstatus, emp, sd, time, prio, late, endIn] = p
    const sale = items.reduce((s, i) => s + i.qty * i.price, 0) + hours * 70
    const cost = items.reduce((s, i) => s + i.qty * i.cost, 0) + hours * 45
    const total = r2(sale * 1.115)
    const c = C(cust)
    const q = ok(await db.from('quotes').insert({ client_id: CID, number: `COT-${String(qn++).padStart(4, '0')}`, customer: cust, customer_id: c.id, project, issued: day(qd), valid_days: 30,
      status: qstatus, items, tax_pct: 11.5, target_margin: 30, discount_pct: 0, sale: r2(sale), cost: r2(cost), total, labor_hours: hours, labor_cost_rate: 45, labor_bill_rate: 70, labor_taxable: true,
      payment_terms: '50% de anticipo, 50% al terminar', warranty: '1 año en mano de obra', employee_id: null, created_at: ts(qd, 9) }).select().single(), 'quote')
    if (qstatus !== 'draft') await db.from('quotes').update({ sent_at: ts(qd, 11) }).eq('id', q.id)
    if (!jstatus) continue
    const done = jstatus === 'done'
    const realH = done ? Math.round(hours * (0.92 + rnd() * 0.2)) : null
    const job = ok(await db.from('jobs').insert({ client_id: CID, quote_id: q.id, customer: cust, customer_id: c.id, project, status: jstatus, priority: prio || 'medium',
      scheduled_for: sd == null ? null : day(sd), scheduled_end: sd == null ? null : day(sd + Math.max(1, Math.round(hours / 40))), start_time: time || (done ? '08:00' : null),
      employee_id: emp == null ? null : emps[emp].id, planned_hours: hours, real_hours: realH, hourly_cost: 45, sale: r2(sale), est_cost: r2(cost),
      real_cost: done ? r2(cost * (0.95 + rnd() * 0.12)) : null, total, completed_at: done ? ts(sd + Math.max(2, Math.round(hours / 16)), 16) : null, stock_applied: done, created_at: ts(qd + 1, 9) }).select().single(), 'job')
    if (late) await db.from('jobs').update({ scheduled_end: day(-1) }).eq('id', job.id)
    if (endIn) await db.from('jobs').update({ scheduled_end: day(endIn) }).eq('id', job.id)
    if (jstatus !== 'pending') await db.from('job_notes').insert([
      { client_id: CID, job_id: job.id, body: 'Llegamos al lugar y revisamos el área con el cliente. Material completo.', author_name: emps[emp ?? 0].name, created_at: ts(sd ?? 0, 9) },
    ])
    if (!done) continue
    const doneDay = sd + Math.max(2, Math.round(hours / 16))
    // factura: casi todas pagadas; algunas con saldo o vencidas
    const idx = P.indexOf(p)
    const paidFrac = idx === 11 ? 0.5 : idx === 12 ? 0 : idx === 13 ? 0 : idx === 10 ? 0.5 : 1
    const due = idx === 10 ? day(-9) : idx === 11 ? day(-4) : day(doneDay + 15)
    const paid = r2(total * paidFrac)
    const f = ok(await db.from('invoices').insert({ client_id: CID, job_id: job.id, number: `FAC-${String(fn++).padStart(4, '0')}`, customer: cust, amount: total, paid: 0, due, created_at: ts(doneDay, 17) }).select().single(), 'inv')
    const methods = ['card', 'ath', 'transfer', 'check', 'paypal', 'card', 'ath']
    if (paid > 0) {
      const when = Math.min(-1, doneDay + 4 + Math.round(rnd() * 8))
      const m = methods[idx % methods.length]
      ok(await db.from('invoice_payments').insert({ client_id: CID, invoice_id: f.id, amount: paid, method: m, note: m === 'check' ? 'Cheque #1043' : null, paid_at: ts(when, 14) }), 'pay')
      await db.from('invoices').update({ paid, paid_at: paidFrac === 1 ? ts(when, 14) : null }).eq('id', f.id)
      await db.from('cash_entries').insert({ client_id: CID, date: day(when), kind: 'in', concept: `Cobro ${f.number} · ${cust}`, amount: paid })
    }
    if (idx === 13) await db.from('payment_reports').insert({ client_id: CID, invoice_id: f.id, method: 'ath', amount: total, reference: '8F3K2Q', payer_note: 'Pagado por ATH Móvil hoy en la mañana.', created_at: ts(0, 8) })
  }
  // gastos
  const out = []
  for (let m = 6; m >= 0; m--) {
    const base = -m * 30
    out.push({ client_id: CID, date: day(base - 2), kind: 'out', concept: 'Nómina quincenal', amount: 3200 + Math.round(rnd() * 450) })
    out.push({ client_id: CID, date: day(base - 16), kind: 'out', concept: 'Nómina quincenal', amount: 3100 + Math.round(rnd() * 450) })
    out.push({ client_id: CID, date: day(base - 8), kind: 'out', concept: 'Compra de materiales', amount: 1900 + Math.round(rnd() * 1300) })
    out.push({ client_id: CID, date: day(base - 12), kind: 'out', concept: 'Gasolina y peajes', amount: 210 + Math.round(rnd() * 80) })
    out.push({ client_id: CID, date: day(base - 20), kind: 'out', concept: 'Seguro y licencias', amount: 340 })
  }
  ok(await db.from('cash_entries').insert(out.filter((e) => e.date <= day(0))), 'out')
  await db.from('clients').update({ opening_cash: 18500, phone: '787-555-0142', ath_handle: 'RiveraConstruction', paypal_user: 'riveracpr' }).eq('id', CID)
  // Clave de Stripe de mentira: solo para que la página de pago muestre "Pagar con tarjeta" (no se puede cobrar con ella)
  await db.from('client_secrets').upsert({ client_id: CID, stripe_key: 'rk_test_demo' })
  console.log('ok')
})()
