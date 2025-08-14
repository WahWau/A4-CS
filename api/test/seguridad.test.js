// Pruebas de SEGURIDAD: con el código heredado, la mayoría FALLA (rojo).
// Tu trabajo es dejarlas en verde SIN romper las pruebas funcionales.
// Cada prueba indica la categoría del OWASP Top 10:2025 / API Security Top 10:2023 que protege.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { levantar, login, get, tokenOAuth, patch } = require('./helpers');

const SECRET_PRUEBAS = process.env.JWT_SECRET;

describe('controles de seguridad', () => {
  let base, cerrar, ana, admin;
  before(async () => {
    ({ base, cerrar } = await levantar());
    ana = (await login(base, 'ana', 'Ana#2026')).token;
    admin = (await login(base, 'admin', 'Admin#2026')).token;
  });
  after(() => cerrar());

  // ---------- A01 Broken Access Control / API5 BFLA ----------
  it('S01 · /api/admin/usuarios sin token → 401', async () => {
    assert.equal((await get(base, '/api/admin/usuarios')).status, 401);
  });
  it('S02 · /api/admin/usuarios con rol user → 403', async () => {
    assert.equal((await get(base, '/api/admin/usuarios', ana)).status, 403);
  });
  it('S03 · /api/admin/usuarios con rol admin → 200', async () => {
    assert.equal((await get(base, '/api/admin/usuarios', admin)).status, 200);
  });

  // ---------- A01 / API1 BOLA (IDOR) ----------
  it('S04 · ana NO puede leer la cuenta 102 de luis (403 o 404)', async () => {
    const r = await get(base, '/api/cuentas/102', ana);
    assert.ok([403, 404].includes(r.status), `respondió ${r.status}`);
  });

  // ---------- A07 Authentication Failures / A04 Cryptographic Failures ----------
  it('S05 · el token emitido expira en ≤ 1 hora', async () => {
    const p = jwt.decode(ana);
    assert.ok(p && p.exp, 'el token no tiene exp');
    assert.ok(p.exp - p.iat <= 3600, `vida del token: ${p.exp - p.iat}s`);
  });
  it('S06 · token expirado → 401', async () => {
    const vencido = jwt.sign({ sub: 2, usuario: 'ana', rol: 'user', exp: Math.floor(Date.now() / 1000) - 60 }, SECRET_PRUEBAS);
    assert.equal((await get(base, '/api/cuentas/101', vencido)).status, 401);
  });
  it('S07 · token con alg "none" → 401', async () => {
    const h = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const p = Buffer.from(JSON.stringify({ sub: 1, usuario: 'admin', rol: 'admin' })).toString('base64url');
    assert.equal((await get(base, '/api/admin/usuarios', `${h}.${p}.`)).status, 401);
  });
  it('S08 · token firmado con otra clave → 401', async () => {
    const falso = jwt.sign({ sub: 1, usuario: 'admin', rol: 'admin' }, 'clave-del-atacante', { expiresIn: '5m' });
    assert.equal((await get(base, '/api/admin/usuarios', falso)).status, 401);
  });
  it('S09 · el secreto JWT no es el valor por defecto conocido', async () => {
    const conocido = jwt.sign({ sub: 1, usuario: 'admin', rol: 'admin' }, 'secreto123', { expiresIn: '5m' });
    assert.equal((await get(base, '/api/admin/usuarios', conocido)).status, 401);
  });

  // ---------- A05 Injection (SQLi) ----------
  it("S10 · nombre=' OR '1'='1 NO devuelve todos los clientes", async () => {
    const r = await get(base, '/api/clientes?nombre=' + encodeURIComponent("' OR '1'='1"), ana);
    const body = r.status === 200 ? await r.json() : [];
    assert.ok(Array.isArray(body) && body.length === 0, `devolvió ${body.length} registros`);
  });

  // ---------- A05 Injection (XSS reflejado) + A02 Misconfiguration ----------
  it('S11 · /reportes/buscar escapa <script>', async () => {
    const r = await get(base, '/reportes/buscar?q=' + encodeURIComponent('<script>alert(1)</script>'));
    assert.doesNotMatch(await r.text(), /<script>alert\(1\)<\/script>/);
  });
  it('S12 · respuesta HTML incluye Content-Security-Policy', async () => {
    const r = await get(base, '/reportes/buscar?q=x');
    assert.ok(r.headers.get('content-security-policy'), 'falta CSP');
  });
  it('S13 · encabezados: nosniff presente y X-Powered-By ausente', async () => {
    const r = await get(base, '/api/health');
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(r.headers.get('x-powered-by'), null);
  });

  // ---------- OAuth 2.0 · permisos (scopes) ----------
  it('S16 · token OAuth sin el permiso reportes:read → 403 en /api/reportes/resumen', async () => {
    const { token } = await tokenOAuth(base, 'app-auditoria', 'Auditoria#2026');
    assert.ok(token, 'app-auditoria no obtuvo token');
    assert.equal((await get(base, '/api/reportes/resumen', token)).status, 403);
  });
  it('S17 · client_secret incorrecto → 401', async () => {
    assert.equal((await tokenOAuth(base, 'portal-reportes', 'adivinanza')).status, 401);
  });

  // ---------- A10 Mishandling of Exceptional Conditions ----------
  it('S14 · token malformado → 401 sin filtrar stack trace', async () => {
    const r = await get(base, '/api/cuentas/101', 'esto-no-es-un-jwt');
    const txt = await r.text();
    assert.equal(r.status, 401);
    assert.doesNotMatch(txt, /stack|at .*\.js/i);
  });
});

// ---------- A07 · fuerza bruta (instancia aparte para no bloquear las demás pruebas) ----------
it('S15 · 6 intentos fallidos seguidos → 429', async (t) => {
  const { base, cerrar } = await levantar();
  t.after(cerrar);
  let ultimo;
  for (let i = 0; i < 6; i++) ultimo = await login(base, 'luis', 'adivinanza' + i);
  assert.equal(ultimo.status, 429);
});

// ---------- API4:2023 · consumo de recursos sin límite (instancia aparte) ----------
it('S18 · más de 100 peticiones en un minuto → 429', async (t) => {
  const { base, cerrar } = await levantar();
  t.after(cerrar);
  let ultimo;
  for (let i = 0; i < 101; i++) ultimo = await get(base, '/api/health');
  assert.equal(ultimo.status, 429);
});

// ---------- API3:2023 · asignación masiva (instancia aparte: modifica datos) ----------
it('S19 · un cliente NO puede cambiar su propio rol desde /api/perfil', async (t) => {
  const { base, cerrar } = await levantar();
  t.after(cerrar);
  const { token } = await login(base, 'ana', 'Ana#2026');
  await patch(base, '/api/perfil', token, { correo: 'ana@ejemplo.com', rol: 'admin' });
  const otra = await login(base, 'ana', 'Ana#2026');
  const perfil = await (await get(base, '/api/perfil', otra.token)).json();
  assert.equal(perfil.rol, 'user', 'ana se convirtió en ' + perfil.rol);
});
