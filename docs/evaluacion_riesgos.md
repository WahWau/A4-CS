# Fase 7 · Evaluación de riesgos de CrediNube · Equipo ___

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

Usa al menos **6 riesgos**, con al menos uno de cada fase (nube, aplicación web, API, pipeline, red, perímetro).
**Incluye al menos 2 hallazgos que tu equipo documentó como NO corregidos la semana pasada** (por ejemplo, CVE sin
parche en la imagen, CSP con `unsafe-inline` o el error 500 con `?q=a&q=b`): ahora los calificas y decides qué hacer con ellos.
Califica primero el riesgo **inherente** (como lo encontraste) y después el **residual** (con tu mitigación aplicada).

| ID | Riesgo (amenaza + vulnerabilidad + activo) | Fase | P | I | P×I | Nivel | Mitigación aplicada o propuesta | Tipo de control* | P' | I' | Residual | Evidencia |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R1 | Un atacante lee los respaldos de clientes porque el bucket S3 era público | Nube | | | | | | | | | | |
| R2 | | | | | | | | | | | | |
| R3 | | | | | | | | | | | | |
| R4 | | | | | | | | | | | | |
| R5 | | | | | | | | | | | | |
| R6 | | | | | | | | | | | | |

\* Tipo de control: **Preventivo** (evita), **Detectivo** (avisa), **Correctivo** (recupera). Investiga en qué categoría cae Snort.

## 3. Matriz 5 × 5

Escribe el ID de cada riesgo en su celda: primero el inherente (R1) y con flecha el residual (R1').

| P \ I | 1 Insignificante | 2 Menor | 3 Moderado | 4 Mayor | 5 Catastrófico |
|---|---|---|---|---|---|
| **5 Casi segura** | 🟨 5 | 🟧 10 | 🟧 15 | 🟥 20 | 🟥 25 |
| **4 Probable** | 🟩 4 | 🟨 8 | 🟧 12 | 🟧 16 | 🟥 20 |
| **3 Posible** | 🟩 3 | 🟨 6 | 🟨 9 | 🟧 12 | 🟧 15 |
| **2 Improbable** | 🟩 2 | 🟩 4 | 🟨 6 | 🟨 8 | 🟧 10 |
| **1 Rara** | 🟩 1 | 🟩 2 | 🟩 3 | 🟩 4 | 🟨 5 |

## 4. Plan de acción (los 3 riesgos residuales más altos)

| ID | ¿Por qué sigue siendo alto? | Siguiente acción | Responsable (rol en CrediNube) | Plazo |
|---|---|---|---|---|
| | | | | |
| | | | | |
| | | | | |

## 5. Para la presentación (5 minutos por equipo)
1. El riesgo más grave que encontraron y cómo lo demostraron.
2. Una mitigación que bajó el riesgo y la evidencia ANTES/DESPUÉS.
3. Un riesgo que **no** pudieron eliminar y qué harían con más tiempo o presupuesto.
