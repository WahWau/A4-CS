# Protección de la API · pistas

La API de esta semana ya trae corregido todo lo de la semana pasada (incluidos los retos opcionales: inyección SQL,
JWT, fuerza bruta y contraseñas con hash). Solo quedan **dos fallas nuevas**. Trabaja en `api/src/app.js` y, después
de cada cambio: `cd api && npm run resumen`. Los `____` son huecos; las preguntas **Investiga** van en tu ficha.

Para encender la API a mano necesitas un secreto en esa terminal (la API no arranca sin él):
```bash
export JWT_SECRET="$(openssl rand -hex 32)"
npm start
```

---

## Parte 1 · Permisos de las aplicaciones (OAuth 2.0 *scopes*) → S16

Además de personas, CrediNube tiene **aplicaciones** que piden un token con el flujo *client credentials*
(`POST /oauth/token`). Cada aplicación tiene permisos (*scopes*): `portal-reportes` tiene `reportes:read` y
`app-auditoria` solo `auditoria:read`. La ruta `/api/reportes/resumen` comprueba que el token sea de una
aplicación válida, pero **no revisa su permiso**.

**Evidencia ANTES** (Bruno, carpeta *2 · Aplicaciones*): pide un token con `app-auditoria` / `Auditoria#2026` y
consulta el resumen. Pega el token en https://jwt.io (solo estos tokens ficticios) y observa el campo `scope`.

**Corrige** con un middleware que exija el permiso:

```js
const requiereScope = (permiso) => (req, res, next) => {
  const permisos = String(req.cliente?.scope || '').split(____);   // el campo scope separa permisos con espacios
  if (!permisos.includes(permiso)) {
    return res.status(____).json({ error: 'insufficient_scope' });   // autenticado, pero sin permiso
  }
  return next();
};

app.get('/api/reportes/resumen', autenticarApp, requiereScope(____), (req, res) => { /* … */ });
```
La prueba funcional "portal-reportes lee el resumen" debe seguir en verde.

> **Investiga:** ¿en qué se diferencia *client credentials* (aplicaciones) de *authorization code* (personas que
> inician sesión en otra página, como "Entrar con Google")? ¿Por qué los tokens de aplicaciones tienen otra
> audiencia (`aud`) que los de personas? ¿Qué pasaría si fuera la misma?

---

## Parte 2 · Asignación masiva (OWASP API3:2023) → S19

La app móvil actualiza el perfil con `PATCH /api/perfil`. El código **copia todo lo que llega en el cuerpo** sobre
el registro del usuario. Un cliente solo debería poder cambiar su `correo`.

**Primero compruébalo (evidencia ANTES)** en Bruno, con el token de Ana:
1. `GET /api/perfil` → anota su `rol`.
2. `PATCH /api/perfil` con el cuerpo JSON `{"correo": "ana@ejemplo.com"}` → funciona como se espera.
3. Ahora agrega al mismo cuerpo **un campo más que no debería poder cambiar**. Revisa la consulta `UPDATE` para
   saber cuál. Vuelve a iniciar sesión como Ana y prueba `GET /api/admin/usuarios`. ¿Qué pasó?

**Corrige con una lista de PERMITIDOS** (nunca con una lista de prohibidos):

```js
const CAMPOS_PERFIL = [____];                          // lo ÚNICO que un cliente puede cambiar
app.patch('/api/perfil', autenticar, (req, res) => {
  const cuerpo = req.body && typeof req.body === 'object' ? req.body : {};
  const extra = Object.keys(cuerpo).filter((k) => !CAMPOS_PERFIL.includes(k));
  if (extra.length) return res.status(____).json({ error: 'Campos no permitidos', campos: extra });
  // Valida el formato del correo antes de guardarlo (investiga una expresión regular razonable)
  // UPDATE que solo toca la columna permitida
  db.prepare('UPDATE usuarios SET ____ = ? WHERE id = ?').run(cuerpo.correo, Number(req.user.sub));
  res.json(db.prepare('SELECT id, usuario, rol, correo FROM usuarios WHERE id = ?').get(Number(req.user.sub)));
});
```
La prueba funcional "luis actualiza el correo de SU perfil" debe seguir en verde.

> **Investiga:** ¿por qué una lista de prohibidos (`delete req.body.rol`) es más frágil que una de permitidos?
> ¿Qué otro campo de la tabla `usuarios` sería grave dejar abierto?

---

## Retos de profundidad (opcionales)

Ninguna prueba los revisa: se evalúan con tu explicación y tu evidencia. Elige **uno**.

**A · Rotar el secreto sin cerrar la sesión de todos.** Hoy, si cambias `JWT_SECRET`, todos los tokens dejan de
servir al instante. Investiga el encabezado `kid` de JWT y haz que la API acepte **dos** llaves durante un periodo de
transición: firma con la nueva y verifica con la nueva o la anterior. Demuéstralo con un token de cada llave.

**B · Registro de eventos de seguridad.** Haz que la API escriba una línea por cada `401`, `403` y `429` con hora,
ruta, IP y motivo, **sin** tokens, contraseñas ni datos de clientes. Después provoca 10 eventos y explica qué
patrón vería un analista. Investiga por qué registrar el token completo sería otro hallazgo.

**C · CORS restrictivo.** Investiga qué es CORS y configura la API para que solo acepte peticiones del navegador
desde `http://127.0.0.1:5173` (un supuesto portal). Demuestra con `curl -i -H "Origin: ..."` qué cambia en la
respuesta para un origen permitido y uno no permitido. Explica por qué CORS **no** sustituye a la autenticación.
