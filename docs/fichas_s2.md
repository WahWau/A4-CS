# Fichas de trabajo · CrediNube II: defender el perímetro · Equipo JDM

Integrantes:  A = Daniella Hernández Hernández   B = Juan Manuel Díaz Rivas   C = Mauricio Hernández Quintanar

Roles como la semana pasada (dueño y revisor por control). Cada ficha responde: **¿Qué estaba mal? · ¿A quién afectaba? · ¿Qué evidencia demuestra que lo corregiste?**
Guarda capturas y salidas en `evidencias/` con el nombre `F<fase>_<control>_antes|despues` (ejemplo `F3_perfil_antes.png`).

---

## Fase 1 · Infraestructura en la nube (Terraform)

| Control | Dueño · Revisor | ¿Qué estaba mal y dónde? (línea) | ¿Quién podía aprovecharlo? | Evidencia ANTES (Trivy) | ¿Qué agregaste? | Evidencia DESPUÉS | ¿Qué NO cubre? |
|---|---|---|---|---|---|---|---|
| 1 · Bucket S3 protegido | A · C | Las reglas y permisos del bucket no limitaban a nadie | Cualquiera con la URL (por el permiso de lectura público), líneas 28 a 36 de `main.tf`. | [Evidencia en F1_trivy_antes.txt (líneas 28 a 186)](https://github.com/WahWau/A4-CS/blob/main/evidencias/F1_trivy_antes.txt) | Se agregó un recurso para cifrado de datos, intercambio de ACL por políticas de seguridad, KMS, y bloqueo de acceso público. | [Evidencia en F1_trivy_despues.txt](https://github.com/WahWau/A4-CS/blob/main/evidencias/F1_trivy_despues.txt) | Accesos de APIs y secretos filtrados. Aún no hay auditoría adecuada, la llave KMS no cambia y no protege contra credenciales válidas. |
| 2 · Permisos mínimos IAM | A · C | La API podía leer, crear, borrar y escribir en todos los buckets S3; incluyendo respaldos. | Cualquier petición de API podía acceder a recursos no intencionados para su modificación o lectura. | [Evidencia en F1_trivy_antes.txt (líneas 324 a 343)](https://github.com/WahWau/A4-CS/blob/main/evidencias/F1_trivy_antes.txt) | Se restringieron las acciones de la API con un documento de políticas y se creó un recurso para generar llaves KMS para cifrar al escribir; también se eliminó el puerto 22 (SSH) | [Evidencia en F1_trivy_despues.txt](https://github.com/WahWau/A4-CS/blob/main/evidencias/F1_trivy_despues.txt) | Filtrado de secretos. La política no se asigna a nadie aún, los reportes se sobreescriben (PutObject), no resuelve autorización dentro de la misma app. |
| 3 · Sin llaves en el código | A · C | Se utilizaban las claves de acceso de la cuenta de AWS (con todos los recursos de CrediNube dentro) directamente en el archivo `main.tf`; se queedaron almacenadas en el historial de Git, logs y reportes. | Personas con acceso al repositorio, clones y forks. | [Evidencia en F1_secretos_antes.txt](https://github.com/WahWau/A4-CS/blob/main/evidencias/F1_secretos_antes.txt) | Se eliminaron las claves del archivo y se reemplazó el pedazo de bloque provider por un archivo override. | [Evidencia en F1_secretos_despues.txt](https://github.com/WahWau/A4-CS/blob/main/evidencias/F1_secretos_despues.txt) | Las llaves siguen en el historial de GitHub, las credenciales aún no son temporales, los .env aún pueden filtrarse. |

Resultado de `terraform plan` (sin nube): 8 recursos a crear. ¿Por qué cambió el número al agregar controles?
El número aumenta por los controles y políticas extra, los pasos que validan y revisan todo.

Hallazgo de Trivy que decidiste **aceptar** y por qué:
Hay un riesgo de seguridad al permitir el egreso a todas las IPs desde el puerto 443 (HTTPS). Se tomó 
la decisión de aceptarlo porque una API puede estar en cualquier lugar, se necesita acceso para usarla.

---

## Fase 2 · DVWA (lectura de defensas) y ZAP sobre la API

| Módulo DVWA | ¿Qué permite la versión `low`? (con tus palabras) | ¿Qué defensa agrega `impossible`? (línea del código) | ¿Dónde aplicaría esa defensa en CrediNube? |
|---|---|---|---|
| CSRF | Esta versión permite al usuario cambiar su contraseña en la database. Sin embargo, no tiene ninguna autenticación ni autorización. Sólo que la contraseña  y la confirmación sean correctas y la actualiza en la database. | Impossible revisa cosas como el token `checkToken( ... );` (línea 5), que el usuario que cambia la contraseña sea el dueño de la cuenta y también limpia la entrada para evitar código `stripslashes, escapestring` (líneas 13,27 y 14, 28).  | CrediNube es una fintech, por lo que debe proteger la información de sus usuarios. Medidas como estas evitan que terceros modifiquen las cuentas de otros. |
| File Upload | Revisa la ruta en donde se sube el archivo, revisa que haya sido subido por HTTP (al llenar el formulario se guarda en una carpeta temporal y el servidor revisa que haya llegado desde la carpeta) usando una ruta que el usuario no conoce. | Revisa el token contra CSRF (línea 5), revisa información del archivo como el tamaño (línea 10), nombre (línea 8), extensión (línea 9), cambia a un nombre aleatorio (para evitar inyección o caracteres especiales) (líneas 19 a 23), quita los metadatos y vuelve a codificar la imagen (líneas 32 a 40). | Durante cualquier subida de archivos como reportes de pacientes o incluso fotos de perfil de las cuentas. |
| Command Injection | No verifica nada, recibe el comando y según el sistema operativo lo ejecuta. Hay concatenación de parámetros, como si se escribiera el comando directo en la consola. | Valida caracter por caracter dividiendo en octetos (línea 12) y revisando que entre cada uno sólo haya un dígito (líneas 15 a 17); si es una IP válida y limpia, realiza el comando. Busca un formato de respuesta muy específico. | Credinube debe revisar y validar cada campo de input, aunque no utilice directamente la consola de comandos, se deben cuidar las APIs con la misma precisión. |

ZAP con el contrato de la API (`api/openapi.yaml`) y el token de Ana: rutas probadas ____ · alertas (alto / medio / bajo) 
- Alertas de nivel medio: CSP: Directiva Wildcard & CSP: style-src unsafe-inline
¿Qué vio ZAP con el contrato que la semana pasada no veía? ¿Encontró la asignación masiva de `/api/perfil`? ¿Por qué?
Encontró rutas que usualmente no se encuentran sólo navegando (OAuth y rutas de administrador).
No encontró la asigación masiva. ZAP no la detectó porque tomó la api y sus argumentos desde la interfaz y al ejecutarlos no hubo error. 

---

## Fase 3 · Protección de la API

Resultado inicial de `npm run resumen`: 27 en verde / 2 en rojo.

| Parte | Dueño · Revisor | ¿Qué estaba mal? (línea en app.js) | ¿A quién afectaba? | Evidencia ANTES | ¿Qué cambiaste? | Evidencia DESPUÉS | Commit |
|---|---|---|---|---|---|---|---|
| 1 · Permisos de OAuth 2.0 (S16) | C · A | [S16] La función para acceder a los reportes no validaba que el usuario tuviera permiso de lectura, todos podían leer (línea 154 a 157) | Cualquier usuario cuya información se reflejara en los reporets | [evidencias/F3_reportes_antes.png](https://github.com/WahWau/A4-CS/blob/main/evidencias/F3_reportes_antes.png) | Se creó una función (requiereScope) y se añadió como parámetro en el endpoint GET api/reportes/resumen | [evidencias/F3_reportes_despues.png](https://github.com/WahWau/A4-CS/blob/main/evidencias/F3_reportes_despues.png) | [cda9fc9](https://github.com/WahWau/A4-CS/commit/cda9fc9c4782126f29ea920d127efc611c9844e8) |
| 2 · Asignación masiva (S19) | C · A | [S19] La actualización de correo no validaba los parámetros de la solicitud, se podían modificar atributos como rol (línea 184 a 191) | A los administradores del sistema, cualquier usuario podía asignarse el rol de admin y modificar los datos. | [evidencias/F3_pefil_antes.png](https://github.com/WahWau/A4-CS/blob/main/evidencias/F3_pefil_antes.png) | Se agregó una constante de campos válidos (correo) para validar los datos de la solicitud, una validación de correo con expresión regular y una actualización parcial del objeto (sólo la columna de correo). | [evidencias/F3_perfil_despues.png](https://github.com/WahWau/A4-CS/blob/main/evidencias/F3_perfil_despues.png) | [1280cd3](https://github.com/WahWau/A4-CS/commit/1280cd30e979a679821f6c477c3a47d16fe69d0d) |

Reto de profundidad (opcional) y su evidencia:
Resultado final de `npm run resumen`: 29 / 29.

---

## Fase 4 · Secretos en el historial y pipeline de seguridad

| Paso | Dueño · Revisor | Evidencia | ¿Qué demuestra? |
|---|---|---|---|
| gitleaks ANTES | C · A | [evidencias/F4_gitleaks_antes.txt](https://github.com/WahWau/A4-CS/blob/main/evidencias/F4_gitleaks_antes.txt) | Algunos secretos fueron filtrados a lo largo de los commits. |
| Decisión: rotar, reescribir o ambos (justifica) | C · A | [.gitleaksignore](https://github.com/WahWau/A4-CS/blob/main/.gitleaksignore) | Decidimos rotar los secretos para no modificar el historial de GitHub, porque hacerlo puede romper el historial de versiones. De acuerdo con esta decisión, creamos un archivo .gitleaksignore para evitar falsos de secretos desactualizados. |
| gitleaks DESPUÉS (con `.gitleaksignore`) | C · A | [evidencias/F4_gitleaks_despues.txt](https://github.com/WahWau/A4-CS/blob/main/evidencias/F4_gitleaks_despues.txt) | Después de todas las modificaciones a los archivos, no hay secretos expuestos. |
| Primera ejecución del pipeline | B · C | [Summary del Action (Material de la práctica CrediNube II #1)](https://github.com/WahWau/A4-CS/actions/runs/43776030296) | El repositorio se creó con un pipeline incompleto y test fallidos. |
| Rama con una falla a propósito (PR en rojo) | A · B, C | [Summary del Action (test: regresa a versión inicial de api/perfiles #28)](https://github.com/WahWau/A4-CS/actions/runs/45726429352) | El pipeline se terminó en el paso 4; el test S19 (un cliente NO puede cambiar su propio rol desde /api/perfil) falló. La pipeline funciona. |
| Pipeline en verde | A, B · C | [Summary del Action (Merge pull request #1 from WahWau/prueba-pipeline #26)](https://github.com/WahWau/A4-CS/actions/runs/45724075656) | Tras corregir los archivos y pasar las pruebas, el pipeline sale en verde. Todo está bien :D |

Una línea de tu `.gitleaksignore` con su motivo:
```
#Secreto heredado
dcc59326b95665694745bd15b8eb817f685fdf68:infra/main.tf:generic-api-key:20 
```
Eliminar el secreto desactualizado en futuras revisiones.


¿Por qué las acciones se fijan por SHA y no por `@v7`? Relaciónalo con el incidente de Trivy 0.69.4 (marzo 2026).
El ataque de marzo reemplazó un commit original por uno malicioso, modificando y publicando una versión que robaba información. Para evitar descargar una imagen o utilizar un lanzamiento modificado, es mejor utilizar el valor del Hash.

---

## Fase 5 · Red segmentada (Packet Tracer)

Tabla de flujos completa (copia aquí la de `red/plan_red.md`):

| #   | Origen            | Destino              | Protocolo / puerto                                    | ¿Permitir? | ¿Por qué es necesario?                                                                                                        |
| --- | ----------------- | -------------------- | ----------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------- |
| 1   | Interna (20)      | DMZ (10)             | TCP 22 y, 80 (`PUERTOS_ADMIN` en pfSense) y 443       | Sí         | El equipo de TI administra los servidores                                                                                     |
| 2   | DMZ: Servidor-API | Interna: Servidor-BD | TCP 3306 (SQL)                                        | Sí         | La API necesita acceder  a la base de datos por su puerto para realizar operaciones CRUD.                                     |
| 3   | DMZ (10)          | Interna (20)         | Todo lo demás                                         | No         | Es peligroso que la zona desmilitarizada acceda a todos los recursos internos como la base de datos. Para eso está la API     |
| 4   | IoT (30)          | Interna (20)         | Todo                                                  | No         | Para que al ocurrir incidentes, como la cámara comprometida de la zona IoT, el atacante no pueda acceder a todos los recursos |
| 5   | IoT (30)          | DMZ: Servidor-API    | TCP 443                                               | Sí         | Los datos de IoT se almacenan a través de la API, nunca de forma directa al servidor con la DB.                               |
| 6   | Teletrabajo (VPN) | Interna: Servidor-BD | TCP 3306 (SQL)                                        | No         | Los empleados no necesitan acceder a la base de datos directamente.                                                           |
| 7   | Teletrabajo (VPN) | Interna: PC-admin    | TCP 22                                                | Sí         | Los empleados acceden                                                                                                         |
| 8   | Teletrabajo (VPN) | DMZ (10)             | Todo                                                  | No         | El túnel no llega a la DMZ porque no lo necesita.                                                                             |
| 9   | Exterior          | DMZ: Servidor-Web    | TCP 443, 80 (no simulable en Cisco Packet Tracer), 53 | Sí         | Usuarios y clientes pueden acceder al servicio web.                                                                           |

Se omitieron algunas reglas de pfSense (de net a address) que controlan acceso desde la red a servicios internos.

Explicación/traducción de los comandos de ACL de ejemplo:

```
ip access-list extended IOT-IN
```
Crea una lista de acceso extendida (controles más granulares como puertos específicos) para IOT:

```
 deny ip 192.168.30.0 0.0.0.255 192.168.20.0 0.0.0.255
```
Bloquea todas las conexiones (rango 192.168.30.0 a 192.168.30.255) IP (TCP, ICMP, UDP, etc.) desde la VLAN  IoT hacia la VLAN interna

```
 permit tcp 192.168.30.0 0.0.0.255 host 192.168.10.10 eq 443
```
Permite la comunicación TCP desde la VLAN (rango 192.168.30.0 a 192.168.30.255) IoT hacia el puerto HTTPS del host (servidor API), en este caso, sólo caso 1 IP.

```
 deny ip 192.168.30.0 0.0.0.255 192.168.10.0 0.0.0.255
```
Bloquea todas las conexiones (rango 192.168.30.0 a 192.168.30.255)  IP (TCP, ICMP, UDP, etc.) desde la VLAN IoT hacia la DMZ

```
 permit ip 192.168.30.0 0.0.0.255 any
```
Permite la comunicación desde la VLAN (rango 192.168.30.0 a 192.168.30.255) IoT a cualquier parte de los destinos aún no afectados por reglas anteriores (la prioridad va de arriba hacia abajo)

Después de la última regla hay un deny implícito para bloquear todo lo que no se evalúe con las reglas.

```
interface gi0/0.30
```
Abre la subinterfaz de la zona IoT

```
 ip access-group IOT-IN in
```
Aplica la lista de entrada (IOT-IN) a la subinterfaz, para que los paquetes enviados desde la VLAN IoT se revisen según las reglas. 

| Prueba                              | Resultado ANTES de las ACL                                                                                          | Resultado DESPUÉS                                                                                                                                 | ¿Es lo esperado? |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| Cámara-IoT → PC-Admin (ping)        | Successful [(evidencias/F5_ping_antes.png)](https://github.com/WahWau/A4-CS/blob/main/evidencias/F5_ping_antes.png) | Failed, después de ACL  [(evidencias/F5_ping_despues.png)](https://github.com/WahWau/A4-CS/blob/main/evidencias/F5_ping_despues.png)              | Sí               |
| Cámara-IoT → Servidor-API (443)     | Successful [(evidencias/F5_ping_antes.png)](https://github.com/WahWau/A4-CS/blob/main/evidencias/F5_ping_antes.png) | Successful, después de ACL  [(evidencias/F5_ping_despues.png)](https://github.com/WahWau/A4-CS/blob/main/evidencias/F5_ping_despues.png)              | Sí               |
| Servidor-Web → PC-Admin (ping)      | Successful [(evidencias/F5_ping_antes.png)](https://github.com/WahWau/A4-CS/blob/main/evidencias/F5_ping_antes.png) | Failed, después de ACL  [(evidencias/F5_ping_despues.png)](https://github.com/WahWau/A4-CS/blob/main/evidencias/F5_ping_despues.png)              | Sí               |
| PC-Admin → Servidor-API (web)       | Successful [(evidencias/F5_ping_antes.png)](https://github.com/WahWau/A4-CS/blob/main/evidencias/F5_ping_antes.png) | Successful, después de ACL  [(evidencias/F5_ping_despues.png)](https://github.com/WahWau/A4-CS/blob/main/evidencias/F5_ping_despues.png)          | Sí               |
| PC-Teletrabajo → PC-Admin (por VPN) | Successful [(evidencias/F5_ping_antes.png)](https://github.com/WahWau/A4-CS/blob/main/evidencias/F5_ping_antes.png) | Successful, después de IPsec [(evidencias/F5_ping_teletrabajo.png)](https://github.com/WahWau/A4-CS/blob/main/evidencias/F5_ping_teletrabajo.png) | Sí               |

Salida relevante de `show crypto ipsec sa` (contadores encaps/decaps):
![evidencias/F5_vpn.png](https://github.com/WahWau/A4-CS/blob/main/evidencias/F5_vpn.png)

Respuestas a las tres preguntas de la sección 5 del plan de red:
- ¿Por qué la API va en la DMZ y la base de datos en la red interna?
La API necesita una conexión a internet activa, la base de datos no. El impacto de un ataque puede mitigarse segmentando las redes y separando por nivel de confidencialidad; la API, por ejemplo, funciona a través del servicio web con roles y permisos definidos.

- ¿Qué pasaría si una cámara IoT comprometida estuviera en la misma VLAN que PC-Admin?
Un atacante podría navegar por la red hasta encontrar el recurso que busca. Separar la red ayuda a prevenir un avance horizontal por los equipos.

- ¿Qué protege la VPN que no protegen las ACL?
Los ACL pueden denegar entradas, las VPN sólo permiten y cifran los datos.

---

## Fase 6 · Perímetro: pfSense, filtrado y Snort

Reglas finales del firewall (copia tu tabla completa de `perimetro/laboratorio_virtual.md`):

| #   | Interfaz                              | Acción | Protocolo | Origen  | Destino       | Puerto      | ¿Por qué?                                        |
| --- | ------------------------------------- | ------ | --------- | ------- | ------------- | ----------- | ------------------------------------------------ |
| 1   | IOT                                   | Block  | any       | IOT net | LAN net       | any         | IoT es de baja confianza: nunca a la red interna |
| 2   | IOT                                   | Pass   | TCP       | IOT net | 192.168.10.10 | 443         | Para que IOT envíe información a un servicio.    |
| 3   | IOT                                   | Block  | any       | IOT net | DMZ net       | any         | Dispositivos IOT no deberían enviar nada a DMZ   |
| 4   | IOT                                   | Pass   | TCP/UDP   | IOT net | IOT address   | 53 (DNS)    | Que el resolver de pfSense filtre dominios       |
| 5   | DMZ                                   | Block  | any       | DMZ net | LAN net       | any         | Los atacantes no deben entrar a la red interna   |
| 6   | DMZ                                   | Pass   | TCP/UDP   | DMZ net | any           | 53, 80, 443 | Actualizaciones del servidor                     |
| 7   | LAN                                   | Pass   | TCP       | LAN net | DMZ net       | 22, 80      | Admins entran usando SSH/HTTP al servidor        |
| 8   | DMZ                                   | Pass   | TCP       | DMZ net | LAN net       | 3306(MySQL) | Servicio web usa una API para acceder a la DB    |
| 9   | DMZ                                   | Pass   | TCP       | Any     | DMZ (servidor)| 443, 80, 53 | Los clientes acceden al servicio web             |

| Prueba desde la VM atacante                                  | ANTES (regla temporal any→any) | DESPUÉS | Regla o alerta que lo explica |
| ------------------------------------------------------------ | ------------------------------ | ------- | ----------------------------- |
| `ping 192.168.10.10`                                         | 3 packets transmitted, 3 received, 0% packet loss, time 2003ms | 3 packets transmitted, 0 received, 100% packet loss, time 2036ms | Regla del firewall pfSense: Block ANY desde IOT subnets a LAN subnets |
| `nmap -sS -p 1-1000 192.168.10.10` (puertos abiertos)        | Host is up (0.022s latency). Puertos abiertos: 22/tcp - SSH, 80/tcp - HTTP | Nmap done: 1 IP address (0 hosts up) scanned in 3.02 seconds | Regla 1000001 de Snort. Se activa cuando un IOT intenta mapear LAN  |
| `nmap -sS -p 1-1000 192.168.56.10`                           | Host is up (0.0026s latency). Puertos abiertos: 53/tcp - Domain, 80/tcp - HTTP, 443/tcp - HTTPS| Nmap done: 1 IP address (0 hosts up) scanned in 3.03 seconds | Regla del firewall pfSense: Sólo permite tráfico desde dispositivos admins a pfSense |
| `curl http://192.168.10.10`                                  | N/A | \<h1>CrediNube - servidor DMZ (laboratorio) \</h1> | Regla del firewall pfSense: Cualquier cliente pueden acceder al servicio web |
| `dig login.credinube-seguro.example @192.168.30.1`           | N/A | 0.0.0.0 | Filtrado de contenido. Host Override en el firewall pfSense |
| `curl "http://192.168.10.10/?consulta=credinube-prueba-dpi"` | N/A | Devuelve lo mismo que el curl normal, pero genera una alerta | Regla  1000004 de Snort. Detecta cadena ficticia en petición HTTP |

Alertas de Snort (copia 2 o 3 líneas con hora, SID y mensaje):

2026-11-26
  22:59:09 		1 	TCP 	Potential Corporate Privacy Violation 	192.168.30.50
    56002 	192.168.10.10
    80 	1:1000004
      CrediNube - prueba DPI en contenido HTTP
      
2026-11-26
22:57:59 		2 	TCP 	Attempted Information Leak 	192.168.30.50
   	43260 	192.168.10.172
   	80 	1:1000001
     	CrediNube - posible escaneo SYN desde IoT

2026-11-26
22:57:59 		2 	TCP 	Attempted Information Leak 	192.168.30.50
   	40216 	192.168.10.172
   	443 	1:1000001
     	CrediNube - posible escaneo SYN desde IoT

Tu regla 3 de Snort (escrita por el equipo) y la prueba que la dispara:

Regla 3:
alert tcp $HOME_NET any -> 192.168.56.0/24 22 (msg:"CrediNube - intento de conexión desde IoT hacia red interna"; flags:S; classtype:attempted-recon; sid:1000003; rev:1;)

Prueba:
ssh -o ConnectTimeout=5 usuario@192.168.10.10 

**Inspección de contenido (regla 4, SID 1000004)**
- ¿Qué parte del contenido activó la alerta?

La consulta contenía una cadena que coincidía con lo que buscaba la regla 4.

- ¿Por qué una regla basada solo en IP y puerto no distingue la petición normal de la que lleva `credinube-prueba-dpi`?

Porque el firewall no puede acceder al contenido de las peticiones, sólo su destino, origen y puerto.

- Si esa comunicación viajara cifrada con HTTPS, ¿qué podría observar Snort y qué ya no? ¿Dónde tendría que inspeccionarse el contenido?
¿Por qué un IDS que solo alerta no basta? ¿Y qué riesgo tiene bloquear automáticamente?

HTTPS cifra el contenido, por lo que Snort no podría leer la cadena. La validación debería hacerse dentro del servicio web, filtrando las consultas del usuario.

---

## Fase 7 · Cierre
- Matriz de riesgos: `docs/evaluacion_riesgos.md`
- Reflexión individual: `docs/reflexion_s2.md` (una por integrante)
