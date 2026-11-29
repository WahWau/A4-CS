# Red segura de CrediNube · plan y configuración para Packet Tracer

Usa **Cisco Packet Tracer 8.2 o posterior**. Los equipos y las direcciones son ficticios.
Cuando un comando tenga `____`, completa tú el valor: es parte de lo que se evalúa.

## 1. Topología que vas a construir

```
                        [ ISP ]  (router 2911 que simula Internet)
                        /      \
          203.0.113.0/30        198.51.100.0/30
                      /          \
           [ R-Central ]          [ R-Remoto ]  ── LAN 192.168.50.0/24 ── PC-Teletrabajo
            (2911, router-on-a-stick)  └─ túnel VPN IPsec ─┘
                  |  troncal 802.1Q
             [ SW-Central ]  (switch 2960)
           /        |          \
   VLAN 10 DMZ   VLAN 20 Interna   VLAN 30 IoT
   Servidor-API  PC-Admin          Cámara-IoT
   Servidor-Web  Servidor-BD       Sensor-IoT
```

## 2. Plan de direccionamiento

| Red                    | VLAN | Red IP          | Puerta de enlace | Equipos                             |
| ---------------------- | ---- | --------------- | ---------------- | ----------------------------------- |
| DMZ                    | 10   | 192.168.10.0/24 | 192.168.10.1     | Servidor-API .10 · Servidor-Web .11 |
| Interna                | 20   | 192.168.20.0/24 | 192.168.20.1     | PC-Admin .10 · Servidor-BD .20      |
| IoT                    | 30   | 192.168.30.0/24 | 192.168.30.1     | Cámara-IoT .10 · Sensor-IoT .11     |
| Enlace R-Central ↔ ISP | —    | 203.0.113.0/30  | —                | R-Central .2 · ISP .1               |
| Enlace R-Remoto ↔ ISP  | —    | 198.51.100.0/30 | —                | R-Remoto .2 · ISP .1                |
| Teletrabajo            | —    | 192.168.50.0/24 | 192.168.50.1     | PC-Teletrabajo .10                  |

Puertos del switch: Fa0/1–5 → VLAN 10 · Fa0/6–10 → VLAN 20 · Fa0/11–15 → VLAN 30 · Gi0/1 → troncal hacia R-Central (Gi0/0).

## 3. Tabla de flujos permitidos (complétala ANTES de configurar)

Cada fila es una regla. Todo lo que no esté en la tabla se **bloquea** (mínimo privilegio).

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

## 4. Configuración paso a paso

### 4.1 Switch SW-Central (modo configuración: `enable` → `configure terminal`)

```
vlan 10
 name DMZ
vlan 20
 name INTERNA
vlan 30
 name IOT
interface range fa0/1 - 5
 switchport mode access
 switchport access vlan 10
interface range fa0/6 - 10
 switchport mode access
 switchport access vlan 20
interface range fa0/11 - 15
 switchport mode access
 switchport access vlan 30
interface gi0/1
 switchport mode trunk
end
show vlan brief
```

### 4.2 R-Central: una subinterfaz por VLAN (router-on-a-stick)

```
interface gi0/0
 no shutdown
interface gi0/0.10
 encapsulation dot1Q 10
 ip address 192.168.10.1 255.255.255.0
interface gi0/0.20
 encapsulation dot1Q 20
 ip address 192.168.20.1 255.255.255.0
interface gi0/0.30
 encapsulation dot1Q 30
 ip address 192.168.30.1 255.255.255.0
interface gi0/1
 ip address 203.0.113.2 255.255.255.252
 no shutdown
ip route 0.0.0.0 0.0.0.0 203.0.113.1
```

Configura en cada PC y servidor su IP, máscara y puerta de enlace (pestaña Desktop → IP Configuration).
**Comprueba:** desde PC-Admin, `ping 192.168.10.10` y `ping 192.168.30.10` deben responder. Todavía no hay reglas: todo se comunica con todo. Guarda una captura: es tu evidencia ANTES.

### 4.3 Listas de acceso (ACL): aplica tu tabla de flujos

Una ACL extendida por VLAN, aplicada **de entrada** (`in`) en su subinterfaz. Ejemplo para la VLAN IoT:

```
ip access-list extended IOT-IN
 deny ip 192.168.30.0 0.0.0.255 192.168.20.0 0.0.0.255
 permit tcp 192.168.30.0 0.0.0.255 host 192.168.10.10 eq 443
 deny ip 192.168.30.0 0.0.0.255 192.168.10.0 0.0.0.255
 permit ip 192.168.30.0 0.0.0.255 any
interface gi0/0.30
 ip access-group IOT-IN in
```

