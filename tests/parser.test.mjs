import { test } from "node:test";
import assert from "node:assert/strict";
import { parseSMS, parseMonto, parseHora, textoCompartido, comidaPorHora } from "../parser.js";

test("compra normal con doble espacio (Juan Valdez)", () => {
  const p = parseSMS("DAVIbank: Realizaste  transaccion en TDA DE CAFE JUAN VALDE por 12,900 con tu tarjeta Visa Oro 2026/12/10 9:43:18");
  assert.equal(p.comercio, "TDA DE CAFE JUAN VALDE");
  assert.equal(p.monto, 12900);
  assert.equal(p.tarjeta, "Visa Oro");
  assert.equal(p.fecha, "2026-12-10T09:43");
  assert.equal(p.horaOk, true);
  assert.equal(p.tipo, "Cafecito");
});

test('compra recurrente con "DAVIbank :" (Rappi al mediodía = Almuerzo)', () => {
  const p = parseSMS("DAVIbank : Compra recurrente en RAPPI COLOMBIA*DL por 59,700 con tu tarjeta Visa Oro 2026/09/01 12:40:39");
  assert.equal(p.comercio, "RAPPI COLOMBIA*DL");
  assert.equal(p.monto, 59700);
  assert.equal(p.fecha, "2026-09-01T12:40");
  assert.equal(p.tipo, "Almuerzo");
});

test("hora rota (':9:20'): no inventa la hora y lo marca", () => {
  const p = parseSMS("DAVIbank: Realizaste  transaccion en LA CONCHA DE LA LORA por 21,918 con tu tarjeta Master Platinum 2026/09/25 :9:20");
  assert.equal(p.comercio, "LA CONCHA DE LA LORA");
  assert.equal(p.monto, 21918);
  assert.equal(p.tarjeta, "Master Platinum");
  assert.equal(p.fecha, "2026-09-25T12:00");
  assert.equal(p.horaOk, false);
  assert.equal(p.tipo, "Otro");
});

test("Uber trae aviso; Rappi por la noche = Cena; Olímpica = Mercado", () => {
  const u = parseSMS("DAVIbank: Realizaste transaccion en UBER RIDES por 8,500 con tu tarjeta Visa Oro 2026/10/02 22:10:00");
  assert.equal(u.tipo, "Didi");
  assert.match(u.aviso, /cancel/);
  assert.equal(parseSMS("DAVIbank: Realizaste transaccion en RAPPI por 30,000 con tu tarjeta Visa Oro 2026/10/02 20:10:00").tipo, "Cena");
  assert.equal(parseSMS("DAVIbank: Realizaste transaccion en SUPERTIENDAS OLIMPICA por 30,000 con tu tarjeta Visa Oro 2026/10/02 8:10:00").tipo, "Mercado");
});

test("texto que no es SMS de Davibank", () => {
  assert.equal(parseSMS("Hola, ¿almorzamos?"), null);
  assert.equal(parseSMS(""), null);
});

test("SMS dentro de un texto más largo (compartido)", () => {
  const p = parseSMS("Mensaje de 899\nDAVIbank: Realizaste transaccion en PAN PAYA por 4,000 con tu tarjeta Visa Oro 2026/12/01 7:05:00\nResponde STOP");
  assert.equal(p.monto, 4000);
  assert.equal(p.fecha, "2026-12-01T07:05");
});

test("montos y horas", () => {
  assert.equal(parseMonto("1,234,567"), 1234567);
  assert.equal(parseMonto("12,900.00"), 12900);
  assert.equal(parseMonto("900"), 900);
  assert.deepEqual(parseHora("9:43:18"), { h: 9, m: 43 });
  assert.equal(parseHora(":9:20"), null);
  assert.equal(parseHora(""), null);
  assert.equal(comidaPorHora(10.4), "Desayuno");
  assert.equal(comidaPorHora(16.9), "Almuerzo");
  assert.equal(comidaPorHora(17), "Cena");
});

test("share target: texto en title, en text, o repetido", () => {
  const sms = "DAVIbank: Realizaste transaccion en X por 1,000 con tu tarjeta Visa Oro 2026/12/01 7:05:00";
  assert.equal(textoCompartido(new URLSearchParams({ title: sms })), sms);
  assert.equal(textoCompartido(new URLSearchParams({ text: sms })), sms);
  assert.equal(textoCompartido(new URLSearchParams({ title: sms, text: sms })), sms);
  assert.ok(parseSMS(textoCompartido(new URLSearchParams({ title: "Mensajes", text: sms }))));
});
