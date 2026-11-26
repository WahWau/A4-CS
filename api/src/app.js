// CrediNube API · versión 2 (laboratorio, solo 127.0.0.1).
// Ya trae corregido todo lo de la semana pasada, incluidos los retos opcionales (marcados con [Sxx]).
// Lo que falta proteger en esta práctica: los PERMISOS de las aplicaciones OAuth 2.0 y el PERFIL.
// Para encenderla a mano: export JWT_SECRET="$(openssl rand -hex 32)"  y luego  npm start
const express = require('express');
const helmet = require('helmet');
const jwt = require('jsonwebtoken');
const { crearBD, verificarPassword } = require('./db');

// [S09] El secreto viene del entorno y debe ser largo; sin él, la app NO arranca (fail closed, A10).
function obtenerSecreto() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) {
    throw new Error('JWT_SECRET ausente o menor a 32 caracteres. Defínelo como variable de entorno.');
  }
  return s;
}

const JWT_OPCIONES = { algorithm: 'HS256', expiresIn: '15m', issuer: 'credinube-api', audience: 'credinube-portal' };
// Tokens de aplicaciones (OAuth 2.0): otra audiencia, para que no sirvan en las rutas de personas y viceversa.
const OAUTH_OPCIONES = { algorithm: 'HS256', expiresIn: '15m', issuer: 'credinube-api', audience: 'credinube-reportes' };

