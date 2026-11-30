# Reflexión individual · CrediNube II · Nombre: Mauricio Hernández Quintanar 3001084

Responde con tus palabras (una página en total). Se valora que sea concreta y honesta; no hay respuestas "bonitas" correctas.

1. Esta semana defendiste varias capas (nube, aplicación, API, pipeline, red, perímetro). ¿Cuál te pareció más importante y por qué?
Las partes más importantes que protegimos, en mi opinión, fueron la API y la red. Aunque el servicio funcionara completamente y sin fallos, existían vulnerabilidades "ocultas" que no se podían descubrir a simple vista. Las reglas del negocio y el funcionamiento del servicio de CrediNube permitían que cualquier persona con conocimientos básicos de sistemas accedieran a información muy sensible. Métodos sencillos como actualizar un correo se podían aprovechar para cambiar los roles de un usuario, incluso volverlo administrador. De la misma forma, la red no estaba asegurada correctamente y cualquier dispositivo podía llegar a los demás sin obstáculos. 

2. Explica con un ejemplo de la práctica qué es **defensa en profundidad**: ¿qué control habría detenido el ataque si otro fallaba?
Tener muchas capas de defensa es una de las mejores prácticas que podemos aplicar en nuestros proyectos, redes o sistemas. Un ejemplo muy claro lo encontramos en la configuración de las reglas del firewall y la instalación de snort. Los dos tiene su lugar y su propósito dentro de la red, pero a veces coincidían en el tráfico que manejan. El firewall evita que dispositivos no autorizados se conecten a servicios importantes, como lo puede ser un servidor o una base de datos, mientras que Snort generaba alertas y frenaba el tráfico de posibles atacantes en la misma dirección. Si uno fallara, el otro existe para evitar poner en riesgo la información de CrediNube.

4. Compara lo que sabías la semana pasada con lo que sabes ahora: ¿qué puedes explicar hoy que antes no?
Hoy puedo explicar de mejor manera cómo se filtra la información en casos similares al de Credinube. Cuál es el flujo de un atacante y cómo se aprovecha de vulnerabilidades que hayan pasado desapercibidas para los desarrolladores o administradores.

5. ¿Qué diferencia hay entre encontrar una vulnerabilidad con una herramienta automática (Trivy, ZAP, Snort) y encontrarla leyendo o probando a mano?
Herramientas como Trivy o ZAP tienen reglas y métodos predefinidos para probar la seguridad de las aplicaciones. Son excelentes para identificaciones rápidas o iniciales, pero cada una tiene su uso específico y prueba ciertos sectores u otros. Probar y leer a mano nos ayuda principalmente a comprender mejor el código y saber dónde podrían estar las posibles vulnerabilidades.

6. Como Revisor, ¿qué encontraste en el trabajo de un compañero que las pruebas en verde no mostraban?
Las pruebas sólo probaban funcionamiento específico del servicio y su seguridad. Revisando el trabajo encontramos cosas como que los secretos que se habían expuesto no podían sacarse del historial reescribiéndolo, pues rompería el orden del repositorio GitHub. Las pruebas no verificaban que todo fuera seguro, sino sólo que funcionara según lo requería Credinube.

7. ¿Qué te costó más trabajo y cómo lo resolviste?
Configurar las máquinas virtuales para simular los dispositivos de Credinube fue una tarea que me costó mucho más tiempo del que creí que tomaría. Cuando tenemos acceso a un dispositivo físico es mucho más sencillo conectarlo a una red, asignar su dirección e instalar los paquetes o programas que necesita para funcionar; Cuando trabajamos con máquinas virtuales, tenemos que estar más atentos a que estén bien configuradas y colocadas dentro de la misma red para lograr que se comuniquen.

8. Si mañana trabajaras en el equipo de seguridad de una fintech, ¿qué es lo primero que revisarías?
Revisaría si todo está funcionando acorde a las reglas del negocio. Que los accesos de administradores sean, efectivamente, sólo accesibles para ellos; Que los dispositivos en red estén segmentados correctamente segím se necesite. Hay muchas cosas que son fáciles de omitir cuando se crea un proyecto desde cero.
