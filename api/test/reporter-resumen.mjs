// Reporte corto y legible de las pruebas: una línea por prueba y un resumen final.
// Se usa con:  npm run resumen
// Partes de la protección de la API (CrediNube II). Las demás pruebas ya vienen corregidas.
const CONTROL = {
  S16: 'parte 1 · permisos de OAuth 2.0',
  S19: 'parte 2 · asignación masiva',
};

export default async function* resumen(source) {
  let ok = 0, mal = 0, malSeg = 0, malFun = 0, malObl = 0;
  yield '\nResultado de las pruebas de CrediNube\n\n';
  for await (const ev of source) {
    if (ev.type !== 'test:pass' && ev.type !== 'test:fail') continue;
    const d = ev.data;
    if (d.details?.type === 'suite') continue;
    const id = (d.name.match(/^S\d\d/) || [])[0];
    if (ev.type === 'test:pass') { ok++; yield `  ✔ ${d.name}\n`; continue; }
    mal++;
    if (id) malSeg++; else malFun++;
    if (id && CONTROL[id]) malObl++;
    const err = d.details?.error?.cause ?? d.details?.error;
    let msg = String(err?.message ?? '').split('\n').map(s => s.trim()).filter(Boolean)[0] ?? '';
    if (err && err.operator === 'strictEqual') msg = `respondió ${JSON.stringify(err.actual)}, se esperaba ${JSON.stringify(err.expected)}`;
    if (msg.length > 90) msg = msg.slice(0, 87) + '...';
    const cuando = !id ? '  [¡FUNCIONAL! revisa tu última corrección]' : CONTROL[id] ? `  [${CONTROL[id]}]` : '  [¡ya estaba corregida! revisa tu último cambio]';
    yield `  ✖ ${d.name}${cuando}\n      → ${msg}\n`;
  }
  yield `\nTotal: ${ok} en verde · ${mal} en rojo (${malSeg} de seguridad, ${malFun} funcionales)\n`;
  if (malFun > 0) {
    yield 'ATENCIÓN: una prueba FUNCIONAL está en rojo. Una corrección de seguridad rompió algo que el negocio necesita.\n';
  } else if (malObl > 0) {
    yield `Faltan ${malObl} prueba(s) de la protección de la API (partes 1 y 2).\n`;
  } else if (malSeg > 0) {
    yield 'ATENCIÓN: una prueba que ya estaba corregida volvió a rojo. Revisa tu último cambio.\n';
  } else {
    yield `¡Todas en verde! La API pasa sus ${ok} pruebas.\n`;
  }
}
