/* =========================================================
   BizControl — Portal de venta
   La configuración (planes, precios, contacto) está en js/config.js
   ========================================================= */
(() => {
  "use strict";

  const CFG = window.BIZ_CONFIG || {};
  const PLANS = (CFG.plans || []).slice(); // config.js de respaldo; loadPlans() los cambia por los de la app
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const money = (n) => { const v = Math.round(n * 100) / 100; return "$" + v.toLocaleString("en-US", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
  // Solo colores/degradados simples: evita que un valor de la API rompa el atributo style (XSS)
  const safeGrad = (g) => (/^linear-gradient\(\s*\d{1,3}deg\s*(,\s*#[0-9a-f]{3,8}(\s+\d{1,3}%)?\s*){2,4}\)$/i.test(String(g || "")) ? String(g) : "linear-gradient(135deg,#7b9bff,#3361ff)");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Usuarios de cada plan (config.js: `users` y `extraUser`)
  const usersLabel = (p) => (p.users === 1 ? "1 usuario" : `Hasta ${p.users} usuarios`);
  const extraLabel = (p) => (p.extraUser ? `+${money(p.extraUser)}/mes por usuario adicional` : "");

  // Funciones de la app. `from`: el plan más bajo que la incluye; los planes siguientes también la tienen.
  // `v`: un valor por plan, en lugar de ✓ / —.
  const COMPARE = [
    { group: "Usuarios" },
    { f: "Usuarios incluidos", v: () => PLANS.map((p) => String(p.users)) },
    { f: "Usuario adicional", v: () => PLANS.map((p) => (p.extraUser ? `+${money(p.extraUser)}/mes` : 0)) },
    { group: "Ventas" },
    { f: "Cotizaciones por horas o precio fijo", from: "basic" },
    { f: "PDF personalizable con tu logo", from: "basic" },
    { f: "Directorio de clientes con historial", from: "basic" },
    { f: "Cotizaciones hechas por empleados", from: "pro" },
    { group: "Trabajos" },
    { f: "Tablero de proyectos en 4 pasos", from: "basic" },
    { f: "Minutas y fotos por trabajo", from: "basic" },
    { f: "Calendario por día, semana o mes", from: "pro" },
    { f: "Equipo con acceso propio", from: "pro" },
    { f: "Control de inventario", from: "pro" },
    { group: "Facturas y cobros" },
    { f: "Facturas con enlace de pago", from: "basic" },
    { f: "ATH Móvil, PayPal y tarjeta (Stripe)", from: "basic" },
    { f: "Envío del enlace por WhatsApp", from: "basic" },
    { f: "Efectivo, cheque y transferencia", from: "basic" },
    { f: "Aviso del cliente: «ya pagué»", from: "basic" },
    { f: "Historial de pagos con fecha y hora", from: "basic" },
    { group: "Asistente con IA" },
    { f: "Seguimiento de cotizaciones y recordatorios de cobro", v: () => PLANS.map(() => "Complemento") },
    { group: "Finanzas" },
    { f: "Ventas, beneficio y margen real", from: "enterprise" },
    { f: "Flujo de caja y cuentas por cobrar", from: "enterprise" },
    { f: "Rentabilidad por cliente y por trabajo", from: "enterprise" },
    { f: "ProfitScore: la salud de tu negocio", from: "enterprise" },
    { f: "Informes financieros en PDF y CSV", from: "enterprise" },
    { group: "General" },
    { f: "Exportación de datos", from: "pro" },
    { f: "Español e inglés", from: "basic" },
    { f: "Modo oscuro", from: "basic" },
    { f: "App web: funciona en cualquier navegador", from: "basic" },
  ];
  const tierOf = (code) => { const i = PLANS.findIndex((p) => p.code === code); return i < 0 ? Infinity : i; }; // si ningún plan tiene ese código, no se marca como incluido

  // Registro propio en la app (primer mes gratis): sin appUrl se usa la solicitud de cuenta de siempre
  const APP = (CFG.appUrl || "").replace(/\/$/, "");
  const SIGNUP = APP ? APP + "/registro" : "";
  const TRIAL = SIGNUP && CFG.trialDays ? (CFG.trialDays === 30 ? "Primer mes gratis" : `${CFG.trialDays} días gratis`) : "";
  const buyLabel = SIGNUP ? (TRIAL ? "Empieza gratis" : "Crear cuenta") : "Comprar";

  const state = { cycle: "monthly", plan: (PLANS.find((p) => p.featured) || PLANS[0] || {}).code, step: 1, customer: {} };
  const priceOf = (p, c = state.cycle) => (c === "monthly" ? p.month : p.year);
  const perOf = (c = state.cycle) => (c === "monthly" ? "/mes" : "/año");

  $("#year").textContent = new Date().getFullYear();

  /* ---------- Enlaces de contacto / login ---------- */
  const contactUrl = () => {
    const msg = "Hola, me interesa BizControl para mi empresa.";
    if (CFG.salesWhatsapp) return `https://wa.me/${CFG.salesWhatsapp}?text=${encodeURIComponent(msg)}`;
    return `mailto:${CFG.salesEmail}?subject=${encodeURIComponent("BizControl")}&body=${encodeURIComponent(msg)}`;
  };
  $$("[data-contact]").forEach((a) => { a.href = contactUrl(); if (CFG.salesWhatsapp) { a.target = "_blank"; a.rel = "noopener"; } });
  $$("[data-login]").forEach((a) => { if (APP) a.href = APP + "/login"; else a.remove(); });
  // Con registro: los "Comprar" bajan a los planes, los botones de cada plan van al registro y no hay bolsa de solicitud
  if (SIGNUP) {
    $$("[data-buy]").forEach((a) => { if (a.classList.contains("btn")) a.textContent = buyLabel; });
    $$("[data-signup]").forEach((a) => { a.href = SIGNUP; });
    $$("[data-trial]").forEach((el) => { el.hidden = !TRIAL; });
    $("#bagBtn").hidden = true;
  } else {
    $$("[data-signup]").forEach((a) => { a.href = "#planes"; a.setAttribute("data-buy", ""); });
  }

  /* ---------- Menú móvil ---------- */
  const nav = $(".globalnav");
  $("#menuBtn").addEventListener("click", (e) => {
    const open = nav.classList.toggle("is-open");
    e.currentTarget.setAttribute("aria-expanded", open);
    document.body.classList.toggle("no-scroll", open);
  });
  $$("#mobileMenu a").forEach((a) => a.addEventListener("click", () => { nav.classList.remove("is-open"); document.body.classList.remove("no-scroll"); }));

  /* ---------- Localnav claro/oscuro ---------- */
  const localnav = $("#localnav");
  const sections = $$("main > section, main > .ribbon");
  const updateLocalnav = () => {
    const y = localnav.getBoundingClientRect().bottom;
    const cur = sections.find((s) => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y; });
    localnav.classList.toggle("is-light", !!cur && (cur.classList.contains("section--light") || cur.classList.contains("section--gray")));
  };

  /* ---------- Reveal ---------- */
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
  }), { threshold: 0.15, rootMargin: "0px 0px -5% 0px" });
  $$(".reveal").forEach((el) => io.observe(el));

  /* ---------- Video anuncio ---------- */
  const promo = $("#promoVideo");
  if (promo) {
    const frame = promo.closest(".video-frame");
    // Antes de reproducir se ve solo la portada y nuestro botón; los controles nativos aparecen al empezar
    promo.controls = false;
    const setPlaying = () => frame.classList.toggle("is-playing", !promo.paused || promo.currentTime > 0 && !promo.ended);
    ["play", "pause", "ended", "seeked"].forEach((ev) => promo.addEventListener(ev, setPlaying));
    promo.addEventListener("play", () => { promo.controls = true; });
    promo.addEventListener("ended", () => { promo.controls = false; promo.load(); }); // vuelve a la portada
    const playPromo = () => { const p = promo.play(); if (p) p.catch(() => {}); };
    $("#promoPlay").addEventListener("click", playPromo);
    promo.addEventListener("click", () => { if (!promo.controls) playPromo(); });
    // "Ver el anuncio" en la portada: baja hasta el video y lo reproduce
    $$("[data-watch]").forEach((a) => a.addEventListener("click", (e) => {
      e.preventDefault();
      frame.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      playPromo();
    }));
    // Se pausa solo si el usuario se aleja del video
    new IntersectionObserver(([en]) => { if (!en.isIntersecting && !promo.paused) promo.pause(); }, { threshold: 0.25 }).observe(promo);
  }

  /* ---------- Contadores ---------- */
  const animateCount = (el) => {
    const target = +el.dataset.count, pre = el.dataset.prefix || "", suf = el.dataset.suffix || "";
    if (reduceMotion) { el.textContent = pre + target.toLocaleString("en-US") + suf; return; }
    const t0 = performance.now(), dur = 1600;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = pre + Math.round(target * (1 - Math.pow(1 - p, 3))).toLocaleString("en-US") + suf;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const countIO = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { animateCount(en.target); countIO.unobserve(en.target); }
  }), { threshold: 0.5 });
  $$("[data-count]").forEach((el) => countIO.observe(el));

  /* ---------- Parallax hero ---------- */
  const parallaxEls = $$(".parallax");
  const updateParallax = () => {
    if (reduceMotion) return;
    const y = window.scrollY;
    if (y > window.innerHeight * 1.5) return;
    parallaxEls.forEach((el) => {
      const s = parseFloat(el.dataset.speed);
      el.style.transform = `translate3d(0, ${-y * s}px, 0)` + (el.classList.contains("device--laptop") ? ` scale(${1 + Math.min(y, 500) / 5000})` : "");
    });
  };

  /* ---------- Galería ---------- */
  const gallery = $("#gallery"), cards = $$(".card-hl", gallery), dotsWrap = $("#galleryDots"), playBtn = $("#galleryPlay");
  const G_DUR = 5000;
  let gIndex = 0, gTimer = null, gPlaying = !reduceMotion;
  dotsWrap.style.setProperty("--dur", G_DUR + "ms");
  cards.forEach((_, i) => {
    const b = document.createElement("button");
    b.setAttribute("aria-label", `Ir a destacado ${i + 1}`);
    b.addEventListener("click", () => { goTo(i); restartTimer(); });
    dotsWrap.appendChild(b);
  });
  const dots = $$("button", dotsWrap);
  const setActiveDot = (i) => dots.forEach((d, k) => { d.classList.remove("is-on"); if (k === i) { void d.offsetWidth; d.classList.add("is-on"); } });
  const goTo = (i) => {
    gIndex = (i + cards.length) % cards.length;
    const c = cards[gIndex];
    gallery.scrollTo({ left: c.offsetLeft - (gallery.clientWidth - c.clientWidth) / 2, behavior: reduceMotion ? "auto" : "smooth" });
    setActiveDot(gIndex);
  };
  const restartTimer = () => { clearInterval(gTimer); if (gPlaying) gTimer = setInterval(() => goTo(gIndex + 1), G_DUR); };
  const syncPlay = () => {
    playBtn.classList.toggle("is-paused", !gPlaying);
    gallery.classList.toggle("is-paused", !gPlaying);
    playBtn.setAttribute("aria-label", gPlaying ? "Pausar" : "Reproducir");
  };
  playBtn.addEventListener("click", () => { gPlaying = !gPlaying; syncPlay(); if (gPlaying) goTo(gIndex + 1); restartTimer(); });
  syncPlay();
  let scrollEndT;
  gallery.addEventListener("scroll", () => {
    clearTimeout(scrollEndT);
    scrollEndT = setTimeout(() => {
      const center = gallery.scrollLeft + gallery.clientWidth / 2;
      let best = 0, bestD = Infinity;
      cards.forEach((c, i) => { const d = Math.abs(c.offsetLeft + c.clientWidth / 2 - center); if (d < bestD) { bestD = d; best = i; } });
      if (best !== gIndex) { gIndex = best; setActiveDot(gIndex); restartTimer(); }
    }, 120);
  }, { passive: true });
  gallery.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { goTo(gIndex + 1); restartTimer(); }
    if (e.key === "ArrowLeft") { goTo(gIndex - 1); restartTimer(); }
  });
  new IntersectionObserver(([en]) => { if (en.isIntersecting) { setActiveDot(gIndex); restartTimer(); } else clearInterval(gTimer); }, { threshold: 0.4 }).observe(gallery);

  /* ---------- Historia de proyectos (4 pasos) ---------- */
  const story = $("#stickyStory"), steps = $$(".step", story), flow = $$("[data-flow]", story);
  const setStep = (n) => {
    steps.forEach((s) => s.classList.toggle("is-active", +s.dataset.step === n));
    flow.forEach((f) => { const k = +f.dataset.flow; f.classList.toggle("is-done", k < n); f.classList.toggle("is-now", k === n); });
  };
  const stepIO = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) setStep(+en.target.dataset.step);
  }), { rootMargin: "-45% 0px -45% 0px" });
  steps.forEach((s) => stepIO.observe(s));
  setStep(0);

  /* ---------- Planes ---------- */
  // El plan se elige dentro de la app (Elige tu plan) después de crear la cuenta; el registro no recibe el plan
  const buyBtn = (p, cls) => (SIGNUP
    ? `<a class="${cls}" href="${esc(SIGNUP)}" aria-label="${esc(buyLabel)}: ${esc(p.name)}">${esc(buyLabel)}</a>`
    : `<button class="${cls}" data-buy-plan="${esc(p.code)}">Comprar</button>`);
  const plansEl = $("#plans");
  const renderPlans = () => {
    plansEl.innerHTML = PLANS.map((p) => {
      const note = state.cycle === "yearly" ? `Equivale a ${money(+(p.year / 12).toFixed(2))}/mes` : `o ${money(p.year)}/año`;
      return `
        <article class="plan ${p.featured ? "plan--featured" : ""}">
          ${p.featured ? '<span class="plan__badge">Más popular</span>' : ""}
          <div class="plan__icon" style="--g:${esc(safeGrad(p.grad))}">${esc(p.icon)}</div>
          <h3>${esc(p.name)}</h3>
          <p class="plan__desc">${esc(p.desc)}</p>
          <p class="plan__price">${money(priceOf(p))}<small>${perOf()}</small></p>
          <p class="plan__note">${note}</p>
          <p class="plan__users"><b>${usersLabel(p)}</b>${p.extraUser ? `<small>${extraLabel(p)}</small>` : ""}</p>
          ${p.includes ? `<p class="plan__includes">Todo lo de ${esc(p.includes)}, más:</p>` : ""}
          <ul>${p.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
          ${buyBtn(p, "btn")}
        </article>`;
    }).join("");
  };
  renderPlans();
  $$(".billing-toggle button").forEach((b) => b.addEventListener("click", () => {
    state.cycle = b.dataset.cycle;
    $$(".billing-toggle button").forEach((x) => { x.classList.toggle("is-on", x === b); x.setAttribute("aria-checked", x === b); });
    renderPlans();
  }));

  /* ---------- Comparar ---------- */
  const cell = (v) => (v === 1 ? '<span class="yes" aria-label="Incluido">✓</span>' : v === 0 ? '<span class="no" aria-label="No incluido">—</span>' : esc(v));
  const renderCompare = () => { $("#compare").innerHTML = `
    <table>
      <thead><tr><th></th>${PLANS.map((p) => `<th>${esc(p.name)}<small>${money(p.month)}/mes</small></th>`).join("")}</tr></thead>
      <tbody>
        ${COMPARE.map((r) => r.group
          ? `<tr class="group"><td colspan="${PLANS.length + 1}">${r.group}</td></tr>`
          : `<tr><td>${r.f}</td>${PLANS.map((_, i) => `<td>${cell(r.v ? r.v()[i] : i >= tierOf(r.from) ? 1 : 0)}</td>`).join("")}</tr>`).join("")}
        <tr><td></td>${PLANS.map((p) => `<td>${buyBtn(p, "btn btn--small")}</td>`).join("")}</tr>
      </tbody>
    </table>`; };
  renderCompare();

  /* =========================================================
     Checkout (solicitud de cuenta)
     ========================================================= */
  const co = $("#checkout"), coNext = $("#coNext"), coBack = $("#coBack"), coFooter = $("#coFooter");
  let lastFocus = null;

  const renderCoPlans = () => { $("#coPlans").innerHTML = PLANS.map((p) => `
    <label class="co-opt">
      <input type="radio" name="coPlan" value="${esc(p.code)}" />
      <span>
        <span class="row"><b>BizControl ${esc(p.name)}</b><b class="co-plan-price" data-plan="${esc(p.code)}"></b></span>
        <small>${usersLabel(p)}${p.extraUser ? ` (${extraLabel(p)})` : ""} · ${esc(p.desc)}</small>
      </span>
    </label>`).join(""); };
  renderCoPlans();

  const curPlan = () => PLANS.find((p) => p.code === state.plan) || PLANS[0];
  const updateSummary = () => {
    $$(".co-plan-price").forEach((el) => { el.textContent = money(priceOf(PLANS.find((x) => x.code === el.dataset.plan))) + perOf(); });
    const p = curPlan();
    $("#coTotal").textContent = money(priceOf(p)) + perOf();
    $("#coTotalSub").textContent = state.cycle === "yearly" ? `Ahorras ${money(p.month * 12 - p.year)} al año` : "IVU no incluido";
  };
  const syncInputs = () => {
    $$('input[name="coPlan"]').forEach((i) => (i.checked = i.value === state.plan));
    $$('input[name="coCycle"]').forEach((i) => (i.checked = i.value === state.cycle));
  };
  const goStep = (n) => {
    state.step = n;
    $$(".co-step").forEach((s) => s.classList.toggle("is-on", +s.dataset.coStep === n));
    $$(".checkout__steps span").forEach((s, i) => s.classList.toggle("is-on", i + 1 === Math.min(n, 3)));
    coBack.hidden = n === 1 || n === 4;
    coFooter.hidden = n === 4;
    $(".checkout__steps").style.visibility = n === 4 ? "hidden" : "visible";
    coNext.textContent = n === 3 ? "Solicitar mi cuenta" : "Continuar";
    if (n === 3) renderReview();
    const first = $(`.co-step[data-co-step="${n}"] input, .co-step[data-co-step="${n}"] button`);
    first && first.focus({ preventScroll: true });
  };
  const openCheckout = (plan) => {
    if (plan) state.plan = plan;
    lastFocus = document.activeElement;
    syncInputs(); updateSummary(); goStep(1);
    co.classList.add("is-open"); co.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
  };
  const closeCheckout = () => {
    co.classList.remove("is-open"); co.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
    if (state.step === 4) $("#coForm2").reset();
    lastFocus && lastFocus.focus && lastFocus.focus();
  };

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-buy], [data-buy-plan], [data-close], #bagBtn");
    if (!t) return;
    if (t.matches("[data-close]")) { closeCheckout(); return; }
    if (SIGNUP) return; // con registro, "Comprar" es un enlace normal a #planes
    e.preventDefault();
    openCheckout(t.dataset.buyPlan);
  });
  document.addEventListener("keydown", (e) => {
    if (!co.classList.contains("is-open")) return;
    if (e.key === "Escape") closeCheckout();
    if (e.key === "Tab") {
      const f = $$("button, input, select, a[href]", $(".checkout__panel")).filter((x) => x.offsetParent !== null && !x.disabled);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
    }
  });
  co.addEventListener("change", (e) => {
    if (e.target.name === "coPlan") state.plan = e.target.value;
    if (e.target.name === "coCycle") state.cycle = e.target.value;
    updateSummary();
  });

  const validateForm = () => {
    const form = $("#coForm2");
    let ok = true;
    $$("input[required]", form).forEach((i) => {
      const valid = i.value.trim() && (i.type !== "email" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(i.value));
      i.classList.toggle("is-invalid", !valid);
      if (!valid && ok) { i.focus(); ok = false; }
    });
    if (ok) state.customer = Object.fromEntries(new FormData(form));
    return ok;
  };
  const renderReview = () => {
    const p = curPlan(), c = state.customer;
    $("#coReview").innerHTML = `
      <div><span>Empresa</span><span>${esc(c.biz)}</span></div>
      <div><span>Contacto</span><span>${esc(c.name)} · ${esc(c.email)}</span></div>
      ${c.phone ? `<div><span>Teléfono</span><span>${esc(c.phone)}</span></div>` : ""}
      <div><span>Negocio</span><span>${esc(c.trade)}</span></div>
      <div><span>Plan</span><span>BizControl ${esc(p.name)}</span></div>
      <div><span>Usuarios</span><span>${usersLabel(p)}${p.extraUser ? `; ${extraLabel(p)}` : ""}</span></div>
      <div><span>Total</span><span>${money(priceOf(p))}${perOf()}</span></div>`;
  };

  // Envía la solicitud: a orderEndpoint (JSON) si está configurado; si no, abre un correo a ventas.
  const submitOrder = async (order) => {
    if (CFG.orderEndpoint) {
      const res = await fetch(CFG.orderEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(order) });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return true;
    }
    const c = order.customer;
    const body = [
      `Empresa: ${c.biz}`, `Nombre: ${c.name}`, `Correo: ${c.email}`, `Teléfono: ${c.phone || "-"}`, `Negocio: ${c.trade}`,
      `Plan: ${order.planName} (${order.plan}) · ${order.interval === "year" ? "anual" : "mensual"} · ${money(order.price)}`,
      `Usuarios incluidos: ${order.users}${order.extraUserPrice ? ` (+${money(order.extraUserPrice)}/mes por usuario adicional)` : ""}`,
    ].join("\n");
    window.location.href = `mailto:${CFG.salesEmail}?subject=${encodeURIComponent("Nueva cuenta BizControl: " + c.biz)}&body=${encodeURIComponent(body)}`;
    return false; // solo se abrió el correo: falta que el cliente lo envíe
  };

  coNext.addEventListener("click", async () => {
    if (state.step === 1) return goStep(2);
    if (state.step === 2) { if (validateForm()) goStep(3); return; }
    const p = curPlan();
    coNext.disabled = true; coNext.textContent = "Enviando…";
    try {
      const sent = await submitOrder({
        plan: p.code, planName: p.name, interval: state.cycle === "yearly" ? "year" : "month",
        price: priceOf(p), users: p.users, extraUserPrice: p.extraUser || 0,
        customer: state.customer, createdAt: new Date().toISOString(),
      });
      $("#coSuccessTitle").textContent = sent ? "¡Gracias!" : "Último paso: envía el correo.";
      $("#coSuccessMsg").textContent = sent
        ? `Recibimos tu solicitud de BizControl ${p.name}. Te escribiremos a ${state.customer.email} con tu acceso y el enlace de pago.`
        : `Abrimos un correo a ${CFG.salesEmail} con tu solicitud de BizControl ${p.name}. Envíalo para que creemos tu cuenta. Si no se abrió, escríbenos a esa dirección con tus datos.`;
      $("#bagBadge").hidden = false;
      goStep(4);
    } catch (err) {
      console.error(err);
      coNext.textContent = "Reintentar";
      alert("No pudimos enviar tu solicitud. Intenta de nuevo o escríbenos.");
    } finally {
      coNext.disabled = false;
    }
  });
  coBack.addEventListener("click", () => goStep(Math.max(1, state.step - 1)));

  /* ---------- Scroll ---------- */
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { updateParallax(); updateLocalnav(); ticking = false; });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  updateLocalnav();

  /* ---------- Planes desde la app (Admin > Planes) ---------- */
  // Se piden a la app por /api/planes (sin claves de Supabase). Si tarda o falla, siguen los de config.js.
  const loadPlans = async () => {
    if (!CFG.plansUrl || !window.fetch) return;
    const ctl = window.AbortController ? new AbortController() : null;
    const timer = setTimeout(() => ctl && ctl.abort(), 6000);
    try {
      const r = await fetch(CFG.plansUrl, { signal: ctl ? ctl.signal : undefined, credentials: "omit" });
      if (!r.ok) return;
      const list = ((await r.json()) || {}).plans;
      if (!Array.isArray(list) || !list.length) return;
      const fresh = list.filter((p) => p && p.code && Number(p.month) > 0 && Number(p.year) > 0).map((p) => ({
        code: String(p.code), name: String(p.name || p.code), icon: String(p.icon || ""), grad: String(p.grad || ""),
        desc: String(p.desc || ""), month: Number(p.month) || 0, year: Number(p.year) || 0,
        users: Number(p.users) || 1, extraUser: Number(p.extraUser) || 0, featured: !!p.featured,
        includes: String(p.includes || ""), features: Array.isArray(p.features) ? p.features.map(String) : [],
      }));
      if (!fresh.length) return;
      PLANS.splice(0, PLANS.length, ...fresh);
      if (!PLANS.some((p) => p.code === state.plan)) state.plan = (PLANS.find((p) => p.featured) || PLANS[0]).code;
      renderPlans(); renderCompare(); renderCoPlans();
      if (co.classList.contains("is-open")) { syncInputs(); updateSummary(); }
    } catch (e) { /* sin conexión con la app: quedan los planes de config.js */ }
    finally { clearTimeout(timer); }
  };
  loadPlans();
})();
