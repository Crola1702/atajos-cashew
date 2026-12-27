// Comercios sin regla: se guardan en el celular y se exportan como líneas
// listas para REGLAS. Funciones puras (sin DOM ni localStorage) para probarlas en Node.
import { TIPOS } from "./rules.js";
import { tieneRegla } from "./parser.js";

const COMIDAS = ["Desayuno", "Almuerzo", "Cena"];
const misma = (a, b) => a.comercio === b.comercio && a.fecha === b.fecha && a.monto === b.monto;

// Lee lo guardado. Descarta lo dañado y los comercios que ya tienen regla,
// así la lista se limpia sola al publicar reglas nuevas.
export function leerCompras(json) {
  let l;
  try { l = JSON.parse(json || "[]"); } catch (e) { return []; }
  if (!Array.isArray(l)) return [];
  return l.filter((c) => c && typeof c.comercio === "string" && typeof c.fecha === "string" && !tieneRegla(c.comercio));
}

// Agrega la compra o, si ya estaba (mismo comercio, fecha y monto), la actualiza.
// Pegar o compartir dos veces el mismo SMS no la cuenta doble.
export function anotarCompra(compras, compra) {
  const i = compras.findIndex((c) => misma(c, compra));
  if (i < 0) return [...compras, compra];
  return compras.map((c, j) => (j === i ? { ...c, ...compra } : c));
}

// Una entrada por comercio, primero los más frecuentes. `tipo` es el más
// elegido ("" si nunca se eligió uno); las tres comidas cuentan como "comida".
export function resumirComercios(compras) {
  const m = new Map();
  for (const { comercio, fecha, tipo, titulo } of compras) {
    if (!m.has(comercio)) m.set(comercio, { comercio, veces: 0, ultima: "", tipos: {}, titulos: [] });
    const r = m.get(comercio);
    r.veces++;
    if (fecha.slice(0, 10) > r.ultima) r.ultima = fecha.slice(0, 10);
    if (TIPOS[tipo]) {
      const k = COMIDAS.includes(tipo) ? "comida" : tipo;
      r.tipos[k] = (r.tipos[k] || 0) + 1;
    }
    if (titulo && titulo !== tipo && !r.titulos.includes(titulo)) r.titulos.push(titulo);
  }
  return [...m.values()]
    .map((r) => ({ ...r, tipo: (Object.entries(r.tipos).sort((a, b) => b[1] - a[1])[0] || [""])[0] }))
    .sort((a, b) => b.veces - a.veces || a.comercio.localeCompare(b.comercio));
}

// Texto para pegar en REGLAS (rules.js). La regla busca el nombre exacto (^...$)
// para que un nombre corto no capture otros comercios. No incluye montos.
export function exportarReglas(compras) {
  const linea = (r) => {
    const rx = r.comercio.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
    const varios = Object.entries(r.tipos);
    const nota = [
      r.veces === 1 ? "1 vez" : r.veces + " veces",
      "última " + r.ultima,
      varios.length > 1 ? "tipos: " + varios.map(([k, n]) => `${k} ${n}`).join(", ") : "",
      r.titulos.length ? "títulos: " + r.titulos.join(", ") : "",
    ].filter(Boolean).join(" · ");
    return `  ${r.tipo ? "" : "// "}[/^${rx}$/i, "${r.tipo || "?"}"], // ${nota}`;
  };
  const todos = resumirComercios(compras);
  const con = todos.filter((r) => r.tipo), sin = todos.filter((r) => !r.tipo);
  return [
    "  // Comercios nuevos (exportado de Atajos Cashew, pegar al final de REGLAS)",
    ...con.map(linea),
    ...(sin.length ? ["  // Sin tipo elegido: cambia ? por un tipo de TIPOS y quita las // del inicio", ...sin.map(linea)] : []),
  ].join("\n") + "\n";
}
