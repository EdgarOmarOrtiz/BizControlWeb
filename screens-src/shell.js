// Envuelve el contenido de cada pantalla con el mismo Shell que usa la app real
// (barra lateral azul, buscador y chip de usuario). Solo para generar capturas.
(() => {
  const fonts = [400, 500, 600, 700].map((w) => `@font-face{font-family:"Poppins";font-weight:${w};font-style:normal;src:url(../assets/fonts/poppins-latin-${w}-normal.woff2) format("woff2")}`).join("");
  document.head.insertAdjacentHTML("beforeend", `<style>${fonts}</style>`);

  const P = {
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
    files: '<path d="M8 3h8l4 4v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M16 3v4h4M9 12h6M9 16h6"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    settings: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>',
    box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    contacts: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="10" cy="11" r="2.5"/><path d="M6 17a4 4 0 0 1 8 0M16 9h2M16 13h2"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    camera: '<path d="M4 8a2 2 0 0 1 2-2h2l2-2h4l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  };
  window.icon = (n, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ""}</svg>`;
  // Reemplaza <i data-i="nombre"></i> por el icono
  document.querySelectorAll("[data-i]").forEach((el) => { el.outerHTML = icon(el.dataset.i, +(el.dataset.s || 20)); });

  const NAV = [
    ["home", "Resumen", "General"], ["contacts", "Clientes"], ["files", "Cotizaciones"],
    ["briefcase", "Proyectos", "Operación"], ["calendar", "Calendario", null, 1], ["box", "Inventario", null, 1],
    ["users", "Equipo", null, 1], ["chart", "Finanzas", "Análisis", 1], ["settings", "Ajustes", null, 1],
  ];
  const active = document.body.dataset.active || "Resumen";
  const content = document.getElementById("content");
  const nav = NAV.map(([i, l, sec, more]) => `<div class="navitem ${more ? "more-item" : ""}">${sec ? `<span class="nav-sec">${sec}</span>` : ""}<a class="${l === active ? "on" : ""}">${icon(i)}<span>${l}</span></a></div>`).join("")
    + `<a class="mas-link ${NAV.find((n) => n[1] === active)?.[3] ? "on" : ""}">${icon("more")}<span>Más</span></a>`;
  const shell = document.createElement("div");
  shell.className = "shell";
  shell.innerHTML = `
    <aside>
      <div class="brandbox"><span class="brandmark">RC</span><b>Rivera Construction</b></div>
      <nav aria-label="Main">${nav}</nav>
      <div class="side-foot"><button class="link">${icon("logout")}<span>Salir</span></button></div>
    </aside>
    <div class="main-col">
      <header class="deskbar">
        <form class="gsearch">${icon("search", 18)}<input placeholder="Buscar clientes, proyectos o cotizaciones" /></form>
        <div class="actions">
          <div class="lang"><button class="on">ES</button><button>EN</button></div>
          <div class="user-chip"><span class="avatar">CR</span><span><b>Carlos Rivera</b><small>Administrador</small></span></div>
        </div>
      </header>
      <main>
        <div class="topbar"><span class="brand">Rivera Construction</span><div class="actions"><a class="btn ghost icon-btn">${icon("search", 18)}</a><div class="lang"><button class="on">ES</button><button>EN</button></div></div></div>
      </main>
    </div>`;
  shell.querySelector("main").appendChild(content);
  document.body.appendChild(shell);
})();
