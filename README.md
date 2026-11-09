# CrediNube II · Defender el perímetro (kit del alumno)

Laboratorio **ficticio y local**. Todo corre en tu computadora (127.0.0.1) o en redes virtuales aisladas.
Nunca escanees ni pruebes equipos o sitios que no sean de este laboratorio.

Este kit **ya es un repositorio de Git** con el historial que dejó el proveedor. No ejecutes `git init`:
revisa el historial con `git log --oneline` y haz tus commits encima.

## Qué hay en cada carpeta

| Carpeta / archivo | Fase | Para qué sirve |
|---|---|---|
| `docs/escenario_ia.md` | 0 | La IA frente a lo que tú ya sabes, y un prompt mejor |
| `infra/` + `pistas/1_*`, `pistas/2_*` | 1 | Terraform de CrediNube con 3 controles de nube |
| `dvwa/compose.yml` | 2 | DVWA para comparar el código inseguro con el seguro |
| `api/openapi.yaml` | 2 | Contrato de la API para que ZAP la pruebe completa |
| `api/` + `pistas/3_api_proteccion.md` | 3 | API: permisos de OAuth 2.0 y asignación masiva |
| `herramientas/` | 3 | Colección para Bruno/Postman |
| `pistas/4_secretos_y_pipeline.md` + `.github/workflows/seguridad.yml` | 4 | Secreto en el historial de Git y pipeline de seguridad |
| `red/plan_red.md` | 5 | VLAN, ACL y VPN IPsec en Packet Tracer |
| `perimetro/` | 6 | Laboratorio pfSense + Snort + nmap |
| `docs/fichas_s2.md` | 1–6 | Fichas del equipo |
| `docs/evaluacion_riesgos.md` | 7 | Registro de riesgos y matriz 5×5 |
| `docs/reflexion_s2.md` | 7 | Reflexión individual |
| `evidencias/` | todas | `F<fase>_<control>_antes|despues` |
| `comprobar_entorno.sh` | antes | Comprueba que tu computadora está lista antes de la primera sesión |
| `revisar_s2.sh` | todas | Te dice qué falta en cada fase |

## Comandos frecuentes (Git Bash en Windows o Terminal en Mac)

```bash
./comprobar_entorno.sh                      # ¿está lista mi computadora? (antes de empezar)
./revisar_s2.sh                            # estado general
git log --oneline                          # historial (incluye el del proveedor)
cd infra && terraform init && terraform validate && cd ..
trivy config infra/                        # hallazgos de nube
cd dvwa && podman compose up -d && cd ..   # DVWA en http://127.0.0.1:4280 (admin / password)
cd api && npm install && npm run resumen   # estado de la API (29 pruebas, 2 en rojo al inicio)
export JWT_SECRET="$(openssl rand -hex 32)"; cd api && npm start   # API en http://127.0.0.1:3000
gitleaks git --redact -v .                 # secretos en TODO el historial
```

Al terminar cada sesión: `podman compose down` en `dvwa/`, detén la API (Ctrl+C) y apaga las VM.
Si usaste AWS: `terraform destroy` y **End Lab**.
