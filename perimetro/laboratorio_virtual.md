# Laboratorio virtual del perímetro (pfSense + Snort + nmap)

Todo ocurre **dentro de VirtualBox, en redes internas aisladas**. Ningún escaneo sale de tu computadora.
Si en algún momento dudas a qué dirección apunta un comando, detente y pregunta.

## 1. Las tres máquinas virtuales

| VM                              | Sistema             | RAM  | Adaptadores de red (VirtualBox)                                                               | Dirección                                                              |
| ------------------------------- | ------------------- | ---- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| **pfSense** (firewall)          | pfSense CE 2.9      | 1 GB | 1: NAT (WAN) · 2: Host-only (LAN) · 3: Red interna `dmz` (OPT1) · 4: Red interna `iot` (OPT2) | WAN por DHCP · LAN 192.168.56.10 · DMZ 192.168.10.1 · IoT 192.168.30.1 |
| **servidor** (DMZ)              | Ubuntu Server 24.04 | 1 GB | 1: Red interna `dmz`                                                                          | 192.168.10.10                                                          |
| **atacante** (IoT comprometido) | Ubuntu Server 24.04 | 1 GB | 1: Red interna `iot`                                                                          | 192.168.30.50                                                          |

Tu computadora (anfitrión) está en la LAN: 192.168.56.1. Desde ahí abres el panel de pfSense: `https://192.168.56.10`.
La **red interna** de CrediNube la representan tu computadora y la dirección LAN de pfSense (192.168.56.10).

Para que tu computadora llegue a la DMZ necesita saber que el camino es pfSense (una vez por sesión; se borra al reiniciar):
- Windows (PowerShell **como administrador**): `route add 192.168.10.0 mask 255.255.255.0 192.168.56.10`
- Mac: `sudo route -n add 192.168.10.0/24 192.168.56.10`

```
   Internet ── NAT ── [ pfSense ] ── LAN 192.168.56.0/24 ── tu computadora (.1) = red "Interna"
                       │       │
                 DMZ   │       │  IoT
          192.168.10.0/24    192.168.30.0/24
              servidor .10      atacante .50
```

> El manual de instalación explica cómo crear estas VM. Esta guía empieza cuando ya las tienes encendidas.

## 2. Comprobación ANTES (sin reglas)

pfSense crea por defecto una regla "permitir todo" solo en la LAN. En OPT1/OPT2 empieza **bloqueando todo**.
Para tu evidencia ANTES, en **Firewall → Rules → IOT** agrega temporalmente una regla `Pass · any → any`, aplícala y desde la VM atacante ejecuta:

```
ping -c 3 192.168.10.10
ping -c 3 192.168.56.10
sudo nmap -sS -p 1-1000 192.168.10.10
sudo nmap -sS -p 1-1000 192.168.56.10
nmap -sn 192.168.10.0/24
```
Guarda las salidas en `evidencias/` (cópialas o toma captura). Fíjate en lo que ve el "atacante" en 192.168.56.10:
¡el panel de administración del firewall! **Después borra esa regla temporal.**

## 3. Reglas del firewall (complétalas)

Las reglas de pfSense se evalúan **de arriba abajo en la interfaz por donde ENTRA el tráfico**; la primera que coincide gana.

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

Consejo: crea un **Alias** (Firewall → Aliases) llamado `PUERTOS_ADMIN` con 22 y 80 y úsalo en la regla 7.
Activa **Log packets that are handled by this rule** en las reglas de bloqueo: así tendrás evidencia en *Status → System Logs → Firewall*.

## 4. Filtrado de contenido: dominio de phishing simulado

Usaremos el resolver DNS de pfSense para que un dominio "malicioso" no se pueda resolver.
1. **Services → DNS Resolver → Host Overrides → Add**: Host `login`, Domain `credinube-seguro.example`, IP `0.0.0.0`, descripción "Phishing simulado".
2. En la VM atacante, apunta el DNS a pfSense (ya está en el netplan: 192.168.30.1) y prueba:
   `dig login.credinube-seguro.example @192.168.30.1` → debe responder `0.0.0.0`.
3. **Investiga:** ¿por qué esto no basta si el equipo usa otro DNS (por ejemplo 8.8.8.8)? ¿Qué regla agregarías para obligar a usar el DNS de pfSense?

> Reto opcional: el paquete **pfBlockerNG** permite cargar listas públicas de dominios de phishing. Si lo intentas, documenta qué lista usaste.

## 5. Snort: detectar el escaneo

1. **System → Package Manager → Available Packages → snort → Install.**
2. **Services → Snort → Global Settings:** activa *Snort GPLv2 Community rules* (no requiere cuenta). Guarda y en **Updates** pulsa *Update Rules*.
3. **Snort Interfaces → Add:** interfaz **IOT**, marca *Enable*, guarda.
4. En esa interfaz, pestaña **IOT Rules → Category: custom.rules**, pega las reglas de `snort_custom.rules` (completa los `____`) y guarda.
5. Pulsa el botón ▶ para iniciar Snort en la interfaz IOT.
6. Desde la VM atacante repite el `nmap` del paso 2. Mira **Services → Snort → Alerts**.

7. **Inspección de contenido (DPI).** Completa la regla 4 de `snort_custom.rules`, pégala junto con las demás y reinicia
   Snort en la interfaz. Desde la VM atacante envía dos peticiones al MISMO servidor y puerto:
   ```
   curl -s -o /dev/null "http://192.168.10.10/"
   curl -s -o /dev/null "http://192.168.10.10/?consulta=credinube-prueba-dpi"
   ```
   Solo la segunda debe generar la alerta SID 1000004. Compara las dos líneas en **Alerts** y responde en tu ficha:
   ¿qué parte del contenido activó la alerta? ¿Por qué una regla basada solo en IP y puerto no distingue estas dos
   peticiones? ¿Qué podría ver Snort si la misma petición viajara cifrada con HTTPS?

Opcional: en la interfaz, *Block Offenders* bloquea automáticamente la IP que dispara alertas. Si lo activas, explica en tu ficha qué riesgo tiene (pista: falsos positivos).

## 6. Comprobación DESPUÉS

Desde la VM atacante repite exactamente los comandos del paso 2 y además:
```
curl -m 5 http://192.168.10.10        # ¿responde? ¿según qué regla?
curl -m 5 "http://192.168.10.10/?consulta=credinube-prueba-dpi"   # ¿alerta 1000004?
ssh -o ConnectTimeout=5 usuario@192.168.10.10   # ¿debería poder?
curl -k -m 5 https://192.168.56.10    # el panel del firewall, ¿sigue visible desde IoT?
```
Compara ANTES y DESPUÉS en una tabla en tu ficha. La evidencia que vale: salidas de nmap, log del firewall y alertas de Snort con hora.
