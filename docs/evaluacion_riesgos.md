# Fase 7 · Evaluación de riesgos de CrediNube · Equipo JDM

## 1. Escalas (úsalas igual en todas las filas)

**Probabilidad (P)**
| Valor | Nivel | Significa |
|---|---|---|
| 1 | Rara | Casi imposible en un año |
| 2 | Improbable | Podría pasar, sin antecedentes |
| 3 | Posible | Ya pasó en empresas parecidas |
| 4 | Probable | Hay una vulnerabilidad conocida y fácil de explotar |
| 5 | Casi segura | Ya se está explotando o no requiere habilidad |

**Impacto (I)**
| Valor | Nivel | Significa para CrediNube |
|---|---|---|
| 1 | Insignificante | Sin datos expuestos ni servicio afectado |
| 2 | Menor | Molestia interna, se corrige en horas |
| 3 | Moderado | Datos de pocos clientes o servicio caído unas horas |
| 4 | Mayor | Datos de muchos clientes, multa o pérdida de dinero |
| 5 | Catastrófico | Fraude masivo, pérdida de licencia, cierre |

**Nivel de riesgo = P × I** → 1–4 Bajo · 5–9 Medio · 10–16 Alto · 20–25 Crítico

## 2. Registro de riesgos

| ID | Riesgo (amenaza + vulnerabilidad + activo) | Fase | P | I | P×I | Nivel | Mitigación aplicada o propuesta | Tipo de control* | P' | I' | Residual | Evidencia |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R1 | Un atacante lee los respaldos de clientes porque el bucket S3 era público (permiso de lectura público, sin cifrado) | Nube | 5 | 4 | 20 | Crítico | **Aplicada:** bloqueo de acceso público, cifrado con KMS y cambio de ACL por políticas. **Propuesta:** activar auditoría (CloudTrail / logs de acceso) y rotación de la llave KMS | Preventivo (auditoría: Detectivo) | 2 | 4 | 8 (Medio) | `F1_trivy_antes.txt` (líneas 28 a 186) / `F1_trivy_despues.txt` |
| R2 | Cualquiera con acceso al repositorio, clones o forks obtiene las llaves de la cuenta AWS, que quedaron en `main.tf` y en el historial de Git, y controla todos los recursos de CrediNube. **Hallazgo NO corregido:** las llaves siguen en el historial | Pipeline | 4 | 5 | 20 | Crítico | **Aplicada:** se quitaron las llaves del archivo (archivo override). **Propuesta:** rotar las llaves, reescribir el historial (git filter-repo), gitleaks en el pipeline y credenciales temporales (roles IAM) | Preventivo (gitleaks: Detectivo) | 1 | 5 | 5 (Medio) | `F1_secretos_antes.txt` / `F1_secretos_despues.txt`; gitleaks (Fase 4) |
| R3 | Un usuario cualquiera se asigna el rol de admin mediante asignación masiva en `/api/perfil` (la API no valida los campos recibidos) | API | 5 | 5 | 25 | Crítico | **Aplicada:** lista de campos permitidos (solo correo), validación con regex y actualización parcial | Preventivo | 1 | 5 | 5 (Medio) | `F3_pefil_antes.png` / `F3_perfil_despues.png`; commit 1280cd3 |
| R4 | Cualquier usuario autenticado lee `GET /api/reportes/resumen` con información de clientes porque no se validaba el permiso (scope) de lectura de OAuth 2.0 | API | 4 | 4 | 16 | Alto | **Aplicada:** función `requiereScope` en el endpoint. **Propuesta:** pruebas de autorización en el pipeline para todas las rutas | Preventivo | 2 | 4 | 8 (Medio) | `F3_reportes_antes.png` / `F3_reportes_despues.png`; commit cda9fc9 |
| R5 | Un atacante inyecta scripts (XSS) en la aplicación web porque la CSP permite comodín y `style-src 'unsafe-inline'`. **Hallazgo NO corregido** (alertas medias de ZAP) | Aplicación web | 3 | 3 | 9 | Medio | **Propuesta:** CSP estricta sin comodines, usando nonces/hashes en lugar de `unsafe-inline`; mover estilos a archivos externos | Preventivo | 2 | 3 | 6 (Medio) | Alertas de ZAP: "CSP: Directiva Wildcard" y "CSP: style-src unsafe-inline" |
| R6 | Un dispositivo comprometido de la red (por ejemplo, la Cámara-IoT) llega a equipos internos como PC-Admin porque la red no estaba segmentada | Red | 3 | 4 | 12 | Alto | **Aplicada:** segmentación por zonas, ACL entre segmentos y VPN para teletrabajo | Preventivo | 1 | 4 | 4 (Bajo) | Pruebas ANTES/DESPUÉS de ACL y `show crypto ipsec sa` (Fase 5) |
| R7 | Tráfico malicioso (escaneos, contenido malicioso en peticiones web) llega al servidor sin ser detectado; con HTTPS, Snort no ve el contenido | Perímetro | 3 | 4 | 12 | Alto | **Aplicada:** reglas de pfSense con política de denegar por defecto y Snort (regla 4, SID 1000004). **Propuesta:** inspección del contenido en un punto donde el tráfico ya esté descifrado (proxy inverso / WAF) y pasar Snort a modo IPS con ajuste previo | Detectivo (Snort como IDS); Preventivo (reglas del firewall) | 2 | 4 | 8 (Medio) | Pruebas con nmap/curl y alertas de Snort (Fase 6) |
| R8 | Un atacante usa el egreso abierto al puerto 443 hacia cualquier IP para exfiltrar datos o comunicarse con un servidor de control. **Riesgo ACEPTADO** porque la API necesita salir a Internet | Nube / Red | 2 | 3 | 6 | Medio | **Propuesta:** limitar destinos (endpoints de VPC o lista de dominios permitidos) y activar VPC Flow Logs para monitorear | Detectivo | 2 | 2 | 4 (Bajo) | Hallazgo aceptado de Trivy (Fase 1) |

