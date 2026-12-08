/* =========================================================
   BizControl — Portal de venta
   ========================================================= */
(() => {
  "use strict";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const money = (n) =>
    "$" + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

  /* ---------- Catálogo de planes (edita aquí precios y funciones) ---------- */
  const PLANS = [
    {
      id: "basico", name: "Básico", icon: "B", grad: "linear-gradient(135deg,#64d2ff,#0071e3)",
      desc: "Para emprendedores que están empezando.",
      monthly: 9.99, yearly: 99, users: 1,
      features: ["1 usuario", "1 sucursal", "Punto de venta", "Inventario hasta 500 productos", "Reportes básicos"],
    },
    {
      id: "pro", name: "Pro", icon: "P", grad: "linear-gradient(135deg,#2997ff,#bf5af2)",
      desc: "Para negocios en crecimiento que quieren más.", featured: true, trial: true,
      monthly: 24.99, yearly: 249, users: 5,
      features: ["5 usuarios", "Hasta 3 sucursales", "Inventario ilimitado", "Facturación electrónica", "Reportes avanzados", "Soporte prioritario"],
    },
    {
      id: "empresa", name: "Empresa", icon: "E", grad: "linear-gradient(135deg,#ff9f0a,#ff375f)",
      desc: "Para operaciones con múltiples sucursales.",
      monthly: 59.99, yearly: 599, users: 20,
      features: ["20 usuarios", "Sucursales ilimitadas", "API e integraciones", "Roles y permisos avanzados", "Migración asistida", "Gerente de cuenta dedicado"],
    },
  ];

  const COMPARE = [
    { group: "Ventas" },
    { f: "Punto de venta (web y móvil)", v: [1, 1, 1] },
    { f: "Modo sin conexión", v: [1, 1, 1] },
    { f: "Pagos mixtos y propinas", v: [0, 1, 1] },
    { f: "Tienda en línea", v: ["Complemento", "Complemento", 1] },
    { group: "Inventario" },
    { f: "Productos", v: ["500", "Ilimitados", "Ilimitados"] },
    { f: "Sucursales / almacenes", v: ["1", "3", "Ilimitadas"] },
    { f: "Alertas de stock bajo", v: [1, 1, 1] },
    { f: "Lotes, series y caducidades", v: [0, 1, 1] },
    { group: "Facturación y reportes" },
    { f: "Facturación electrónica", v: [0, 1, 1] },
    { f: "Cobros recurrentes", v: [0, 1, 1] },
    { f: "Reportes", v: ["Básicos", "Avanzados", "Avanzados + personalizados"] },
    { f: "Exportar a Excel / CSV", v: [1, 1, 1] },
    { group: "Equipo y soporte" },
    { f: "Usuarios incluidos", v: ["1", "5", "20"] },
    { f: "Roles y permisos", v: [0, "Estándar", "Avanzados"] },
    { f: "API e integraciones", v: [0, 0, 1] },
    { f: "Soporte", v: ["Chat y correo", "Prioritario", "Gerente dedicado"] },
  ];

  const ADDONS = {
    ecommerce: { name: "Tienda en línea", monthly: 12, yearly: 120 },
    hardware: { name: "Kit de hardware POS", once: 249 },
  };
  const USER_PRICE = { monthly: 4, yearly: 40 };

  /* ---------- Estado ---------- */
  const state = {
    cycle: "monthly",
    plan: "pro",
    users: 0,
    addons: new Set(),
    trial: false,
    step: 1,
    customer: {},
  };

  /* ---------- Año footer ---------- */
  $("#year").textContent = new Date().getFullYear();

  /* ---------- Menú móvil ---------- */
  const nav = $(".globalnav");
  $("#menuBtn").addEventListener("click", (e) => {
    const open = nav.classList.toggle("is-open");
    e.currentTarget.setAttribute("aria-expanded", open);
    document.body.classList.toggle("no-scroll", open);
  });
  $$("#mobileMenu a").forEach((a) =>
    a.addEventListener("click", () => {
      nav.classList.remove("is-open");
      document.body.classList.remove("no-scroll");
    })
  );

  /* ---------- Localnav: tema claro/oscuro según sección ---------- */
  const localnav = $("#localnav");
  const sections = $$("main > section, main > .ribbon");
  const updateLocalnav = () => {
    const y = localnav.getBoundingClientRect().bottom;
    const current = sections.find((s) => {
      const r = s.getBoundingClientRect();
      return r.top <= y && r.bottom > y;
    });
    const light = current && (current.classList.contains("section--light") || current.classList.contains("section--gray"));
    localnav.classList.toggle("is-light", !!light);
  };

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("is-in");
          io.unobserve(en.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -5% 0px" }
  );
  const observeReveals = () => $$(".reveal:not(.is-in), .sticky-story, .invoice").forEach((el) => io.observe(el));

  /* ---------- Contadores animados ---------- */
  const animateCount = (el) => {
    const target = +el.dataset.count;
    const pre = el.dataset.prefix || "";
    const suf = el.dataset.suffix || "";
    if (reduceMotion) { el.textContent = pre + target.toLocaleString("en-US") + suf; return; }
    const dur = 1600;
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + Math.round(target * e).toLocaleString("en-US") + suf;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const countIO = new IntersectionObserver(
    (entries) => entries.forEach((en) => {
      if (en.isIntersecting) { animateCount(en.target); countIO.unobserve(en.target); }
    }),
    { threshold: 0.5 }
  );
  $$("[data-count]").forEach((el) => countIO.observe(el));

  /* ---------- Parallax hero ---------- */
  const parallaxEls = $$(".parallax");
  const updateParallax = () => {
    if (reduceMotion) return;
    const y = window.scrollY;
    if (y > window.innerHeight * 1.5) return;
    parallaxEls.forEach((el) => {
      const s = parseFloat(el.dataset.speed);
      el.style.transform = `translate3d(0, ${y * s * -1}px, 0)` + (el.classList.contains("device--laptop") ? ` scale(${1 + Math.min(y, 500) / 5000})` : "");
    });
  };

  /* ---------- Galería con autoplay ---------- */
  const gallery = $("#gallery");
  const cards = $$(".card-hl", gallery);
  const dotsWrap = $("#galleryDots");
  const playBtn = $("#galleryPlay");
  let gIndex = 0;
  let gTimer = null;
  let gPlaying = !reduceMotion;
  const G_DUR = 5000;
  dotsWrap.style.setProperty("--dur", G_DUR + "ms");

  cards.forEach((_, i) => {
    const b = document.createElement("button");
    b.setAttribute("aria-label", `Ir a destacado ${i + 1}`);
    b.addEventListener("click", () => { goTo(i); restartTimer(); });
    dotsWrap.appendChild(b);
  });
  const dots = $$("button", dotsWrap);

  const setActiveDot = (i) => {
    dots.forEach((d, k) => {
      d.classList.remove("is-on");
      if (k === i) { void d.offsetWidth; d.classList.add("is-on"); }
    });
  };
  const goTo = (i) => {
    gIndex = (i + cards.length) % cards.length;
    const card = cards[gIndex];
    const left = card.offsetLeft - (gallery.clientWidth - card.clientWidth) / 2;
    gallery.scrollTo({ left, behavior: reduceMotion ? "auto" : "smooth" });
    setActiveDot(gIndex);
  };
  const restartTimer = () => {
    clearInterval(gTimer);
    if (gPlaying) gTimer = setInterval(() => goTo(gIndex + 1), G_DUR);
  };
  playBtn.addEventListener("click", () => {
    gPlaying = !gPlaying;
    playBtn.classList.toggle("is-paused", !gPlaying);
    gallery.classList.toggle("is-paused", !gPlaying);
    playBtn.setAttribute("aria-label", gPlaying ? "Pausar" : "Reproducir");
    if (gPlaying) goTo(gIndex + 1);
    restartTimer();
  });
  playBtn.classList.toggle("is-paused", !gPlaying);
  gallery.classList.toggle("is-paused", !gPlaying);

  // Sincroniza el punto activo si el usuario desliza manualmente
  let scrollEndT;
  gallery.addEventListener("scroll", () => {
    clearTimeout(scrollEndT);
    scrollEndT = setTimeout(() => {
      const center = gallery.scrollLeft + gallery.clientWidth / 2;
      let best = 0, bestD = Infinity;
      cards.forEach((c, i) => {
        const d = Math.abs(c.offsetLeft + c.clientWidth / 2 - center);
        if (d < bestD) { bestD = d; best = i; }
      });
      if (best !== gIndex) { gIndex = best; setActiveDot(gIndex); restartTimer(); }
    }, 120);
  }, { passive: true });
  gallery.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { goTo(gIndex + 1); restartTimer(); }
    if (e.key === "ArrowLeft") { goTo(gIndex - 1); restartTimer(); }
  });

  // Solo corre el autoplay cuando la galería está visible
  new IntersectionObserver(([en]) => {
    if (en.isIntersecting) { setActiveDot(gIndex); restartTimer(); }
    else clearInterval(gTimer);
  }, { threshold: 0.4 }).observe(gallery);

  /* ---------- Sticky story (inventario) ---------- */
  const story = $("#stickyStory");
  const steps = $$(".step", story);
  const stepIO = new IntersectionObserver(
    (entries) => entries.forEach((en) => {
      if (en.isIntersecting) {
        steps.forEach((s) => s.classList.toggle("is-active", s === en.target));
        story.dataset.active = en.target.dataset.step;
      }
    }),
    { rootMargin: "-45% 0px -45% 0px" }
  );
  steps.forEach((s) => stepIO.observe(s));
  steps[0].classList.add("is-active");

  /* ---------- Gráfica de reportes ---------- */
  const MONTHS = ["E", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
  const DATASETS = [
    [42, 48, 55, 51, 63, 70, 68, 77, 82, 88, 94, 100],
    [30, 34, 38, 36, 44, 47, 50, 52, 58, 61, 66, 74],
  ];
  const barsEl = $("#bars");
  barsEl.innerHTML = MONTHS.map((m) => `<div class="bar"><i></i><small>${m}</small></div>`).join("");
  const barEls = $$(".bar i", barsEl);
  const setBars = (k) => barEls.forEach((b, i) => (b.style.height = `calc(${DATASETS[k][i]}% - 24px)`));
  new IntersectionObserver(([en], obs) => {
    if (en.isIntersecting) { setBars(0); obs.disconnect(); }
  }, { threshold: 0.3 }).observe(barsEl);
  $$("#seg button").forEach((b) =>
    b.addEventListener("click", () => {
      $$("#seg button").forEach((x) => x.classList.toggle("is-on", x === b));
      setBars(+b.dataset.set);
    })
  );

  /* ---------- Planes ---------- */
  const plansEl = $("#plans");
  const renderPlans = () => {
    plansEl.innerHTML = PLANS.map((p) => {
      const price = state.cycle === "monthly" ? p.monthly : p.yearly;
      const per = state.cycle === "monthly" ? "/mes" : "/año";
      const note = state.cycle === "yearly"
        ? `Equivale a ${money(+(p.yearly / 12).toFixed(2))}/mes`
        : `o ${money(p.yearly)}/año`;
      return `
        <article class="plan reveal is-in ${p.featured ? "plan--featured" : ""}">
          ${p.featured ? '<span class="plan__badge">Más popular</span>' : ""}
          <div class="plan__icon" style="--g:${p.grad}">${p.icon}</div>
          <h3>${p.name}</h3>
          <p class="plan__desc">${p.desc}</p>
          <p class="plan__price">${money(price)}<small>${per}</small></p>
          <p class="plan__note">${note}</p>
          <ul>${p.features.map((f) => `<li>${f}</li>`).join("")}</ul>
          <button class="btn" data-buy-plan="${p.id}">Comprar</button>
          ${p.trial ? `<a href="#" class="plan__trial" data-trial-plan="${p.id}">Prueba gratis 30 días ›</a>` : '<span class="plan__trial" aria-hidden="true">&nbsp;</span>'}
        </article>`;
    }).join("");
  };
  renderPlans();

  $$(".billing-toggle button").forEach((b) =>
    b.addEventListener("click", () => {
      state.cycle = b.dataset.cycle;
      $$(".billing-toggle button").forEach((x) => {
        x.classList.toggle("is-on", x === b);
        x.setAttribute("aria-checked", x === b);
      });
      renderPlans();
    })
  );

  /* ---------- Tabla comparativa ---------- */
  const cell = (v) =>
    v === 1 ? '<span class="yes" aria-label="Incluido">✓</span>'
    : v === 0 ? '<span class="no" aria-label="No incluido">—</span>'
    : v;
  $("#compare").innerHTML = `
    <table>
      <thead><tr><th></th>${PLANS.map((p) => `<th>${p.name}<small>${money(p.monthly)}/mes</small></th>`).join("")}</tr></thead>
      <tbody>
        ${COMPARE.map((r) => r.group
          ? `<tr class="group"><td colspan="4">${r.group}</td></tr>`
          : `<tr><td>${r.f}</td>${r.v.map((v) => `<td>${cell(v)}</td>`).join("")}</tr>`).join("")}
        <tr><td></td>${PLANS.map((p) => `<td><button class="btn btn--small" data-buy-plan="${p.id}">Comprar</button></td>`).join("")}</tr>
      </tbody>
    </table>`;

  /* =========================================================
     Checkout
     ========================================================= */
  const co = $("#checkout");
  const coPlans = $("#coPlans");
  const coNext = $("#coNext");
  const coBack = $("#coBack");
  const coFooter = $("#coFooter");
  let lastFocus = null;

  coPlans.innerHTML = PLANS.map((p) => `
    <label class="co-opt">
      <input type="radio" name="coPlan" value="${p.id}" />
      <span>
        <span class="row"><b>BizControl ${p.name}</b><b class="co-plan-price" data-plan="${p.id}"></b></span>
        <small>${p.desc} Incluye ${p.users} usuario${p.users > 1 ? "s" : ""}.</small>
      </span>
    </label>`).join("");

  const calc = () => {
    const plan = PLANS.find((p) => p.id === state.plan);
    const c = state.cycle;
    const lines = [];
    lines.push([`BizControl ${plan.name} (${c === "monthly" ? "mensual" : "anual"})`, c === "monthly" ? plan.monthly : plan.yearly]);
    if (state.users) lines.push([`${state.users} usuario${state.users > 1 ? "s" : ""} adicional${state.users > 1 ? "es" : ""}`, state.users * USER_PRICE[c]]);
    let once = 0;
    state.addons.forEach((id) => {
      const a = ADDONS[id];
      if (a.once) { once += a.once; lines.push([`${a.name} (pago único)`, a.once]); }
      else lines.push([a.name, a[c]]);
    });
    const recurring = lines.reduce((s, l) => s + l[1], 0) - once;
    const dueToday = state.trial ? once : recurring + once;
    return { plan, lines, recurring: +recurring.toFixed(2), once, dueToday: +dueToday.toFixed(2) };
  };

  const updateSummary = () => {
    const r = calc();
    const per = state.cycle === "monthly" ? "/mes" : "/año";
    $$(".co-plan-price").forEach((el) => {
      const p = PLANS.find((x) => x.id === el.dataset.plan);
      el.textContent = money(state.cycle === "monthly" ? p.monthly : p.yearly) + per;
    });
    if (state.trial) {
      $("#coSummaryLabel").textContent = "Hoy pagas";
      $("#coTotal").textContent = money(r.dueToday);
      $("#coTotalSub").textContent = `Después de 30 días: ${money(r.recurring)}${per}`;
    } else {
      $("#coSummaryLabel").textContent = "Total";
      $("#coTotal").textContent = money(r.recurring) + per;
      $("#coTotalSub").textContent = r.once ? `+ ${money(r.once)} pago único` : "";
    }
    $("#usersOut").textContent = state.users;
    $("#usersMinus").disabled = state.users === 0;
    return r;
  };

  const syncInputs = () => {
    $$('input[name="coPlan"]').forEach((i) => (i.checked = i.value === state.plan));
    $$('input[name="coCycle"]').forEach((i) => (i.checked = i.value === state.cycle));
    $$('input[name="addon"]').forEach((i) => (i.checked = state.addons.has(i.value)));
  };

  const goStep = (n) => {
    state.step = n;
    $$(".co-step").forEach((s) => s.classList.toggle("is-on", +s.dataset.coStep === n));
    $$(".checkout__steps span").forEach((s, i) => s.classList.toggle("is-on", i + 1 === Math.min(n, 3)));
    coBack.hidden = n === 1 || n === 4;
    coFooter.hidden = n === 4;
    $(".checkout__steps").style.visibility = n === 4 ? "hidden" : "visible";
    coNext.textContent = n === 3 ? (state.trial ? "Iniciar prueba gratis" : "Confirmar compra") : "Continuar";
    if (n === 3) renderReview();
    const first = $(`.co-step[data-co-step="${n}"] input, .co-step[data-co-step="${n}"] button`);
    first && first.focus({ preventScroll: true });
  };

  const openCheckout = ({ plan, trial = false } = {}) => {
    if (plan) state.plan = plan;
    state.trial = trial;
    if (trial) state.plan = "pro";
    lastFocus = document.activeElement;
    syncInputs();
    updateSummary();
    goStep(1);
    co.classList.add("is-open");
    co.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
  };
  const closeCheckout = () => {
    co.classList.remove("is-open");
    co.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
    if (state.step === 4) {
      state.users = 0; state.addons.clear(); $("#coForm2").reset();
    }
    lastFocus && lastFocus.focus && lastFocus.focus();
  };

  // Disparadores de compra (delegación)
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-buy], [data-buy-plan], [data-trial], [data-trial-plan], [data-close], #bagBtn");
    if (!t) return;
    if (t.matches("[data-close]")) { closeCheckout(); return; }
    e.preventDefault();
    if (t.matches("[data-trial], [data-trial-plan]")) openCheckout({ plan: "pro", trial: true });
    else if (t.matches("[data-buy-plan]")) openCheckout({ plan: t.dataset.buyPlan });
    else openCheckout();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && co.classList.contains("is-open")) closeCheckout();
    // Mantener foco dentro del panel
    if (e.key === "Tab" && co.classList.contains("is-open")) {
      const f = $$("button, input, select, a[href]", $(".checkout__panel")).filter((x) => x.offsetParent !== null && !x.disabled);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
    }
  });

  // Inputs paso 1
  co.addEventListener("change", (e) => {
    const t = e.target;
    if (t.name === "coPlan") state.plan = t.value;
    if (t.name === "coCycle") state.cycle = t.value;
    if (t.name === "addon") t.checked ? state.addons.add(t.value) : state.addons.delete(t.value);
    updateSummary();
  });
  $("#usersPlus").addEventListener("click", () => { state.users = Math.min(99, state.users + 1); updateSummary(); });
  $("#usersMinus").addEventListener("click", () => { state.users = Math.max(0, state.users - 1); updateSummary(); });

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

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const renderReview = () => {
    const r = calc();
    const per = state.cycle === "monthly" ? "/mes" : "/año";
    const c = state.customer;
    $("#coReview").innerHTML = `
      <div><span>Negocio</span><span>${esc(c.biz || "")}</span></div>
      <div><span>Contacto</span><span>${esc(c.name || "")} · ${esc(c.email || "")}</span></div>
      <div><span>País</span><span>${esc(c.country || "")}</span></div>
      ${r.lines.map(([n, v]) => `<div><span>${n}</span><span>${money(v)}</span></div>`).join("")}
      ${state.trial ? `<div><span>Prueba gratis 30 días</span><span>−${money(r.recurring)}</span></div>` : ""}
      <div><span>${state.trial ? "Hoy pagas" : "Total"}</span><span>${money(r.dueToday)}${state.trial || r.once ? "" : per}</span></div>`;
  };

  /**
   * Punto de integración con tu pasarela de pago / backend.
   * Reemplaza el cuerpo por una llamada real, p. ej.:
   *   const res = await fetch("/api/checkout", { method: "POST", body: JSON.stringify(order) });
   *   const { url } = await res.json(); window.location = url; // Stripe Checkout
   */
  const submitOrder = async (order) => {
    await new Promise((r) => setTimeout(r, 900));
    console.info("[BizControl] Pedido de demostración:", order);
    return { ok: true };
  };

  coNext.addEventListener("click", async () => {
    if (state.step === 1) return goStep(2);
    if (state.step === 2) { if (validateForm()) goStep(3); return; }
    if (state.step === 3) {
      coNext.disabled = true;
      coNext.textContent = "Procesando…";
      const r = calc();
      const order = {
        plan: state.plan, cycle: state.cycle, extraUsers: state.users,
        addons: [...state.addons], trial: state.trial, customer: state.customer,
        recurring: r.recurring, oneTime: r.once, dueToday: r.dueToday,
      };
      try {
        await submitOrder(order);
        $("#coSuccessMsg").textContent = `Enviamos los pasos para activar BizControl ${r.plan.name} a ${state.customer.email}.`;
        $("#bagBadge").hidden = false;
        goStep(4);
      } finally {
        coNext.disabled = false;
      }
    }
  });
  coBack.addEventListener("click", () => goStep(Math.max(1, state.step - 1)));

  /* ---------- Loop de scroll ---------- */
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { updateParallax(); updateLocalnav(); ticking = false; });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);

  observeReveals();
  updateLocalnav();
})();
