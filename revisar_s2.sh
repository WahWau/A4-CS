#!/usr/bin/env bash
# Estado de la práctica CrediNube II. Te dice qué falta; NO sustituye tus fichas ni tu evidencia.
# Uso (desde la carpeta credinube-s2; en Windows con Git Bash):  ./revisar_s2.sh
set -u
cd "$(dirname "$0")"
ok()  { echo "  ✔ $1"; }
mal() { echo "  ✖ $1"; [ -n "${2:-}" ] && echo "      → $2"; }
evid() { ls evidencias/ 2>/dev/null | grep -qi "^$1" ; }

echo; echo "== Fase 0 · Escenario IA =="
if grep -q "Herramienta y fecha:\*\* ____" docs/escenario_ia.md; then mal "docs/escenario_ia.md sin completar"; else ok "Escenario IA registrado"; fi

echo; echo "== Fase 1 · Nube (Terraform + Trivy) =="
if command -v trivy >/dev/null 2>&1; then
  INFRA=$(trivy config --quiet infra/ 2>/dev/null)
  SECRETOS=$(trivy fs --quiet --scanners secret infra/ 2>/dev/null)
  if echo "$INFRA" | grep -qE "AWS-0092|AWS-0086|AWS-0087|AWS-0091|AWS-0093|AWS-0132"; then
    mal "Control 1 · Bucket S3 protegido" "Trivy aún reporta acceso público o falta de cifrado con llave propia"; else ok "Control 1 · Bucket S3 protegido"; fi
  if echo "$INFRA" | grep -q "AWS-0345"; then
    mal "Control 2 · Permisos mínimos IAM" "La política sigue permitiendo s3:* (AWS-0345)"; else ok "Control 2 · Permisos mínimos IAM"; fi
  if echo "$SECRETOS" | grep -q "CRITICAL: [1-9]" || grep -qE '^\s*(access_key|secret_key)\s*=' infra/main.tf; then
    mal "Control 3 · Sin llaves de AWS en el código" "Todavía hay access_key o secret_key en infra/main.tf"; else ok "Control 3 · Sin llaves de AWS en el código"; fi
else mal "Trivy no está instalado" "Revisa el manual de instalación"; fi

echo; echo "== Fase 2 · DVWA y ZAP sobre la API =="
if evid F2_; then ok "Hay evidencias F2_ en evidencias/"; else mal "Sin evidencias F2_ (código low/impossible de DVWA y reportes de ZAP)"; fi

echo; echo "== Fase 3 · Protección de la API =="
if [ -d api/node_modules ]; then (cd api && npm run --silent resumen)
else mal "Faltan dependencias de la API" "Ejecuta: cd api && npm install"; fi
echo; echo "== Fase 4 · Secretos y pipeline =="
if command -v gitleaks >/dev/null 2>&1; then
  if gitleaks git --redact --no-banner . >/dev/null 2>&1; then ok "gitleaks: sin secretos pendientes en el historial"
  else mal "gitleaks encuentra secretos en el historial" "Rota y documenta cada uno en .gitleaksignore (pista 4, parte A)"; fi
else mal "gitleaks no está instalado" "Revisa el manual de instalación"; fi

if grep -q -- "--severity ____" .github/workflows/seguridad.yml; then mal "El pipeline aún tiene el hueco ____ en la revisión de Terraform"; else ok "Pipeline completo (.github/workflows/seguridad.yml)"; fi
if git remote -v 2>/dev/null | grep -q github.com; then ok "El repositorio tiene un remoto en GitHub"; else mal "Sin remoto en GitHub" "Fase 4, paso 1: crea el repositorio privado y haz git push"; fi
if evid F4_; then ok "Hay evidencias F4_ (ejecuciones del pipeline)"; else mal "Sin evidencias F4_ (pipeline en rojo, rama con falla y pipeline en verde)"; fi

echo; echo "== Fase 5 · Red (Packet Tracer) =="
if ls red/*.pkt >/dev/null 2>&1; then ok "Archivo .pkt guardado en red/"; else mal "No hay archivo .pkt en red/" "Guarda tu topología como red/credinube_red.pkt"; fi
if evid F5_; then ok "Hay evidencias F5_"; else mal "Sin evidencias F5_ (pings antes/después, show crypto ipsec sa)"; fi

echo; echo "== Fase 6 · Perímetro (pfSense + Snort + nmap) =="
if grep -q "____" perimetro/snort_custom.rules; then mal "perimetro/snort_custom.rules aún tiene huecos ____"; else ok "Reglas de Snort completas"; fi
if grep -v "^\s*#" perimetro/snort_custom.rules | grep -q "sid:1000003"; then ok "Regla 3 del equipo escrita"; else mal "Falta tu regla 3 de Snort (sid:1000003)"; fi
if grep -v "^\s*#" perimetro/snort_custom.rules | grep "sid:1000004" | grep -vq "____"; then ok "Regla 4 de inspección de contenido (DPI)"; else mal "Falta la regla 4 de DPI (sid:1000004)"; fi
if evid F6_; then ok "Hay evidencias F6_"; else mal "Sin evidencias F6_ (nmap antes/después, log del firewall, alertas)"; fi

echo; echo "== Fase 7 · Riesgos y reflexión =="
FILAS=$(grep -cE '^\| R[0-9]+ \| [^|]{5,}' docs/evaluacion_riesgos.md)
if [ "$FILAS" -ge 6 ]; then ok "Registro de riesgos con $FILAS filas"; else mal "Registro de riesgos: $FILAS de 6 filas con descripción"; fi

echo; echo "Recuerda: la pregunta de evaluación es ¿qué estaba mal, a quién afectaba y qué evidencia demuestra que lo corregiste?"
