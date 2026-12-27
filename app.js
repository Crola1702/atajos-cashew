import { TIPOS as T, CUENTAS, CUENTA_SMS, OTRA_PERSONA } from "./rules.js";
import { parseSMS, comidaPorHora, textoCompartido } from "./parser.js";
import { leerCompras, anotarCompra, resumirComercios, exportarReglas } from "./comercios.js";

const BASE = "https://cashewapp.web.app/";
const PAQUETE = "com.budget.tracker_app";
// Modo de apertura por defecto ("https" o "intent"). El selector de abajo
// lo cambia y lo recuerda; esto solo aplica si nunca lo has tocado.
const MODO_PREDETERMINADO = "https";

const $ = (id) => document.getElementById(id);
const st = { type: "Almuerzo" };
const pad = (n) => String(n).padStart(2, "0");
const money = (n) => "$" + Math.round(n).toLocaleString("es-CO");
const amt = () => parseInt(($("amount").value || "").replace(/\D/g, ""), 10) || 0;
const horaActual = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
function nowLocal() { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; }
function cashewDate() { const v = $("date").value; return v ? v.replace("T", " ") + ":00" : ""; }

// ---------- UI dinámica a partir de rules.js ----------
$("account").innerHTML = CUENTAS.map((c) => `<option>${c}</option>`).join("");
$("types").innerHTML = Object.keys(T).map((k) => `<button type="button" data-t="${k}" aria-pressed="false">${k}</button>`).join("");
for (const el of document.querySelectorAll("[data-otra]")) el.textContent = OTRA_PERSONA;

function setType(k, keepTitle) {
  if (!(k in T)) k = "Otro";
  st.type = k;
  for (const b of $("types").children) b.setAttribute("aria-pressed", b.dataset.t === k);
  if (!keepTitle) $("title").value = k === "Otro" ? "" : k;
  render();
}
$("types").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) setType(b.dataset.t); });

