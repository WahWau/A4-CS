# Secretos en el historial y pipeline de seguridad · pistas

## Parte A · Un secreto que sigue en el historial de Git

El kit trae el historial del proveedor. En uno de sus commits subió un archivo de configuración de **producción**
y en el siguiente lo borró. Borrarlo **no** lo elimina: cualquiera con una copia del repositorio puede recuperarlo.

1. Desde la carpeta `credinube-s2`: `gitleaks git --redact -v . | tee evidencias/F4_gitleaks_antes.txt`
2. ¿Cuántos hallazgos hay, en qué archivos y en qué commits? Con `git show <commit> --stat` identifica el commit.
   También aparecerán las llaves de AWS de `infra/main.tf`: aunque las quitaste en el control 3, siguen en el historial.
3. **Decide la respuesta como lo haría la empresa:**
   - **Rotar:** el secreto filtrado se considera comprometido. La API ya lee `JWT_SECRET` del entorno: explica por qué
     generar un valor NUEVO invalida los tokens firmados con el que se filtró.
   - **Reescribir el historial** (`git filter-repo`) solo ayuda si nadie más tiene copias. ¿Es el caso?
   - **Documentar la excepción:** cuando ya rotaste, agrega cada hallazgo a `.gitleaksignore` (una línea con el
     *Fingerprint* que muestra gitleaks y un comentario con la fecha y el motivo). Igual que `.trivyignore`:
     aceptar un riesgo es válido solo si queda escrito y justificado.
4. `gitleaks git --redact -v . | tee evidencias/F4_gitleaks_despues.txt` → `no leaks found`.

> **Investiga:** gitleaks encontró `JWT_SECRET` pero **no** la contraseña de la base de datos del mismo archivo.
> ¿Por qué? ¿Qué te dice eso sobre confiar en una sola herramienta?

