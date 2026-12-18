// ============================================================
//  Reglas editables de Atajos Cashew
//  Este es el único archivo que deberías tocar para cambiar
//  categorías, cuentas o reglas de comercios.
//  Después de editarlo: git commit + push a main, y la app
//  instalada mostrará "Nueva versión disponible".
// ============================================================

// Nombre de la persona con la que compartes gastos.
// Es el título que llevan sus movimientos en Cashew.
export const OTRA_PERSONA = "Mapis";

// Cuentas tal como se llaman en Cashew (el texto debe coincidir exacto).
export const CUENTAS = ["Tarjeta Crédito", "NU General", "Efectivo"];

// Cuenta que se pone al pegar un SMS de tarjeta.
export const CUENTA_SMS = "Tarjeta Crédito";

// Tipos de gasto: los chips del formulario, en este orden.
//   c / s = categoría / subcategoría de tu parte
//   m.c / m.s = categoría / subcategoría de la parte de la otra persona
// Manda siempre categoría y subcategoría juntas: "Cafecito/Gula"
// existe en Comida y en Invitaciones, y Cashew la busca dentro de la
// categoría que le pases.
// null = sin categoría (Cashew te deja elegirla).
export const TIPOS = {
  Didi:     { c: "Transporte",                         m: { c: "Invitaciones" } },
  Cafecito: { c: "Comida", s: "Cafecito/Gula",         m: { c: "Invitaciones", s: "Cafecito/Gula" } },
  Desayuno: { c: "Comida", s: "Comida Esencial",       m: { c: "Invitaciones", s: "Comida Seria" } },
  Almuerzo: { c: "Comida", s: "Comida Esencial",       m: { c: "Invitaciones", s: "Comida Seria" } },
  Cena:     { c: "Comida", s: "Comida Esencial",       m: { c: "Invitaciones", s: "Comida Seria" } },
  Mecato:   { c: "Comida", s: "Cafecito/Gula",         m: { c: "Invitaciones", s: "Cafecito/Gula" } },
  Helado:   { c: "Comida", s: "Cafecito/Gula",         m: { c: "Invitaciones", s: "Cafecito/Gula" } },
  Mercado:  { c: "Comida", s: "Mercado",               m: { c: "Invitaciones", s: "Comida Seria" } },
  Pan:      { c: "Comida", s: "Mercado",               m: { c: "Invitaciones", s: "Cafecito/Gula" } },
  Cine:     { c: "Entretenimiento",                    m: { c: "Invitaciones", s: "Planes" } },
  Polas:    { c: "Entretenimiento",                    m: { c: "Invitaciones", s: "Planes" } },
  Ropa:     { c: "Compras", s: "Ropa",                 m: { c: "Invitaciones" } },
  Otro:     null,
};

// Reglas por comercio: [expresión regular, tipo].
// Gana la primera que coincida, así que el orden importa.
// "comida" = Desayuno, Almuerzo o Cena según la hora del SMS.
export const REGLAS = [
  [/UBER|DIDI/i, "Didi"],
  [/JUAN VALD|JU VALD|TJV |STARBUCKS|TOSTAO|COFFEE|CAFE |CAF |AMELIMANDARI/i, "Cafecito"],
  [/DUNKIN|GOYURT|HELAD|ORSO HEL|CREPES/i, "Mecato"],
  [/OLIMPICA|TIENDAS ARA|EXITO|JUMBO|CARULLA|\bD1\b|ISIMO/i, "Mercado"],
  [/PANADERIA|HORNITOS/i, "Pan"],
  [/OXXO|7 ELEVEN/i, "Mecato"],
  [/MULTIPLEX|CINEMATECA|LUMINA|CINE/i, "Cine"],
  [/RAPPI|BOLD|RESTAURANTE|REST |BURGER|HAMBURGUESA|PIZZA|WOK|TERIYAKI|TAQUERIA|PARRILLA|BISTRO|GASTRONOMIA|CITY ?U|DEJAMU|CORRAL|KITCHEN|MEALS|CEVICHER|HACIENDA SANTA BARBARA|PLAZA DE ANDRES|FOGON|PASTELERIA|WING/i, "comida"],
  [/PIERRE DE AGOSTINY/i, "Ropa"],
];

// Horas de corte para "comida" (formato 24 h, con decimales: 10.5 = 10:30).
export const CORTE_DESAYUNO = 10.5; // antes de esto: Desayuno
export const CORTE_ALMUERZO = 17;   // antes de esto: Almuerzo; después: Cena

// Avisos extra según el comercio.
export const AVISOS = [
  [/UBER/i, "Uber: si se canceló, no lo guardes"],
];