\* Tipo de control: **Preventivo** (evita), **Detectivo** (avisa), **Correctivo** (recupera). Snort en modo IDS solo alerta, por lo que es **Detectivo**; si se configura en modo IPS (bloquea), también actúa como Preventivo.

## 3. Matriz 5 × 5

Cada celda muestra su nivel y los IDs: inherente (R1) y residual con prima (R1').

| P \ I | 1 Insignificante | 2 Menor | 3 Moderado | 4 Mayor | 5 Catastrófico |
|---|---|---|---|---|---|
| **5 Casi segura** | 🟨 5 | 🟧 10 | 🟧 15 | 🟥 20 · **R1** | 🟥 25 · **R3** |
| **4 Probable** | 🟩 4 | 🟨 8 | 🟧 12 | 🟧 16 · **R4** | 🟥 20 · **R2** |
| **3 Posible** | 🟩 3 | 🟨 6 | 🟨 9 · **R5** | 🟧 12 · **R6, R7** | 🟧 15 |
| **2 Improbable** | 🟩 2 | 🟩 4 · **R8'** | 🟨 6 · **R8, R5'** | 🟨 8 · **R1', R4', R7'** | 🟧 10 |
| **1 Rara** | 🟩 1 | 🟩 2 | 🟩 3 | 🟩 4 · **R6'** | 🟨 5 · **R2', R3'** |

## 4. Plan de acción (los 3 riesgos residuales más altos)

| ID | ¿Por qué sigue siendo alto? | Siguiente acción | Responsable (rol en CrediNube) | Plazo |
|---|---|---|---|---|
| R1' (8) | La llave KMS no se rota, no hay auditoría de accesos y el cifrado no protege contra credenciales válidas robadas | Activar CloudTrail y logs de acceso al bucket, rotación automática de la llave KMS y credenciales temporales con MFA | Ingeniero de nube / DevOps | 30 días |
| R4' (8) | Se corrigió una ruta, pero otras rutas de la API pueden tener el mismo problema de autorización; el rol sigue validándose solo en la app | Revisar todas las rutas con el contrato OpenAPI, agregar pruebas automáticas de scopes y roles en el pipeline | Desarrollador de la API / AppSec | 30 días |
| R7' (8) | Snort solo alerta (IDS) y no ve contenido cifrado con HTTPS; bloquear automáticamente puede causar falsos positivos que tiren el servicio | Poner un WAF o proxy inverso que descifre TLS, ajustar las reglas de Snort y pasar a IPS por etapas | Analista de seguridad de red (SOC) | 60 días |

## 5. Para la presentación (5 minutos por equipo)
1. **Riesgo más grave:** asignación masiva en `/api/perfil` (R3, 25): cualquier usuario podía volverse admin. Se demostró con el ANTES/DESPUÉS en `F3_pefil_antes.png` y `F3_perfil_despues.png`, y con `npm run resumen` pasando de 27/29 a 29/29. (También la fuga de llaves AWS, R2, por su alcance.)
2. **Mitigación que bajó el riesgo:** bucket S3 (R1) de 20 (Crítico) a 8 (Medio), con `F1_trivy_antes.txt` y `F1_trivy_despues.txt`.
3. **Riesgo que no se pudo eliminar:** las llaves en el historial de Git (R2). LAS LLAVES DE ACCESO SE CMBIAON POR LLAVES NUEVAS AINEDO INUTILIZABLES LAS LLAVES DEL GITHUB 
