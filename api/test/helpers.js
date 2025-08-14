// Utilidades de prueba: levanta la API en un puerto libre de 127.0.0.1.
process.env.JWT_SECRET = process.env.JWT_SECRET || 'clave-solo-para-pruebas-automatizadas-0123456789abcdef';

const { createApp } = require('../src/app');

async function levantar() {
  const app = createApp();
  const server = await new Promise(r => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  return { base, cerrar: () => new Promise(r => server.close(r)) };
}

async function login(base, usuario, password) {
  const r = await fetch(`${base}/api/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ usuario, password }),
  });
  const body = await r.json().catch(() => ({}));
  return { status: r.status, token: body.token };
}

function get(base, ruta, token) {
  const headers = token ? { authorization: `Bearer ${token}` } : {};
  return fetch(base + ruta, { headers });
}

async function tokenOAuth(base, client_id, client_secret) {
  const r = await fetch(`${base}/oauth/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id, client_secret }),
  });
  const body = await r.json().catch(() => ({}));
  return { status: r.status, token: body.access_token, body };
}

function patch(base, ruta, token, cuerpo) {
  return fetch(base + ruta, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(cuerpo),
  });
}

module.exports = { levantar, login, get, tokenOAuth, patch };