// Clientes OAuth 2.0 (client credentials). En producción: secretos con hash en un almacén, nunca en el código.
const CLIENTES_OAUTH = {
  'portal-reportes': { secret: 'Reportes#2026', scopes: ['reportes:read'] },
  'app-auditoria': { secret: 'Auditoria#2026', scopes: ['auditoria:read'] },
};
const crypto = require('node:crypto');
const igualSeguro = (a, b) => {
  const x = Buffer.from(String(a ?? '')), y = Buffer.from(String(b ?? ''));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// [S18] Límite general: 100 peticiones por minuto por IP (API4:2023). En producción: API Gateway o WAF.
function limiteGeneral({ max = 100, ventanaMs = 60 * 1000 } = {}) {
  const cuentas = new Map();
  return (req, res, next) => {
    const ahora = Date.now();
    const c = cuentas.get(req.ip);
    if (!c || ahora - c.inicio > ventanaMs) { cuentas.set(req.ip, { n: 1, inicio: ahora }); return next(); }
    c.n += 1;
    if (c.n > max) {
      res.set('Retry-After', String(Math.ceil((c.inicio + ventanaMs - ahora) / 1000)));
      return res.status(429).json({ error: 'Demasiadas peticiones' });
    }
    next();
  };
}

// [S15] Limitador simple en memoria (en producción: WAF, API Gateway o express-rate-limit con almacén compartido).
function crearLimitador({ max = 5, ventanaMs = 15 * 60 * 1000 } = {}) {
  const fallos = new Map();
  return {
    bloqueado(clave) {
      const f = fallos.get(clave);
      if (!f) return false;
      if (Date.now() - f.inicio > ventanaMs) { fallos.delete(clave); return false; }
      return f.n >= max;
    },
    fallo(clave) {
      const f = fallos.get(clave) || { n: 0, inicio: Date.now() };
      f.n += 1; fallos.set(clave, f);
    },
    exito(clave) { fallos.delete(clave); },
  };
}

// [S11] Escapado de salida para contexto HTML.
const escaparHTML = (s) => String(s).replace(/[&<>"']/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function createApp() {
  const SECRET = obtenerSecreto();
  const app = express();
  const db = crearBD();
  const limitador = crearLimitador();

  // [S12][S13] Encabezados de seguridad (CSP, nosniff, etc.) y sin X-Powered-By. A02.
  app.disable('x-powered-by');
  app.use(helmet({
    contentSecurityPolicy: { useDefaults: true, directives: { 'script-src': ["'self'"] } },
  }));
  app.use(limiteGeneral());
  app.use(express.json({ limit: '10kb' }));
  app.use(express.urlencoded({ extended: false, limit: '10kb' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

  app.post('/api/login', (req, res) => {
    const { usuario, password } = req.body || {};
    const clave = `${req.ip}|${String(usuario).toLowerCase()}`;
    if (limitador.bloqueado(clave)) {
      return res.status(429).json({ error: 'Demasiados intentos. Intenta más tarde.' });
    }
    const u = typeof usuario === 'string'
      ? db.prepare('SELECT * FROM usuarios WHERE usuario = ?').get(usuario)
      : undefined;
    if (!u || !verificarPassword(password, u.password)) {
      limitador.fallo(clave);
      // Mismo mensaje para usuario inexistente y contraseña incorrecta (evita enumeración).
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }
    limitador.exito(clave);
    // [S05] exp corta; iss/aud para que el token no sirva en otra aplicación.
    const token = jwt.sign({ sub: String(u.id), usuario: u.usuario, rol: u.rol }, SECRET, JWT_OPCIONES);
    res.json({ token });
  });

  // [S01][S06][S07][S08][S14] Verificación estricta y errores controlados → 401 genérico.
  function autenticar(req, res, next) {
    const h = req.headers.authorization || '';
    const [esquema, token] = h.split(' ');
    if (esquema !== 'Bearer' || !token) return res.status(401).json({ error: 'No autenticado' });
    try {
      req.user = jwt.verify(token, SECRET, {
        algorithms: ['HS256'], issuer: JWT_OPCIONES.issuer, audience: JWT_OPCIONES.audience,
      });
      return next();
    } catch {
      return res.status(401).json({ error: 'No autenticado' });
    }
  }

  // [S02] Autorización por rol (función), separada de la autenticación. A01 / API5 BFLA.
  const requiereRol = (rol) => (req, res, next) =>
    req.user?.rol === rol ? next() : res.status(403).json({ error: 'Prohibido' });

  // [S16] OAuth 2.0 · client credentials: el token lleva los permisos (scopes) del cliente.
  app.post('/oauth/token', (req, res) => {
    let { grant_type, client_id, client_secret } = req.body || {};
    const basic = (req.headers.authorization || '').match(/^Basic (.+)$/);
    if (basic) [client_id, client_secret] = Buffer.from(basic[1], 'base64').toString().split(':');
    if (grant_type !== 'client_credentials') return res.status(400).json({ error: 'unsupported_grant_type' });
    const cliente = CLIENTES_OAUTH[client_id];
    if (!cliente || !igualSeguro(cliente.secret, client_secret)) return res.status(401).json({ error: 'invalid_client' });
    const scope = cliente.scopes.join(' ');
    const access_token = jwt.sign({ sub: client_id, scope }, SECRET, OAUTH_OPCIONES);
    res.json({ access_token, token_type: 'Bearer', expires_in: 900, scope });
  });

  // Verifica que el token sea de una APLICACIÓN (audiencia credinube-reportes) y que no esté vencido.
  const autenticarApp = (req, res, next) => {
    const [esquema, token] = (req.headers.authorization || '').split(' ');
    if (esquema !== 'Bearer' || !token) return res.status(401).json({ error: 'No autenticado' });
    try {
      req.cliente = jwt.verify(token, SECRET, { algorithms: ['HS256'], issuer: OAUTH_OPCIONES.issuer, audience: OAUTH_OPCIONES.audience });
      return next();
    } catch {
      return res.status(401).json({ error: 'No autenticado' });
    }
  };

  // Resumen financiero para aplicaciones. Solo el portal de reportes debería poder leerlo.
  const requiereScope = (permiso) => (req, res, next) => {
  const permisos = String(req.cliente?.scope || '').split(',');   // el campo scope separa permisos con espacios
  if (!permisos.includes(permiso)) {
    return res.status(403).json({ error: 'insufficient_scope' });   // 403(Forbidden) autenticado, pero sin permiso
  }
  return next();
  };

  app.get('/api/reportes/resumen', autenticarApp, requiereScope('reportes:read'), (req, res) => {
    const r = db.prepare('SELECT COUNT(*) AS cuentas, SUM(saldo) AS saldo_total FROM cuentas').get();
    res.json({ generado_para: req.cliente.sub, ...r });
  });

  // [S04] Autorización a nivel de objeto: la cuenta debe pertenecer al usuario. A01 / API1 BOLA.
  app.get('/api/cuentas/:id', autenticar, (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) return res.status(400).json({ error: 'id inválido' });
    const c = db.prepare('SELECT id, clabe, saldo FROM cuentas WHERE id = ? AND usuario_id = ?')
      .get(id, Number(req.user.sub));
    // 404 en lugar de 403: no confirma la existencia de cuentas ajenas.
    if (!c) return res.status(404).json({ error: 'No encontrado' });
    res.json(c);
  });

  // [S10] Consulta parametrizada + validación de entrada (lista de permitidos). A05.
  app.get('/api/clientes', autenticar, (req, res) => {
    const nombre = String(req.query.nombre ?? '');
    if (nombre.length > 60 || !/^[\p{L} .'-]*$/u.test(nombre)) {
      return res.status(400).json({ error: 'nombre inválido' });
    }
    res.json(db.prepare('SELECT id, nombre, ciudad FROM clientes WHERE nombre = ?').all(nombre));
  });

  // ---------- Perfil del usuario ----------
  app.get('/api/perfil', autenticar, (req, res) => {
    res.json(db.prepare('SELECT id, usuario, rol, correo FROM usuarios WHERE id = ?').get(Number(req.user.sub)));
  });

  // La app móvil actualiza el perfil con lo que mande en el cuerpo.
 const CAMPOS_PERFIL = ['correo'];                          // lo ÚNICO que un cliente puede cambiar
app.patch('/api/perfil', autenticar, (req, res) => {
  const cuerpo = req.body && typeof req.body === 'object' ? req.body : {};
 // const extra = Object.keys(cuerpo).filter((k) => !CAMPOS_PERFIL.includes(k));
  //if (extra.length) return res.status(400).json({ error: 'Campos no permitidos', campos: extra }); // Bad Request

  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  const correoLimpio = cuerpo.correo.trim().toLowerCase();
  if (!emailRegex.test(correoLimpio)) {
    return res.status(400).json({ error: 'Formato de correo inválido' });
  }
  // Valida el formato del correo antes de guardarlo (investiga una expresión regular razonable)

  // UPDATE que solo toca la columna permitida
  db.prepare('UPDATE usuarios SET usuario = ?, rol = ?, correo = ? WHERE id = ?').run(correoLimpio, Number(req.user.sub));
  res.json(db.prepare('SELECT id, usuario, rol, correo FROM usuarios WHERE id = ?').get(Number(req.user.sub)));
});

  app.get('/api/admin/usuarios', autenticar, requiereRol('admin'), (req, res) => {
    // Nunca devolver hashes de contraseña (API3 Broken Object Property Level Authorization).
    res.json(db.prepare('SELECT id, usuario, rol FROM usuarios').all());
  });

  app.get('/reportes/buscar', (req, res) => {
    const q = escaparHTML(req.query.q ?? '');
    res.type('html').send(`<!doctype html><html lang="es"><body>
      <h1>Reportes CrediNube</h1>
      <p>Resultados para: ${q}</p>
    </body></html>`);
  });

  // [S14] A10: el cliente recibe un mensaje genérico; el detalle va al log del servidor.
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(`[${new Date().toISOString()}] ${req.method} ${req.path}:`, err.message);
    res.status(500).json({ error: 'Error interno' });
  });

  return app;
}

module.exports = { createApp };