// ---------- Construcción de enlaces ----------
function tx(amount, part) {
  const t = T[st.type];
  const o = { amount: -Math.abs(Math.round(amount)), account: $("account").value };
  const d = cashewDate(); if (d) o.date = d;
  const n = $("notes").value.trim();
  if (part === "otra") {
    o.title = OTRA_PERSONA; o.category = t.m.c; if (t.m.s) o.subcategory = t.m.s;
    o.notes = [n, "con " + OTRA_PERSONA].filter(Boolean).join(" · ");
  } else {
    o.title = $("title").value.trim() || st.type; o.category = t.c; if (t.s) o.subcategory = t.s; if (n) o.notes = n;
  }
  return o;
}
function rv(route) { return $("review").checked && route === "addTransaction" ? "addTransactionRoute" : route; }
function one(route, o) { route = rv(route); return BASE + route + "?" + Object.entries(o).map(([k, v]) => k + "=" + encodeURIComponent(v)).join("&"); }
function many(list) { return BASE + rv("addTransaction") + "?JSON=" + encodeURIComponent(JSON.stringify({ transactions: list })); }
function label(o) { return `${o.title} ${money(-o.amount)}`; }
function fix(u) {
  if (!u || $("mode").value !== "intent") return u;
  return u.replace(/^https:\/\//, "intent://") + `#Intent;scheme=https;package=${PAQUETE};end`;
}
function act(cls, text, sub, href) {
  href = fix(href);
  const off = !href;
  return `<a class="${cls}" href="${off ? "#" : href}" ${off ? 'aria-disabled="true"' : ""} rel="noopener">${text}<small>${sub}</small></a>`;
}

function render() {
  const a = amt(), t = T[st.type], ok = a > 0, O = OTRA_PERSONA;
  let h = "";
  const open = one("addTransactionRoute", (() => {
    const o = { account: $("account").value }; if (ok) o.amount = -a;
    const d = cashewDate(); if (d) o.date = d;
    const ti = $("title").value.trim(); if (ti) o.title = ti;
    const n = $("notes").value.trim(); if (n) o.notes = n;
    if (t) { o.category = t.c; if (t.s) o.subcategory = t.s; }
    return o;
  })());
  if (t) {
    const me = tx(a, "me"), ot = tx(a, "otra");
    const half = [tx(Math.ceil(a / 2), "me"), tx(Math.floor(a / 2), "otra")];
    h += act("", "Solo yo", ok ? label(me) : "Falta el monto", ok && one("addTransaction", me));
    h += act("", "Mitad y mitad", ok ? `${money(-half[0].amount)} + ${money(-half[1].amount)} ${O}` : "Falta el monto", ok && many(half));
    h += act("alt", "Solo " + O, ok ? `${O} ${money(a)}` : "Falta el monto", ok && one("addTransaction", ot));
    h += act("plain", "Revisar en Cashew", "Abre el formulario lleno", open);
    $("copy").dataset.u = ok ? fix(one("addTransaction", me)) : "";
    $("link").textContent = ok ? fix(one("addTransaction", me)) : "Escribe un monto para ver el enlace.";
    $("splitRow").style.display = "";
    $("hint").textContent = ($("review").checked ? `Cashew abre el formulario lleno para que revises y guardes tú; con Mitad o Partir abre dos seguidos (el tuyo y el de ${O}). ` : "")
      + `Va a ${$("account").value}: ${t.c}${t.s ? " › " + t.s : ""}. La parte de ${O} va a ${t.m.c}${t.m.s ? " › " + t.m.s : ""}.`;
  } else {
    h += act("plain", "Abrir en Cashew", "Eliges la categoría allá", open);
    $("copy").dataset.u = fix(open); $("link").textContent = fix(open);
    $("splitRow").style.display = "none";
    $("hint").textContent = "Tipo Otro: Cashew abre el formulario con monto, cuenta, fecha y notas, y tú eliges la categoría.";
  }
  $("acts").innerHTML = h;
  const m = parseInt(($("mine").value || "").replace(/\D/g, ""), 10) || 0, g = $("splitGo");
  if (t && ok && m > 0 && m < a) {
    g.href = fix(many([tx(m, "me"), tx(a - m, "otra")])); g.removeAttribute("aria-disabled");
    $("splitTxt").textContent = `Tú ${money(m)} · ${O} ${money(a - m)}`;
  } else {
    g.href = "#"; g.setAttribute("aria-disabled", "true");
    $("splitTxt").textContent = ok ? "Menos que el total" : "Falta el monto";
  }
}

// ---------- Comercios sin regla ----------
const CLAVE_COMERCIOS = "cashew-comercios";
let compraActual = null; // la del SMS que está en pantalla, si su comercio no tiene regla
function comprasGuardadas() { try { return leerCompras(localStorage.getItem(CLAVE_COMERCIOS)); } catch (e) { return []; } }
function guardarCompra(c) {
  try { localStorage.setItem(CLAVE_COMERCIOS, JSON.stringify(anotarCompra(comprasGuardadas(), c))); } catch (e) { return false; }
  mostrarComercios();
  return true;
}
// Al abrir Cashew queda anotado el tipo (y el título) que elegiste para ese comercio.
function anotarEleccion() {
  if (compraActual) guardarCompra({ ...compraActual, tipo: st.type, titulo: $("title").value.trim() });
}
function mostrarComercios() {
  const l = resumirComercios(comprasGuardadas());
  $("nuevos").hidden = !l.length;
  $("nuevosN").textContent = l.length;
  // textContent, no innerHTML: el nombre viene de un texto compartido.
  $("nuevosLista").replaceChildren(...l.map((r) => {
    const li = document.createElement("li");
    li.textContent = `${r.comercio} · ${r.veces === 1 ? "1 vez" : r.veces + " veces"} · ${r.tipo || "sin tipo"}`;
    return li;
  }));
}
for (const id of ["acts", "splitGo"]) $(id).addEventListener("click", (e) => {
  const a = e.target.closest("a"); if (a && a.getAttribute("aria-disabled") !== "true") anotarEleccion();
});
$("nuevosCopiar").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(exportarReglas(comprasGuardadas())); $("nuevosCopiar").textContent = "Copiado"; } catch (e) { $("nuevosCopiar").textContent = "No se pudo copiar"; }
  setTimeout(() => ($("nuevosCopiar").textContent = "Copiar reglas"), 1500);
});
$("nuevosCompartir").hidden = !navigator.share;
$("nuevosCompartir").addEventListener("click", () => {
  navigator.share({ title: "Comercios nuevos", text: exportarReglas(comprasGuardadas()) }).catch(() => {});
});
$("nuevosVaciar").addEventListener("click", () => {
  if (!confirm("¿Borrar los comercios guardados? Si no los has exportado, se pierden.")) return;
  try { localStorage.removeItem(CLAVE_COMERCIOS); } catch (e) {}
  compraActual = null;
  mostrarComercios();
});
mostrarComercios();

