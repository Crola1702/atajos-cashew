# Atajos Cashew

PWA para registrar gastos en [Cashew](https://cashewapp.web.app) con enlaces prellenados.
Pegas o compartes el SMS de Davibank (o escribes el monto), eliges el tipo y quién pagó,
y Cashew abre con el movimiento listo. Funciona offline y no hace llamadas de red
aparte de cargarse a sí misma.

## Estructura

| Archivo | Qué es |
|---|---|
| `rules.js` | **Lo que vas a editar**: cuentas, tipos y categorías, reglas de comercios, horas de corte |
| `parser.js` | Parser del SMS y utilidades puras (se prueba en Node) |
| `comercios.js` | Comercios sin regla: resumen y exportación (se prueba en Node) |
| `app.js` | Interfaz, enlaces de Cashew, share target, registro del service worker |
| `index.html` | Marcado y estilos |
| `sw.js` | Service worker: cache-first; `VERSION` la pone el workflow con el commit |
| `manifest.webmanifest` | Instalación y entrada en el menú Compartir |
| `tests/` | `npm test` (Node 22, sin navegador) |

## Publicar por primera vez

Requiere `gh` autenticado:

```bash
./publicar.sh            # crea <tu-usuario>/atajos-cashew, activa Pages y despliega
```

A mano: crea el repo público, haz push a `main` y en *Settings › Pages* elige
**Source: GitHub Actions**. Pages gratis exige repo público: el código (incluidos los
nombres de `rules.js`) queda visible; no hay montos ni números de tarjeta.

## Instalar en el celular

1. Abre `https://<tu-usuario>.github.io/atajos-cashew/` en **Chrome** (no en un navegador interno).
2. Menú ⋮ › **Instalar app** (o el aviso que aparece abajo). Queda en el cajón de apps.
3. Ábrela una vez con internet para que quede en caché; desde ahí abre en modo avión.
4. Prueba con $1.000 y "Solo yo". Si Cashew muestra "Error 404", cambia abajo a
   **Forzar la app Cashew** (queda guardado). Si funciona en modo "Forzar", puedes dejarlo
   como predeterminado cambiando `MODO_PREDETERMINADO` en `app.js` a `"intent"`.

## Compartir un SMS

En Mensajes, mantén presionado el SMS › Compartir › **Atajos Cashew**. La app abre con
monto, comercio, fecha y tipo llenos. Si la hora del SMS llega rota (`:9:20`), pone 12:00
y te avisa para que la revises.

> El menú Compartir se registra al instalar. Si cambias `share_target` en el manifiesto,
> Chrome actualiza la app instalada solo, pero puede tardar hasta un día.

## Editar reglas

Todo está en `rules.js`:

- **Comercio nuevo**: agrega una línea a `REGLAS`, por ejemplo `[/CREPES|WAFFLES/i, "Mecato"]`.
  Gana la primera que coincida. `"comida"` = Desayuno/Almuerzo/Cena según la hora.
- **Tipo o categoría**: edita `TIPOS`. Los nombres deben ser exactos a los de Cashew.
  Manda siempre categoría y subcategoría juntas.
- **Cuentas**: `CUENTAS` y `CUENTA_SMS`.

Prueba antes de subir: `npm test`. Si agregas un comercio importante, agrega un caso
en `tests/parser.test.mjs`.

## Comercios sin regla

Cuando llega un SMS de un comercio que ninguna regla reconoce, la app lo guarda en el
celular. Al abrir Cashew con uno de los botones también anota el tipo y el título que
tenías puestos. No hace falta exportar nada desde Cashew.

En **Comercios sin regla** (aparece cuando hay alguno), **Copiar reglas** o **Compartir**
produce líneas listas para el final de `REGLAS`:

```js
  [/^LA CONCHA DE LA LORA$/i, "comida"], // 3 veces · última 2026-09-25
  // [/^TIENDA X$/i, "?"], // 1 vez · última 2026-10-02 · títulos: Regalo
```

- El tipo es el que más elegiste; Desayuno, Almuerzo y Cena salen como `"comida"`.
- Las que salen comentadas con `"?"` son las que dejaste en Otro: la app no ve la
  categoría que eliges dentro de Cashew. Pon el tipo a mano o crea uno en `TIPOS`.
- La regla busca el nombre exacto. Acórtala si el comercio cambia de nombre por sede.
- Al publicar la regla, el comercio sale solo de la lista. **Vaciar** los borra todos.
- La exportación no lleva montos, pero sí nombres, fechas y títulos: el repo es público,
  así que quita los comentarios que no quieras publicar.

## Publicar cambios

```bash
npm test && git commit -am "Regla para X" && git push
```

El workflow corre los tests, pone el commit como versión del service worker y despliega.
La app instalada muestra **"Nueva versión disponible, toca para recargar"** al abrirla
(o al volver a ella). No se recarga sola.

## Preferencias

Se guardan en `localStorage` con las mismas claves de la versión anterior:
`cashew-acct`, `cashew-mode`, `cashew-review`. Los comercios sin regla van en
`cashew-comercios`; se pierden si borras los datos del sitio en Chrome. Como el origen cambia (de claude.ai a
github.io), la primera vez hay que elegirlas de nuevo.
