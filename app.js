// Ruta Naranja: lógica del mapa. Hecho con Super Intelligence (SI).

const $ = (sel) => document.querySelector(sel);

const map = L.map("map", { zoomControl: true }).setView(DEFAULT_CENTER, 13);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: "&copy; OpenStreetMap",
}).addTo(map);

const layer = L.layerGroup().addTo(map);
const markers = new Map(); // id -> marker

let places = [];
let mode = null;      // "safe" | "report" | null
let pending = null;   // latlng elegido para el nuevo punto
let me = null;        // ubicación de la usuaria
let meMarker = null;
let routeLine = null;

// ---------- utilidades ----------
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function toast(msg, ms = 2800) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.add("hidden"), ms);
}

function timeAgo(iso) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "ahora";
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  return `hace ${Math.round(h / 24)} d`;
}

function distM(a, b) {
  return map.distance(a, b);
}

function fmtDist(m) {
  return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`;
}

const officialMapped = OFFICIAL.filter((o) => o.lat != null);

function directionsUrl(p) {
  const dest = p.kind === "official"
    ? encodeURIComponent(`${p.name}, ${p.address}, Chihuahua, Chih.`)
    : `${p.lat},${p.lng}`;
  return `https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=${dest}`;
}

function icon(p, extra = "") {
  if (p.kind === "official") {
    return L.divIcon({ className: "", html: `<div class="pin official ${p.approx ? "approx" : ""} ${extra}">★</div>`, iconSize: [22, 22], iconAnchor: [11, 11] });
  }
  if (p.kind === "safe") {
    return L.divIcon({ className: "", html: `<div class="pin safe ${extra}"></div>`, iconSize: [22, 22], iconAnchor: [11, 11] });
  }
  return L.divIcon({ className: "", html: `<div class="pin report ${extra}">!</div>`, iconSize: [22, 22], iconAnchor: [11, 11] });
}

// ---------- popups ----------
function popupHtml(p) {
  if (p.kind === "official") {
    return `<div class="popup">
      <span class="tag official">★ Punto Naranja oficial</span>
      <h3>${esc(p.name)}</h3>
      <p>${esc(p.address)}</p>
      <p>Personal capacitado para recibirte, orientarte y avisar a Seguridad Pública. Programa del Municipio de Chihuahua.</p>
      ${p.approx ? `<p class="warn">📍 El pin es aproximado; "Cómo llegar" usa la dirección oficial.</p>` : ""}
      <div class="actions">
        <a class="btn" target="_blank" rel="noopener" href="${directionsUrl(p)}">Cómo llegar</a>
      </div>
    </div>`;
  }
  const status = trust(p);
  const statusHtml = `<p class="trust ${status.cls}">${status.label}</p>`;
  const react = reactButtons(p);
  if (p.kind === "safe") {
    const offers = (p.offers || []).map((o) => `<span>${esc(o)}</span>`).join("");
    return `<div class="popup">
      <span class="tag">🧡 Zona segura${p.verified ? " · ✔ verificada por el equipo" : ""}</span>
      <h3>${esc(p.name || "Zona segura")}</h3>
      <p>${esc(p.category)}${p.hours ? ` · ${esc(p.hours)}` : ""}</p>
      ${offers ? `<div class="offers">${offers}</div>` : ""}
      ${p.description ? `<p>${esc(p.description)}</p>` : ""}
      ${statusHtml}
      ${react}
      <div class="actions">
        <a class="btn" target="_blank" rel="noopener" href="${directionsUrl(p)}">Cómo llegar</a>
      </div>
    </div>`;
  }
  return `<div class="popup">
    <span class="tag report">Reporte · ${esc(timeAgo(p.created_at))}</span>
    <h3>${esc(p.danger || "Peligro")}</h3>
    <p>${esc(p.when_text)}</p>
    ${p.description ? `<p>${esc(p.description)}</p>` : ""}
    ${statusHtml}
    ${react}
  </div>`;
}

// Nivel de confianza según validaciones (votes) y marcas de falso (flags).
function trust(p) {
  const up = p.votes || 0, down = p.flags || 0;
  const what = p.kind === "safe" ? "validar" : "confirmar";
  if (p.verified) return { cls: "ok", label: "✔ Verificada por el equipo de Ruta Naranja" };
  if (down >= 2 && down >= up) return { cls: "doubt", label: `⚠️ En duda: ${down} personas dicen que no es cierto` };
  if (up >= 2) return { cls: "ok", label: `✅ ${p.kind === "safe" ? "Validada" : "Confirmado"} por ${up} personas` + (down ? ` · 🚩 ${down}` : "") };
  return { cls: "pending", label: `⏳ Sin ${what} todavía${up ? ` (${up})` : ""}${down ? ` · 🚩 ${down}` : ""}` };
}

function isHidden(p) {
  // Los negocios solo aparecen cuando el equipo los aprueba (revisión manual).
  if (p.kind === "safe" && !p.verified) return true;
  const up = p.votes || 0, down = p.flags || 0;
  return !p.verified && down >= 3 && down > up;
}

function reactButtons(p) {
  const r = DB.reaction(p.id);
  if (r) {
    return `<p class="reacted">${r === "up" ? "✔ Ya lo validaste. ¡Gracias!" : "🚩 Ya lo marcaste como falso. ¡Gracias!"}</p>`;
  }
  const upLabel = p.kind === "safe" ? "✅ Fui y es segura" : "👀 Yo también lo vi";
  const downLabel = p.kind === "safe" ? "🚩 Es falsa / ya no existe" : "🚩 No es cierto / ya no pasa";
  return `<div class="actions react">
    <button class="btn" data-react="up" data-id="${esc(p.id)}">${upLabel}</button>
    <button class="btn" data-react="down" data-id="${esc(p.id)}">${downLabel}</button>
  </div>`;
}

map.on("popupopen", (e) => {
  e.popup.getElement().querySelectorAll("[data-react]").forEach((btn) =>
    btn.addEventListener("click", async () => {
      if (!(await Auth.require("Para validar o marcar como falso, inicia sesión. Así cada persona cuenta una sola vez."))) return;
      const kind = btn.dataset.react;
      btn.parentElement.querySelectorAll("button").forEach((b) => (b.disabled = true));
      try {
        const ok = await DB.react(btn.dataset.id, kind);
        toast(!ok ? "Ya habías opinado sobre este punto"
          : kind === "up" ? "¡Gracias por validar! 🧡" : "Gracias. Si más personas lo marcan, se ocultará del mapa.");
        await refresh(btn.dataset.id);
      } catch (err) {
        console.error(err);
        toast("No se pudo guardar. Intenta otra vez.");
        btn.parentElement.querySelectorAll("button").forEach((b) => (b.disabled = false));
      }
    })
  );
});

// ---------- dibujar ----------
function render(reopenId) {
  layer.clearLayers();
  markers.clear();
  for (const p of visible()) {
    const m = L.marker([p.lat, p.lng], { icon: icon(p, p.kind !== "official" && trust(p).cls !== "ok" ? "unverified" : "") }).bindPopup(() => popupHtml(p), { maxWidth: 260 });
    m.addTo(layer);
    markers.set(p.id, m);
  }

  $("#count-official").textContent = OFFICIAL.length;
  $("#count-safe").textContent = places.filter((p) => p.kind === "safe" && !isHidden(p)).length;
  $("#count-report").textContent = places.filter((p) => p.kind === "report" && !isHidden(p)).length;
  renderList();

  if (reopenId && markers.has(reopenId)) markers.get(reopenId).openPopup();
}

function visible() {
  const showOfficial = $("#f-official").checked;
  const showSafe = $("#f-safe").checked;
  const showReport = $("#f-report").checked;
  return [
    ...(showOfficial ? officialMapped : []),
    ...places.filter((p) => !isHidden(p) && (p.kind === "safe" ? showSafe : showReport)),
  ];
}

function renderList() {
  const origin = me || map.getCenter();
  const items = visible()
    .map((p) => ({ p, d: distM(origin, [p.lat, p.lng]) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 8);

  const ul = $("#place-list");
  if (!items.length) {
    ul.innerHTML = `<li class="empty">No hay puntos todavía.</li>`;
    return;
  }
  ul.innerHTML = items
    .map(({ p, d }) => {
      const title = p.kind === "official" ? "★ " + esc(p.name) : p.kind === "safe" ? "🧡 " + esc(p.name) : esc(p.danger);
      const sub = p.kind === "official" ? esc(p.address) : p.kind === "safe" ? esc(p.category) : esc(p.when_text);
      return `<li class="${p.kind}" data-id="${esc(p.id)}">${title}<small>${fmtDist(d)} · ${sub}</small></li>`;
    })
    .join("");
}

$("#place-list").addEventListener("click", (e) => {
  const li = e.target.closest("li[data-id]");
  if (!li) return;
  const p = [...officialMapped, ...places].find((x) => x.id === li.dataset.id);
  if (!p) return;
  map.flyTo([p.lat, p.lng], 17, { duration: 0.6 });
  markers.get(p.id)?.openPopup();
});

async function refresh(reopenId) {
  try {
    places = await DB.list();
  } catch (err) {
    console.error(err);
    toast("No se pudieron cargar los datos");
  }
  render(reopenId);
}

// ---------- agregar puntos ----------
document.querySelectorAll(".btn.mode").forEach((b) =>
  b.addEventListener("click", async () => {
    const next = mode === b.dataset.mode ? null : b.dataset.mode;
    if (next === "safe" && !(await Auth.require("Para registrar tu negocio como zona segura, inicia sesión 🧡"))) return;
    setMode(next);
  })
);

function setMode(m) {
  mode = m;
  document.querySelectorAll(".btn.mode").forEach((b) => b.classList.toggle("active", b.dataset.mode === m));
  document.body.classList.toggle("picking", !!m);
  const hint = $("#mode-hint");
  if (m) {
    hint.textContent = m === "safe" ? "👉 Toca el mapa donde está tu negocio." : "👉 Toca el mapa donde viste el peligro.";
    hint.classList.add("on");
  } else {
    hint.textContent = "Elige una opción y luego toca el mapa en el lugar exacto.";
    hint.classList.remove("on");
  }
}

map.on("click", (e) => {
  if (!mode) return;
  pending = e.latlng;
  openForm(mode);
});

function openForm(kind) {
  const form = $("#form");
  form.reset();
  $("#modal").dataset.kind = kind;
  $("#form-title").textContent = kind === "safe" ? "🧡 Registrar zona segura" : "⚠️ Reportar peligro";
  for (const n of ["name", "owner_name", "phone", "address", "accepted_code"]) form.elements[n].required = kind === "safe";
  $("#modal").classList.remove("hidden");
  (kind === "safe" ? form.elements.name : form.elements.danger).focus();
}

function closeForm() {
  $("#modal").classList.add("hidden");
  pending = null;
}

$("#btn-cancel").addEventListener("click", closeForm);
$("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeForm(); });

$("#form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!pending) return;
  const f = e.target;
  const kind = $("#modal").dataset.kind;
  if (kind === "safe" && !(await Auth.require("Inicia sesión para registrar tu negocio."))) return;
  const base = { kind, lat: pending.lat, lng: pending.lng, description: f.elements.description.value.trim().slice(0, 500) };
  const place = kind === "safe"
    ? { ...base,
        name: f.elements.name.value.trim().slice(0, 80),
        category: f.elements.category.value,
        hours: f.elements.hours.value.trim().slice(0, 80),
        offers: [...f.querySelectorAll('input[name="offers"]:checked')].map((i) => i.value) }
    : { ...base, danger: f.elements.danger.value, when_text: f.elements.when_text.value };

  const verification = kind === "safe" ? {
    owner_name: f.elements.owner_name.value.trim().slice(0, 80),
    phone: f.elements.phone.value.trim().slice(0, 20),
    address: f.elements.address.value.trim().slice(0, 200),
    link: f.elements.link.value.trim().slice(0, 300),
    accepted_code: f.elements.accepted_code.checked,
    clerk_user_id: Auth.user?.id || null,
    email: Auth.user?.primaryEmailAddress?.emailAddress || null,
  } : null;

  const submitBtn = f.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  try {
    await DB.add(place, verification);
    closeForm();
    setMode(null);
    toast(kind === "safe"
      ? "✅ Solicitud enviada. El equipo revisará tu negocio (llamada o visita) y aparecerá en el mapa cuando se apruebe 🧡"
      : "Reporte guardado. Gracias por cuidar a otras 💜", 6000);
    await refresh();
  } catch (err) {
    console.error(err);
    toast("No se pudo guardar. Intenta otra vez.");
  } finally {
    submitBtn.disabled = false;
  }
});

// ---------- filtros ----------
$("#f-official").addEventListener("change", () => render());
$("#f-safe").addEventListener("change", () => render());
$("#f-report").addEventListener("change", () => render());
map.on("moveend", () => { if (!me) renderList(); });

// ---------- ubicación ----------
function locate() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        me = L.latLng(pos.coords.latitude, pos.coords.longitude);
        if (meMarker) meMarker.setLatLng(me);
        else meMarker = L.marker(me, {
          icon: L.divIcon({ className: "", html: `<div class="pin me"></div>`, iconSize: [22, 22], iconAnchor: [11, 11] }),
          zIndexOffset: 1000,
        }).addTo(map).bindPopup("Estás aquí");
        renderList();
        resolve(me);
      },
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  });
}

$("#btn-locate").addEventListener("click", async () => {
  const pos = await locate();
  if (pos) map.flyTo(pos, 17, { duration: 0.6 });
  else toast("No pudimos obtener tu ubicación. Revisa los permisos.");
});

$("#btn-nearest").addEventListener("click", async () => {
  let origin = me || (await locate());
  if (!origin) {
    origin = map.getCenter();
    toast("Sin tu ubicación: buscamos desde el centro del mapa.");
  }
  const safe = [...officialMapped, ...places.filter((p) => p.kind === "safe" && !isHidden(p))];
  if (!safe.length) return toast("Todavía no hay zonas seguras registradas.");

  const best = safe
    .map((p) => ({ p, d: distM(origin, [p.lat, p.lng]) }))
    .sort((a, b) => a.d - b.d)[0];

  $(best.p.kind === "official" ? "#f-official" : "#f-safe").checked = true;
  render();
  const target = L.latLng(best.p.lat, best.p.lng);
  if (routeLine) map.removeLayer(routeLine);
  routeLine = L.polyline([origin, target], { color: "#f97316", weight: 4, dashArray: "8 8" }).addTo(map);
  map.flyToBounds(L.latLngBounds([origin, target]).pad(0.4), { duration: 0.8 });

  const m = markers.get(best.p.id);
  m.setIcon(icon(best.p, "pulse"));
  setTimeout(() => m.openPopup(), 900);
  const mins = Math.max(1, Math.round(best.d / 80));
  toast(`🧡 ${best.p.name}: a ${fmtDist(best.d)} (~${mins} min caminando)`, 5000);
});

// ---------- reset (solo modo local) ----------
if (DB.isLive) {
  $("#btn-reset").remove();
} else {
  $("#btn-reset").addEventListener("click", async () => {
    DB.reset();
    await refresh();
    toast("Datos de ejemplo restablecidos");
  });
}

// ---------- lista oficial completa ----------
$("#official-source").href = OFFICIAL_SOURCE;
$("#official-list").innerHTML = OFFICIAL.map((o) => `<li class="official">
  ★ ${esc(o.name)}<small>${esc(o.address)}</small>
  <a target="_blank" rel="noopener" href="${directionsUrl(o)}">Cómo llegar →</a>
</li>`).join("");

// ---------- alertas en medios ----------
const alertLayer = L.layerGroup().addTo(map);
const alertCircles = new Map(); // colonia -> circle

for (const a of MEDIA_ALERTS) {
  const isLight = a.id === "luz";
  for (const z of a.zones) {
    if (z.lat == null) continue;
    const c = L.circle([z.lat, z.lng], {
      radius: 450,
      color: isLight ? "#1f1a17" : "#7c3aed",
      weight: 2,
      dashArray: "6 6",
      fillColor: isLight ? "#1f1a17" : "#7c3aed",
      fillOpacity: 0.18,
    }).bindPopup(`<div class="popup">
      <span class="tag report">${isLight ? "💡 Sin alumbrado" : "🚨 Zona con alerta de seguridad"}</span>
      <h3>Col. ${esc(z.colonia)}</h3>
      <p>${esc(a.title)} (${esc(a.date)}).</p>
      <p class="warn">Área aproximada de la colonia. Un operativo no significa que toda la colonia sea peligrosa: camina con precaución, sobre todo de noche.</p>
      <p><a target="_blank" rel="noopener" href="${esc(a.url)}">Fuente: ${esc(a.source)}</a></p>
    </div>`, { maxWidth: 260 });
    c.addTo(alertLayer);
    alertCircles.set(z.colonia, c);
  }
}

$("#f-alerts").addEventListener("change", (e) => {
  if (e.target.checked) alertLayer.addTo(map); else map.removeLayer(alertLayer);
});

$("#media-alerts").innerHTML = MEDIA_ALERTS.map((a) => `<div class="alert-item">
  <strong>${esc(a.title)}</strong>
  <small>${esc(a.date)}</small>
  <div class="alert-cols">${a.zones.map((z) => z.lat == null
    ? `<span title="Ubicación sin confirmar">${esc(z.colonia)} *</span>`
    : `<span class="go" data-col="${esc(z.colonia)}">📍 ${esc(z.colonia)}</span>`).join("")}</div>
  <a target="_blank" rel="noopener" href="${esc(a.url)}">Fuente: ${esc(a.source)} →</a>
</div>`).join("") + `<p class="hint small">* Sin ubicar en el mapa: no pudimos confirmar dónde está la colonia.</p>`;

$("#media-alerts").addEventListener("click", (e) => {
  const s = e.target.closest("[data-col]");
  if (!s) return;
  const c = alertCircles.get(s.dataset.col);
  $("#f-alerts").checked = true;
  alertLayer.addTo(map);
  map.flyTo(c.getLatLng(), 15, { duration: 0.6 });
  setTimeout(() => c.openPopup(), 700);
});
$("#count-alerts").textContent = alertCircles.size;

// ---------- arranque ----------
Auth.load();
refresh();
DB.subscribe(() => refresh());
