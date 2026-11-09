#!/usr/bin/env bash
# Comprueba que tu computadora está lista ANTES de la primera sesión. No modifica nada.
# Uso (desde la carpeta credinube-s2; en Windows con Git Bash):  ./comprobar_entorno.sh
set -u
cd "$(dirname "$0")"
OK=0; FALTA=0
ok()  { echo "  ✔ $1"; OK=$((OK+1)); }
mal() { echo "  ✖ $1"; [ -n "${2:-}" ] && echo "      → $2"; FALTA=$((FALTA+1)); }
ver() { if command -v "$1" >/dev/null 2>&1; then ok "$2: $($3 2>/dev/null | head -1)"; else mal "$2 no encontrado" "Manual de instalación, sección $4"; fi; }

echo; echo "== Herramientas (todas las computadoras) =="
ver git        "Git"        "git --version"        "5.1"
ver node       "Node.js"    "node --version"       "5.1"
ver terraform  "Terraform"  "terraform version"    "5.1"
ver trivy      "Trivy"      "trivy --version"      "5.1"
ver podman     "Podman"     "podman --version"     "5.1"
ver gitleaks   "gitleaks"   "gitleaks version"     "5.5"
ver gh         "GitHub CLI" "gh --version"         "5.5"
if command -v trivy >/dev/null 2>&1 && trivy --version 2>/dev/null | grep -qE "0\.69\.[456]"; then
  mal "Trivy en versión comprometida (0.69.4–0.69.6)" "Actualízala YA a 0.72.0 o posterior"; fi

echo; echo "== Servicios y cuentas =="
if podman info >/dev/null 2>&1; then ok "La máquina de Podman está encendida"; else mal "Podman no responde" "Windows: Podman Desktop → Start · Mac: podman machine start"; fi
if podman image exists ghcr.io/digininja/dvwa:latest 2>/dev/null; then ok "Imagen de DVWA descargada"; else mal "Imagen de DVWA sin descargar" "cd dvwa && podman compose pull"; fi
if gh auth status >/dev/null 2>&1; then ok "Sesión de GitHub iniciada"; else mal "Sin sesión en GitHub" "gh auth login (sección 5.5)"; fi
if [ "$(git log --oneline 2>/dev/null | wc -l | tr -d ' ')" -ge 3 ]; then ok "El kit trae su historial de Git"; else mal "El kit no trae el historial (.git)" "Descomprime de nuevo con el Explorador o con Finder"; fi
if [ -d api/node_modules ]; then
  R=$(cd api && npm run --silent resumen 2>/dev/null | grep "^Total")
  case "$R" in *"0 funcionales"*) ok "API lista · $R";; *) mal "La API no pasa sus pruebas funcionales" "cd api && rm -rf node_modules && npm install";; esac
else mal "Faltan las dependencias de la API" "cd api && npm install"; fi

echo; echo "== Laboratorio virtual (solo en la computadora que lo aloja) =="
VBM=$(command -v VBoxManage 2>/dev/null || ls "/c/Program Files/Oracle/VirtualBox/VBoxManage.exe" 2>/dev/null || ls /Applications/VirtualBox.app/Contents/MacOS/VBoxManage 2>/dev/null || true)
if [ -z "$VBM" ]; then
  echo "  – VirtualBox no está en esta computadora (normal si el laboratorio vive en la de un compañero)."
else
  VMS=$("$VBM" list vms 2>/dev/null)
  for vm in pfSense servidor atacante; do
    if echo "$VMS" | grep -q "\"$vm\""; then
      if "$VBM" snapshot "$vm" list 2>/dev/null | grep -q "lab-listo"; then ok "VM $vm con instantánea lab-listo"
      else mal "VM $vm sin la instantánea lab-listo" "Manual, sección 6.9"; fi
    else mal "No existe la VM $vm" "Manual, sección 6"; fi
  done
fi

echo; echo "Verifica a mano: Bruno abre e importó la colección · Packet Tracer abre con tu cuenta (manual, 5.4 y 5.6)."
echo "Resultado: $OK listas · $FALTA pendientes."
[ "$FALTA" -eq 0 ] && echo "¡Listo para la primera sesión!" || echo "Resuelve lo pendiente ANTES de la primera sesión; si algo no se resuelve, avisa a tu docente."