Escribe tú la ACL `DMZ-IN` (subinterfaz gi0/0.10) según las filas 2 y 3 de tu tabla.

```
ip access-list extended DMZ-IN
 permit tcp host 192.168.10.10 host 192.168.20.20 eq 3306     
```   
Permite peticiones TCP del servidor-API (desde cualquier puerto) hacia el servidor-DB al puerto 3306 (mySQL)

 ```
 permit tcp 192.168.10.0 0.0.0.255 eq 22 192.168.20.0 0.0.0.255 established
 ```
Permite respuestas de peticiones TCP de la VLAN DMZ (desde puerto 22) hacia la VLAN Interna

 ```
 permit tcp 192.168.10.0 0.0.0.255 eq 443 192.168.20.0 0.0.0.255 established
 ```
Permite respuestas de peticiones TCP de la VLAN DMZ (desde puerto 443) hacia la VLAN Interna

```
 permit tcp host 192.168.10.10 eq 443 192.168.30.0 0.0.0.255 established
```
Permite respuestas de peticiones TCP de servidor-API (desde el puerto 443) hacia la VLAN IoT

 ```
 permit icmp 192.168.10.0 0.0.0.255 host 192.168.20.10 echo-reply
 ```
Permite respuestas de peticiones ICMP desde la VLAN DMZ hacia la PC-Admin, si es la respuesta a un ping

```
 deny ip 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255  
```
Niega cualquier paquete IP (TCP, ICMP, UDP, etc.) no mencionado en las reglas (la prioridad va de arriba hacia abajo) desde la VLAN DMZ (desde cualquier puerto) hacia la VLAN Interna. 

```
 deny ip 192.168.10.0 0.0.0.255 192.168.30.0 0.0.0.255           
```
Niega cualquier paquete IP (TCP, ICMP, UDP, etc.) no mencionado en las reglas (la prioridad va de arriba hacia abajo) desde la VLAN DMZ (desde cualquier puerto) hacia la VLAN IoT.

Después de la última regla hay un deny implícito para bloquear todo lo que no se evalúe con las reglas (privilegio mínimo). Por ejemplo, las peticiones externas desde internet a otros equipos.

```
interface gi0/0.10
 ip access-group DMZ-IN in
```

Recuerda: una ACL se lee de arriba abajo y termina con un `deny` implícito.

**Cuidado:** las ACL extendidas no recuerdan las conexiones. Si bloqueas "DMZ → Interna", también bloqueas las
**respuestas** de los servidores a PC-Admin. Investiga qué hacen la palabra clave `established` (para TCP) y
`echo-reply` (para ping) y úsalas para dejar pasar solo las respuestas.

**Comprueba:** desde Cámara-IoT, `ping 192.168.20.10` debe fallar. Desde PC-Admin, la página web del Servidor-API debe abrir. Captura: evidencia DESPUÉS.

### 4.4 ISP (router que simula Internet)

```
interface gi0/0
 ip address 203.0.113.1 255.255.255.252
 no shutdown
interface gi0/1
 ip address 198.51.100.1 255.255.255.252
 no shutdown
```
El ISP **no** conoce las redes 192.168.x.x: el tráfico entre sedes solo puede pasar por el túnel.

### 4.5 VPN IPsec entre R-Remoto (teletrabajo) y R-Central

En Packet Tracer, el router 2911 necesita activar su licencia de seguridad (una sola vez en cada router):
```
license boot module c2900 technology-package securityk9
(acepta con yes)
end
copy running-config startup-config
reload
```

Configuración en **R-Central** (en R-Remoto es simétrica: cambia la IP del par y el orden de las redes):
```
crypto isakmp policy 10
```
Crea una política ISAKMP (Internet Security Association and Key Management Protocol) para las conexiones IKEv1 (protocolo Internet Key Exchange Version 1) con prioridad de 10; es decir, un conjunto de reglas acordadas para la comunicación entre los extremos de un túnel (teletrabajo y CrediNube). IKE se usa para negociar las asociaciones de IPsec (un estándar para arquitecturas del protocolo IP seguras, por sus siglas en inglés); es para proteger la información compartida de un peer a otro.

```
 encryption aes 256
```
Usa el algoritmo AES 256 para cifrar los datos enviados usando una contraseña secreta.

```
 hash sha
```
Para verificar la integridad de los datos (códigos Hash) usa sha (string 256 bits para autenticar datos).

```
 authentication pre-share
```
Los peers deben "intercambiar" identidades y autenticarse (con llaves pre-compartidas o certificados) antes de compartir o interactuar con la información.

