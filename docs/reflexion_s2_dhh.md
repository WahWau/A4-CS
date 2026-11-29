# Reflexión individual · CrediNube II · Nombre: Daniella Hernández Hernández 2989955

Responde con tus palabras (una página en total). Se valora que sea concreta y honesta; no hay respuestas "bonitas" correctas.

#### 1. Esta semana defendiste varias capas (nube, aplicación, API, pipeline, red, perímetro). ¿Cuál te pareció más importante y por qué?
El perímetro y la API. Creo que todo es relevante, pero estas dos son para mí las vías de ataque más y menos obvias. El perímetro se protege de ataques un poco más peligrosos, la API hasta de los propios usuarios.

#### 2. Explica con un ejemplo de la práctica qué es **defensa en profundidad**: ¿qué control habría detenido el ataque si otro fallaba?
La segmentación de redes. Más allá de configurar un túnel y proteger todas las herramientas de forma individual, prevenir el desplazamiento horizontal es muy buen control.

#### 3. Compara lo que sabías la semana pasada con lo que sabes ahora: ¿qué puedes explicar hoy que antes no?
La mayor parte de la fase 5. Aunque llevamos una materia de redes nunca le he entendido del todo. Explicar línea por línea los comandos y asegurarme de que entendía cada concepto me ayudó bastante. Por ejemplo IPsec; no conocía nada de cómo se protegen las peticiones y respuestas con un túnel. También aprendí muchos conceptos nuevos como asignación masiva, ACL y Host Override, por mencionar algunos relevantes.

#### 4. ¿Qué diferencia hay entre encontrar una vulnerabilidad con una herramienta automática (Trivy, ZAP, Snort) y encontrarla leyendo o probando a mano?
Usualmente las herramientas se basan en errores o mensajes esperados cuando hay errores, si algo no devuelve feedback (por ejemplo, durante la configuración de la red no había mensajes de error antes de implementar las ACL incluso si las VLAN seguían interconectadas, sólo lo sabíamos por las reglas establecidas) las herramientas no pueden alertar. 

#### 5. Como Revisor, ¿qué encontraste en el trabajo de un compañero que las pruebas en verde no mostraban?
No fue un error de implementación o de seguridad, pero creo que lo más grande que encontré fue la respuesta a la forma de manejar secretos filtrados en el repositorio de Github. El operador (C) proponía reescribir el repositorio de GitHub sin considerar el daño que implicaba para la integridad de los datos y el versionamiento. Como tal ninguna prueba iba a decir nada nunca, sin saber tanto de Git, es común que se llegue a esa conclusión.

#### 6. ¿Qué te costó más trabajo y cómo lo resolviste?
Las ACL en Cisco Packet Tracer. Entendía su formato y parámetros, la jerarquía pero no sabía bien cómo escribirlas. Es muy diferente interpretar a poder escribirlas basadas en los requerimientos de la red. Lo que hice fue pedirle ayuda a Claude, yo escribía las reglas y le preguntaba si estaba bien o mal; me iba diciendo errores en lo que estaban haciendo y me explicó parámetros que no conocía como `established`. Al final quedaron bien, aunque aún debo estudiar más.

#### 7. Si mañana trabajaras en el equipo de seguridad de una fintech, ¿qué es lo primero que revisarías?
Más que la arquitectura y servicios, la cultura de los empleados. Si todos son conscientes de los diferentes riesgos es más sencillo arreglar y asegurar sus espacios; pero por el contrario, si no conocen los riesgos de su modo de operar, incluso tras una revisión y mantenimiento, es difícil que no se vuelva a repetir algo (como exponer secretos). Si hablamos de fases, la API; como mencioné arriba, es la forma más fácil de dañar la integridad de los datos.