// ---------- SMS ----------
function aplicarSMS() {
  const txt = $("sms").value;
  compraActual = null;
  const p = parseSMS(txt);
  if (!p) { $("parsed").textContent = txt.trim() ? "No reconozco este SMS. Llena los campos a mano." : ""; return; }
  $("amount").value = p.monto.toLocaleString("es-CO");
  $("date").value = p.fecha;
  $("notes").value = `${p.comercio} · ${p.tarjeta}`;
  $("account").value = CUENTA_SMS;
  let guardado = false;
  if (!p.conRegla) {
    compraActual = { comercio: p.comercio, fecha: p.fecha, monto: p.monto };
    guardado = guardarCompra(compraActual);
  }
  const [y, mo, d] = p.fecha.slice(0, 10).split("-");
  $("parsed").textContent = [
    p.comercio, money(p.monto), p.tarjeta,
    `${d}/${mo}` + (p.horaOk ? " " + p.horaTexto : ""),
    p.horaOk ? "" : "La hora llegó incompleta: revisa la fecha y el tipo",
    p.aviso,
    guardado ? "Comercio sin regla: quedó guardado para exportar" : "",
  ].filter(Boolean).join(" · ");
  setType(p.tipo);
}
$("sms").addEventListener("input", aplicarSMS);
$("clear").addEventListener("click", () => {
  for (const id of ["sms", "amount", "notes", "mine"]) $(id).value = "";
  $("parsed").textContent = "";
  compraActual = null;
  $("date").value = nowLocal();
  setType(comidaPorHora(horaActual()));
  $("sms").focus();
});
$("amount").addEventListener("input", () => { const a = amt(); $("amount").value = a ? a.toLocaleString("es-CO") : ""; render(); });
for (const id of ["title", "notes", "date", "mine"]) $(id).addEventListener("input", render);
$("account").addEventListener("change", () => { try { localStorage.setItem("cashew-acct", $("account").value); } catch (e) {} render(); });
$("copy").addEventListener("click", async () => {
  const u = $("copy").dataset.u; if (!u) return;
  try { await navigator.clipboard.writeText(u); $("copy").textContent = "Copiado"; } catch (e) { $("copy").textContent = "No se pudo copiar"; }
  setTimeout(() => ($("copy").textContent = 'Copiar enlace de "Solo yo"'), 1500);
});
document.addEventListener("click", (e) => { const a = e.target.closest('a[aria-disabled="true"]'); if (a) e.preventDefault(); });

// ---------- Preferencias (mismas claves que la versión anterior) ----------
$("mode").value = MODO_PREDETERMINADO;
try {
  const s = localStorage.getItem("cashew-acct"); if (s && CUENTAS.includes(s)) $("account").value = s;
  const md = localStorage.getItem("cashew-mode"); if (md) $("mode").value = md;
  $("review").checked = localStorage.getItem("cashew-review") === "1";
} catch (e) {}
$("review").addEventListener("change", () => { try { localStorage.setItem("cashew-review", $("review").checked ? "1" : "0"); } catch (e) {} render(); });
$("mode").addEventListener("change", () => { try { localStorage.setItem("cashew-mode", $("mode").value); } catch (e) {} render(); });

// ---------- Arranque ----------
$("date").value = nowLocal();
setType(comidaPorHora(horaActual()));

// Web Share Target: ?title=&text=&url=
{
  const q = new URLSearchParams(location.search);
  if (q.has("title") || q.has("text") || q.has("url")) {
    const compartido = textoCompartido(q);
    history.replaceState(null, "", location.pathname + location.hash);
    if (compartido) { $("sms").value = compartido; aplicarSMS(); }
  }
}

// ---------- Service worker y aviso de versión nueva ----------
if ("serviceWorker" in navigator) {
  const aviso = $("update");
  // Solo recarga cuando el usuario tocó el aviso. En la primera instalación
  // también cambia el controller (clients.claim) y no hay que recargar:
  // se perdería el SMS que llegó por Compartir.
  let pedido = false, recargando = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!pedido || recargando) return; recargando = true; location.reload();
  });
  navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then((reg) => {
    const mostrar = (w) => {
      aviso.hidden = false;
      aviso.onclick = () => { pedido = true; aviso.textContent = "Actualizando…"; w.postMessage("SKIP_WAITING"); };
    };
    if (reg.waiting && navigator.serviceWorker.controller) mostrar(reg.waiting);
    reg.addEventListener("updatefound", () => {
      const w = reg.installing;
      w.addEventListener("statechange", () => {
        if (w.state === "installed" && navigator.serviceWorker.controller) mostrar(w);
      });
    });
    // Revisa si hay versión nueva al volver a la app.
    document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
}
