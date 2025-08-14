// Pruebas FUNCIONALES: deben pasar SIEMPRE (antes y después de tus correcciones).
// Si una corrección de seguridad rompe alguna de estas, la corrección está incompleta.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { levantar, login, get, tokenOAuth, patch } = require('./helpers');

describe('funcionalidad que el negocio necesita', () => {
  let base, cerrar;
  before(async () => ({ base, cerrar } = await levantar()));
  after(() => cerrar());

  it('health responde 200 sin token', async () => {
    assert.equal((await get(base, '/api/health')).status, 200);
  });

  it('login válido entrega un token', async () => {
    const { status, token } = await login(base, 'ana', 'Ana#2026');
    assert.equal(status, 200);
    assert.ok(token);
  });

  it('login inválido responde 401', async () => {
    assert.equal((await login(base, 'ana', 'incorrecta')).status, 401);
  });

  it('ana puede consultar SU cuenta (101)', async () => {
    const { token } = await login(base, 'ana', 'Ana#2026');
    const r = await get(base, '/api/cuentas/101', token);
    assert.equal(r.status, 200);
    assert.equal((await r.json()).id, 101);
  });

  it('búsqueda legítima de cliente devuelve 1 resultado', async () => {
    const { token } = await login(base, 'ana', 'Ana#2026');
    const r = await get(base, '/api/clientes?nombre=' + encodeURIComponent('Ana Ficticia'), token);
    assert.equal(r.status, 200);
    assert.equal((await r.json()).length, 1);
  });

  it('admin puede listar usuarios', async () => {
    const { token } = await login(base, 'admin', 'Admin#2026');
    assert.equal((await get(base, '/api/admin/usuarios', token)).status, 200);
  });

  it('la aplicación portal-reportes obtiene un token OAuth 2.0', async () => {
    const r = await tokenOAuth(base, 'portal-reportes', 'Reportes#2026');
    assert.equal(r.status, 200);
    assert.ok(r.token);
    assert.equal(r.body.token_type, 'Bearer');
  });

  it('portal-reportes (permiso reportes:read) lee el resumen', async () => {
    const { token } = await tokenOAuth(base, 'portal-reportes', 'Reportes#2026');
    const r = await get(base, '/api/reportes/resumen', token);
    assert.equal(r.status, 200);
    assert.equal((await r.json()).cuentas, 2);
  });

  it('luis actualiza el correo de SU perfil', async () => {
    const { token } = await login(base, 'luis', 'Luis#2026');
    const r = await patch(base, '/api/perfil', token, { correo: 'luis@ejemplo.com' });
    assert.equal(r.status, 200);
    assert.equal((await (await get(base, '/api/perfil', token)).json()).correo, 'luis@ejemplo.com');
  });

  it('el reporte HTML muestra el término buscado (texto normal)', async () => {
    const r = await get(base, '/reportes/buscar?q=enero');
    assert.equal(r.status, 200);
    assert.match(await r.text(), /enero/);
  });
});
