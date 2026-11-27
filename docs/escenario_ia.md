# Fase 0 · Escenario de ataque generado con IA · Equipo ___

Usa cualquier asistente de IA (Claude, ChatGPT, Gemini, Copilot…). Copia el prompt **tal cual**:

> Genera un escenario de ataque a una API que use inyección SQL y JWT mal configurado. Incluye vector de ataque, impacto y dos recomendaciones de mitigación.

**Herramienta y fecha:** Claude Opus 5.5, 15-nov-2026

## 1 · Compara a la IA con TU trabajo de la semana pasada

La semana pasada ustedes ya vieron estas fallas en CrediNube (como control, como reto opcional o como hallazgo no corregido). Ahora el experto eres tú: evalúa a la IA.

| Lo que dice la IA | ¿Coincide con lo que tú encontraste o corregiste? | ¿Qué omitió o qué dijo mal? |
|---|---|---|
| Vector de ataque SQL | Sí | - |
| Vector de ataque JWT | Sí | - |
| Impacto | Sí | - |
| Mitigación 1 | No | Omitió todo lo relacionado a las cabeceras |
| Mitigación 2 | Sí | - |

En la mayoría de respuestas la IA complementó con información adicional (por ejemplo, considero desde el principio los retos extras de la actividad 3).

## 2 · Haz una mejor pregunta

Escribe un segundo prompt sobre una falla que **todavía no conoces** y que vas a corregir esta semana: la **asignación masiva** (OWASP API3:2023) o los **permisos (scopes) de OAuth 2.0**. 

Describe la situación con tus palabras, sin pegar código ni secretos.

**Tu prompt:** Genera un escenario de ataque a una API que use inyección SQL y JWT mal configurado. Incluye vector de ataque, impacto y dos recomendaciones de mitigación.

**Lo más útil de la respuesta (3 líneas):** En las recomendaciones de mitigación "Registrar y alertar cuando una petición intente modificar campos protegidos, porque es una señal clara de un ataque." & "En el servidor de autorización, emitir solo la intersección entre los scopes que se piden y los que la app tiene registrados. Si pide más, se rechaza o se recorta."


Al terminar la fase 3, vuelve aquí y responde: ¿la IA te ayudó a entender la falla? ¿En qué se equivocó?

Sí, el ejemplo sirvió como introducción a la problemática en CrediNube y facilitó un poco la comprensión. No se equivocó, pero agregó demasiada información que no se vio en esta actividad; conceptos como robo de códigos adicionales y movimiento lateral, aunque útiles, fueron mucho para un primer acercamiento al tema.

> Regla: nunca pegues en una IA código, contraseñas, llaves o datos de una empresa real.
