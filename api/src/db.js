// CrediNube · BD de laboratorio — SOLUCIÓN DE REFERENCIA (docente).
// Cambio clave: contraseñas almacenadas como hash scrypt con sal por usuario (A04 / A07).
const { DatabaseSync } = require('node:sqlite');
const crypto = require('node:crypto');

function hashPassword(plano) {
  const sal = crypto.randomBytes(16);
  const hash = crypto.scryptSync(plano, sal, 64);
  return `scrypt$${sal.toString('hex')}$${hash.toString('hex')}`;
}

function verificarPassword(plano, guardado) {
  const [alg, salHex, hashHex] = String(guardado).split('$');
  if (alg !== 'scrypt') return false;
  const esperado = Buffer.from(hashHex, 'hex');
  const calculado = crypto.scryptSync(String(plano ?? ''), Buffer.from(salHex, 'hex'), esperado.length);
  return crypto.timingSafeEqual(esperado, calculado);
}

function crearBD() {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE usuarios (id INTEGER PRIMARY KEY, usuario TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL, rol TEXT NOT NULL CHECK (rol IN ('user','admin')), correo TEXT);
    CREATE TABLE cuentas (id INTEGER PRIMARY KEY, usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
      clabe TEXT NOT NULL, saldo REAL NOT NULL);
    CREATE TABLE clientes (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, ciudad TEXT NOT NULL);
  `);
  const insU = db.prepare('INSERT INTO usuarios (id, usuario, password, rol) VALUES (?, ?, ?, ?)');
  insU.run(1, 'admin', hashPassword('Admin#2026'), 'admin');
  insU.run(2, 'ana',   hashPassword('Ana#2026'),   'user');
  insU.run(3, 'luis',  hashPassword('Luis#2026'),  'user');

  const insC = db.prepare('INSERT INTO cuentas (id, usuario_id, clabe, saldo) VALUES (?, ?, ?, ?)');
  insC.run(101, 2, '000000000000000101', 15200.5);
  insC.run(102, 3, '000000000000000102', 98000.0);

  const insCl = db.prepare('INSERT INTO clientes (nombre, ciudad) VALUES (?, ?)');
  [['Ana Ficticia', 'Monterrey'], ['Luis Ejemplo', 'Puebla'],
   ['Marta Prueba', 'Mérida'], ['Jorge Demo', 'Tlaxcala']].forEach(r => insCl.run(...r));
  return db;
}

module.exports = { crearBD, verificarPassword };
