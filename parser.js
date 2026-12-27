// Parser del SMS de Davibank y utilidades puras (sin DOM).
// Se usa en el navegador y en los tests de Node.
import { REGLAS, AVISOS, CORTE_DESAYUNO, CORTE_ALMUERZO } from "./rules.js";

// Tolera: dobles espacios, "DAVIbank :" con espacio, "transacción" con tilde,
// mayúsculas/minúsculas y hora rota (":9:20") o ausente.
const RX = /DAVIbank\s*:\s*(?:Realizaste\s+transacci[oó]n\s+en|Compra\s+recurrente\s+en)\s+(.+?)\s+por\s+([\d.,]+)\s+con\s+tu\s+tarjeta\s+(.+?)\s+(\d{4})\/(\d{1,2})\/(\d{1,2})(?:\s+([\d:]*))?/i;

const pad = (n) => String(n).padStart(2, "0");

// "12,900" -> 12900 ; "1,234,567" -> 1234567 ; "12,900.00" -> 12900
export function parseMonto(txt) {
  let s = String(txt).trim();
  const dec = /^(\d{1,3}(?:[.,]\d{3})*)[.,](\d{1,2})$/.exec(s);
  if (dec) s = dec[1];
  const n = parseInt(s.replace(/[.,]/g, ""), 10);
  return Number.isFinite(n) ? n : 0;
}

// "9:43:18" -> {h:9,m:43}. Cualquier otra cosa (":9:20", "", "9") -> null.
export function parseHora(txt) {
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(String(txt || "").trim());
  if (!m) return null;
  const h = +m[1], mi = +m[2];
  return h < 24 && mi < 60 ? { h, m: mi } : null;
}

export function comidaPorHora(hora) {
  return hora < CORTE_DESAYUNO ? "Desayuno" : hora < CORTE_ALMUERZO ? "Almuerzo" : "Cena";
}

export function tieneRegla(comercio) {
  return REGLAS.some(([rx]) => rx.test(comercio));
}

export function tipoPorComercio(comercio, hora) {
  const r = REGLAS.find(([rx]) => rx.test(comercio));
  const k = r ? r[1] : "Otro";
  return k === "comida" ? comidaPorHora(hora) : k;
}

// Devuelve null si el texto no trae un SMS reconocible.
export function parseSMS(texto) {
  const m = RX.exec(String(texto || ""));
  if (!m) return null;
  const comercio = m[1].replace(/\s+/g, " ").trim();
  const monto = parseMonto(m[2]);
  const tarjeta = m[3].replace(/\s+/g, " ").trim();
  const [y, mo, d] = [m[4], pad(m[5]), pad(m[6])];
  const hm = parseHora(m[7]);
  const horaDec = hm ? hm.h + hm.m / 60 : 12;
  const aviso = (AVISOS.find(([rx]) => rx.test(comercio)) || [])[1] || "";
  return {
    comercio,
    monto,
    tarjeta,
    fecha: `${y}-${mo}-${d}T${hm ? pad(hm.h) + ":" + pad(hm.m) : "12:00"}`,
    horaOk: !!hm,
    horaTexto: hm ? `${hm.h}:${pad(hm.m)}` : "",
    tipo: tipoPorComercio(comercio, horaDec),
    conRegla: tieneRegla(comercio),
    aviso,
  };
}

// Une lo que llega por "Compartir". Algunas apps mandan el texto en
// title, otras en text, otras repiten lo mismo en ambos.
export function textoCompartido(params) {
  const get = (k) => (params.get(k) || "").trim();
  const partes = [];
  for (const v of [get("title"), get("text"), get("url")]) {
    if (v && !partes.some((p) => p.includes(v))) partes.push(v);
  }
  return partes.join("\n");
}