```
 group 5
```
La protección de negociación IKE del túnel para teletrabajo en Credinube termina sin definir una longitud de vida (lifetime y un valor). El último parámetro especifica un UD para el grupo Diffie-Hellman Algorithm, DH: un protocolo de intercambio de llavees que permite establecer un secreto entre dos peers comunicándose sin exponerlo en internet. Un grupo DH determina la fuerza o protección de una llave, mientras más alto sea el número, más seguro.

En este caso, el grupo 5 tiene un valor de 1536 bits. 

```
crypto isakmp key CrediNube#VPN2026 address 198.51.100.2
```
Se define la llave pre-compartida para la IP peer. (Red de Teletrabajo)

```
crypto ipsec transform-set CN-SET esp-aes 256 esp-sha-hmac
```
A partir de este comando empieza la segunda fase, después de establecer los lineamientos para la comunicación: definir el túnel y proteger el tráfico entre peers. 

Se define un set de transformación llamado CN-SET con los algoritmos y protocolos de seguridad: Encriptación ESP (Encapsulation Security Protocol, puerto 51; utilizado para proveer una comunicación segura en una red, usualmente VPNs. Encripta los datos, verificación autenticación e integridad de los datos) con el algoritmo de alto nivel AES 256, y transformación ESP usando autenticación HMAC-SHA (algoritmo que crea un código de autenticación basado en hash; HMAC combina la llave secreta con datos del mensaje, aplica el algoritmo, mezcla nuevamente con la llave y vuelve a aplicar el algoritmo hash sobre el string).

```
access-list 110 permit ip 192.168.20.0 0.0.0.255 192.168.50.0 0.0.0.255
```
Se crea una ACL más para la lista con ID 110 (orden de prioridad n°11): Permitir cualquier paquete IP (TCP, ICMP, UDP, etc.)  desde la VLAN Interna (cualquier puerto) hacia la red de teletrabajo (cualquier puerto).

```
crypto map CN-MAP 10 ipsec-isakmp
```
Se define un mapa criptográfico (asociación de ACL y parámetros de la fase 2, junta la información y configuración para aplicar a una interfaz), llamado CN-MAP, con número de secuencia 10 (un número bajo para tener mayor prioridad que otros mapas dentro de un set y ser el primero en evaluarse) usando los parámetros ISAKMP del perfil establecido para negociar la IPsec.

```
 set peer 198.51.100.2
```
 Al negociar IKE (no me acuerdo del término), los paquetes de datos deben llegar al router R-Remoto.
 
```
 set transform-set CN-SET
```
Se utiliza el set CN-SET para definir la forma de proteger el tráfico.

```
 match address 110
```
 Y por último, el mapa criptográfico debe permitir el tráfico de acuerdo a la ACL 110.
 
```
interface gi0/1
```
Abre la interfaz que va hacia teletrabajo desde el ISP

```
 crypto map CN-MAP
```
Aplica el mapa criptográfico CN-MAP a la interfaz.

En **R-Remoto**: Gi0/1 = 198.51.100.2/30, Gi0/0 = 192.168.50.1/24, ruta por defecto hacia 198.51.100.1,
la misma política y llave (con `address 203.0.113.2`), `access-list 110 permit ip 192.168.50.0 0.0.0.255 192.168.20.0 0.0.0.255`
y `set peer 203.0.113.2`.

Configuración en **R-Remoto**
```
crypto isakmp policy 10
 encryption aes 256
 hash sha
 authentication pre-share
 group 5
crypto isakmp key CrediNube#VPN2026 address 203.0.113.2
crypto ipsec transform-set CN-SET esp-aes 256 esp-sha-hmac
access-list 110 permit ip 192.168.50.0 0.0.0.255 192.168.20.0 0.0.0.255
crypto map CN-MAP 10 ipsec-isakmp
set peer 203.0.113.2
 set transform-set CN-SET
 match address 110
interface gi0/1
 crypto map CN-MAP
```

**Comprueba:** desde PC-Teletrabajo, `ping 192.168.20.10` (el primer intento puede fallar mientras se arma el túnel).
Después, en R-Central: `show crypto isakmp sa` y `show crypto ipsec sa`: los contadores `encaps` y `decaps` deben subir.

## 5. Preguntas que debes responder en tu ficha
- ¿Por qué la API va en la DMZ y la base de datos en la red interna?
- ¿Qué pasaría si una cámara IoT comprometida estuviera en la misma VLAN que PC-Admin?
- ¿Qué protege la VPN que no protegen las ACL?
