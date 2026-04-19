# TINA — Workflow de generación mensual del informe

Fecha: 2026-04-19
Scope: script que genera el informe mensual de métricas de TINA partiendo del Word del mes anterior y los Excel del mes nuevo.

## Problema

Cada mes se produce un Word con métricas del chatbot TINA, agregadas por secretaría y por temas en forma de árbol (nodo padre con hijos). El proceso manual toma horas: hay que leer ~7 Excel, acumular valores padre+hijos, calcular variaciones respecto al mes anterior, actualizar 20 tablas, regenerar 8 gráficos y reescribir los párrafos narrativos.

La estructura del árbol puede cambiar entre meses: aparecen nodos nuevos, desaparecen otros, algunas ramas están demasiado desagregadas para mostrarse individualmente y se agrupan bajo categorías como "Otros" o "Cobros y Haberes".

## Solución

Un script Python que se corre desde el chat. Recibe el nombre de carpeta del mes nuevo (ej. `"abril 2026"`), lee los Excel, toma el Word del mes anterior como plantilla, y produce el Word del mes nuevo con tablas, variaciones, gráficos y narrativas actualizadas.

## Ubicación

```
~/Documents/tina/
├── marzo 2026/
│   ├── Métricas ANSES - Marzo 2026.xlsx
│   ├── ... (otros Excel)
│   └── TINA_Informe_Metricas_Marzo_2026.docx
├── abril 2026/
│   └── (Excel del mes; el Word se genera acá)
└── workflow/
    ├── generar_informe.py
    ├── agrupaciones.json
    ├── prompts/narrativa.txt
    └── README.md
```

## Invocación

```bash
python ~/Documents/tina/workflow/generar_informe.py "abril 2026"
```

El argumento es el nombre exacto de la carpeta con los Excel del mes nuevo.

## Flujo

### 1. Descubrimiento

- Mes nuevo = argumento de invocación. Carpeta = `~/Documents/tina/<arg>/`
- Mes anterior = inferido sustrayendo 1 mes. Carpeta esperada con mismo patrón (`<mes> <año>`).
- Si la carpeta del mes anterior no existe, abortar con mensaje claro indicando que se requiere un Word plantilla.
- Lista archivos `.xlsx` del mes nuevo y los mapea a secciones por regex sobre el nombre (patrones: `ANSES`, `Educación`, `Trabajo`, `Niñez`, `INAES`, `Capital Humano`, `Línea 102`).

### 2a. Normalización de strings

Antes de construir el árbol, todo nombre de nodo pasa por `normalizar(s)`:
- Aplicar Unicode NFKC (unifica variantes de caracteres)
- Strip externo
- Colapsar espacios internos múltiples a uno solo
- NO cambia mayúsculas/minúsculas (el estilo del informe las respeta)

Al mapear nodos contra `agrupaciones.json`:
- Primer intento: match exacto post-normalización
- Si no hay match exacto, intentar match fuzzy (`difflib.SequenceMatcher`) con umbral ≥ 0.9
- Si hay match fuzzy, reportar al usuario: `?? Match aproximado: "<nodo Excel>" ≈ "<nodo config>" (similitud=0.92). ¿Aceptar? [s/n]`. Si acepta, se registra en `agrupaciones.json` con un alias.

### 2. Parseo de cada Excel

Cada Excel tiene una o más hojas con una tabla en formato de cascada de indentación:

- Columnas con texto en posiciones de indentación creciente representan la jerarquía del árbol.
- Una columna "Cantidad de interacciones" (o similar: "Consultas") tiene el valor propio del nodo.
- El script detecta automáticamente:
  - Fila de encabezado (contiene "Cantidad de interacciones" o "Consultas")
  - Columnas de indentación (las que están antes de la columna de valor)
  - Columna de valor numérico
- Ignora filas que no tienen ningún nivel con texto.
- Construye un árbol: cada nodo = `{nombre, valor_propio, hijos, profundidad, seccion}`.
- La sección "Contenidos por disparador" o "Contenido por disparador" (filas que están debajo del árbol principal como nodos de nivel 1 especiales) se marca con un flag `es_disparador = True`.

Para cada nodo, calcula:
- `valor_propio`: valor de su fila
- `valor_acumulado`: valor_propio + suma recursiva de `valor_acumulado` de sus hijos

### 3. Cargar agrupaciones

El Word muestra categorías agregadas, no nodos individuales. Ejemplos:

- **ANSES**: "Cobros y Haberes" agrupa el subárbol completo bajo "Cobros y haberes" (incluye Calendario, Recibos, Asignaciones, Trámites frecuentes, etc.). "Otros (disparadores)" agrupa los 8 nodos disparadores.
- **Educación**: "Otros" agrupa nodos como Universidad, Pruebas internacionales, Soy extranjero, Estudiar exterior y los disparadores.
- **Niñez**: "Otros" agrupa Línea 102, Operativos, Celiaquía, Grooming.

Estas agrupaciones se guardan en `agrupaciones.json`:

```json
{
  "ANSES": {
    "Cobros y Haberes": {"subárbol": "Cobros y haberes"},
    "Jubilación / Pensión": {"subárbol": "Jubilación/pensión"},
    "ANSES - Menú": {"nodo_propio": "ANSES - Intro"},
    "Otros (disparadores)": {"incluye_disparadores": true}
  },
  "Educación": {
    "Becas/programas": {"subárbol": "Becas/programas"},
    "Títulos": {"subárbol": "Títulos"},
    "Vouchers Educativos": {"subárbol": "Vouchers Educativos"},
    "Menú Educación": {"nodo_propio": "EDU - Menú"},
    "ReNPE 2025": {"subárbol": "ReNPE 2025"},
    "Otros": {"nodos": ["Universidad", "Pruebas internacionales", "Soy extranjero", "Estudiar exterior", "Plan Nac. Alfabetización"], "incluye_disparadores": true}
  },
  ...
}
```

**Tipos de agrupación soportados:**
- `subárbol`: nombre del nodo raíz; incluye nodo + todos sus descendientes (recursivo)
- `nodo_propio`: nombre exacto del nodo; solo ese valor, sin hijos
- `nodos`: lista de raíces de subárboles a sumar juntas
- `incluye_disparadores`: si True, suma también los nodos marcados como disparadores

**Primera ejecución**: el archivo `agrupaciones.json` se genera una sola vez haciendo reverse-engineering del Word de marzo 2026. Este paso lo hago manualmente como parte del setup inicial.

### 4. Casamiento nodos ↔ agrupaciones del mes nuevo

Al procesar el mes nuevo, para cada agrupación de cada sección:
- Resolver qué nodos del árbol caen en esa agrupación
- Sumar sus valores acumulados

**Nodos huérfanos** (presentes en el Excel pero no cubiertos por ninguna agrupación):

El flujo se separa en dos capas para que la lógica sea testeable sin stdin:

- `detectar_huerfanos(arbol, config) -> list[Huerfano]` — función pura, sin I/O
- `resolver_huerfano(huerfano, opciones) -> Decision` — toma la decisión (por stdin o por mock en tests)
- `aplicar_decisiones(valores, decisiones)` — aplica el mapeo y muta `valores`

En ejecución real, `resolver_huerfano` imprime `?? Sección X — nodo huérfano: "Nombre del nodo" (valor acumulado = N). ¿A qué agrupación pertenece? [A, B, Otros, omitir]` y lee stdin. Las decisiones se registran en `run.json` y, si no son "omitir", se persisten en `agrupaciones.json` para que el próximo mes no pregunte.

**Agrupaciones vacías** (la agrupación del mes anterior no tiene ningún nodo en el mes nuevo):
- Imprimir `?? Sección X — agrupación "Y" sin datos este mes. ¿Mantener con 0 o eliminar?`
- Esperar respuesta

### 5. Comparación con mes anterior

**Fuente primaria de verdad**: al final de cada corrida, el script escribe `~/Documents/tina/<mes>/historico.csv` con una fila por sección+agrupación+valor. Esto es la fuente autoritativa para el próximo mes.

**Fallback al Word**: si el CSV no existe para el mes anterior (por ejemplo, el primer mes), parsea el Word del mes anterior para extraer las tablas de variación.

Para cada agrupación del mes nuevo:
- Si existía en el Word anterior → usar ese valor como "mes anterior" para la variación
- Si no existía → marca la fila como `nueva` y en la columna variación pone `N/A`

Para el total de cada sección:
- "Mes anterior" = total del área tal como figura en el Word anterior
- "Mes nuevo" = suma de todas las agrupaciones vigentes

### 6. Actualización del Word

**Base**: copia del Word del mes anterior al path de salida.

**Tablas a actualizar** (índices según estructura actual):
- Portada (tabla 0): texto del período
- Métricas generales (tabla 1, 2, 3): interacciones totales, días, promedio, comparación
- Distribución por secretarías (tabla 4, 5): % y variación por área
- Cap. Humano Menú (tabla 6, 7)
- Detalle por sección (tabla 8-19): por cada sección hay una tabla de distribución (% del área) y una de comparación (feb/mar → variación)

**Algoritmo por tabla**:
- Mantener el orden de filas del mes anterior para filas que siguen existiendo
- Nuevas agrupaciones se agregan al final (antes de la fila "Total")
- Agrupaciones que se confirmó omitir → eliminar fila
- Porcentajes se recalculan sobre el total nuevo
- Variaciones se recalculan

**Títulos y encabezados**:
- Buscar y reemplazar "Marzo 2026" → "Abril 2026"
- Buscar y reemplazar "febrero" / "Febrero" por "marzo" / "Marzo" (solo en contextos de comparación)
- Actualizar rango de fechas en portada

### 7. Regeneración de gráficos

Usa la función `make_chart()` que ya existe (paleta `#7B9EC8` / `#1B2E4B`, barras horizontales, fondo blanco, etiquetas con valores formateados, leyenda abajo-derecha).

Un gráfico por cada tabla de comparación. Categorías = nombres de las agrupaciones de esa sección. Valores = mes anterior y mes nuevo.

Los PNG nuevos reemplazan a los viejos en el docx manteniendo los mismos `rId` y nombres de archivo (igual que ya hicimos para marzo).

Leyenda de los gráficos se actualiza: "Febrero 2026" → "Marzo 2026", etc.

### 8. Regeneración de narrativas (vía chat)

Identifica los párrafos narrativos en el Word por heurística: párrafos que están debajo de una tabla de comparación y contienen números con `%`.

Por cada sección con narrativa, el script:
- Imprime un bloque estructurado que contiene:
  - `?? NARRATIVA <sección>`
  - La tabla completa en markdown (agrupación | valor anterior | valor nuevo | variación%)
  - El párrafo narrativo del mes anterior como referencia de estilo
  - Instrucciones breves recordando tono (1–3 oraciones, español ejecutivo-técnico, mencionar driver principal)
- Espera en stdin el párrafo nuevo
- Claude (en el chat) lee el bloque, redacta el párrafo, y se lo pasa al script
- El script reemplaza el párrafo manteniendo el formato original (negrita, cursiva)

No requiere API key ni conexión externa — toda la generación de narrativas pasa por el chat con Claude durante la ejecución del script.

### 9. Auditoría cross (estilo Big Five / McKinsey)

Antes de guardar el Word, corre una batería completa de verificaciones numéricas. Cualquier inconsistencia se reporta como `?? AUDIT:` y se pregunta al usuario si continuar o abortar.

**Checks por Excel individual:**
- **Total declarado vs suma de nodos**: el valor "Total de interacciones" al pie del Excel debe igualar la suma de `valor_propio` de todos los nodos (incluidos disparadores). Reportar diferencia si existe.
- **Check de sanidad post-parseo (hard gate)**: si `abs(total_declarado − suma_valores_propios) > 1`, preguntar al usuario si abortar la corrida completa u omitir solo ese Excel (permite salvar el resto del informe cuando una sección vino rota). Mensaje:
  ```
  ?? ERROR SANIDAD: "<archivo>"
  Total declarado: <N>
  Suma calculada: <M>
  Diferencia: <N-M>
  Posible causa: columnas vacías intermedias o merged cells.
  ¿Abortar corrida o omitir este Excel? [abortar/omitir]
  ```
- **Suma canales = total**: en Excels con desglose WhatsApp + Webchat, para cada fila `valor_propio ≈ whatsapp + webchat` (tolerancia ±1 por redondeo).
- **Valores negativos o no numéricos**: reportar filas con `None`, `"N/A"` o valores < 0.
- **Duplicados de nombre a la misma profundidad bajo mismo padre**: reportar (indica problema de parseo de indentación).

**Checks de agrupación:**
- **Cobertura total**: Σ(agrupaciones de la sección) = total del área. Si hay nodos huérfanos no asignados, reportar la lista y el "leak" numérico.
- **Sin doble conteo**: ningún nodo debe aparecer en dos agrupaciones distintas. Si una agrupación tipo `subárbol` solapa con otra tipo `nodos`, reportar.
- **Valor propio incluido**: si una agrupación marca `nodo_propio`, verificar que existe ese nodo con ese nombre exacto.

**Checks de tablas del Word:**
- **Suma de filas = fila Total**: para cada tabla de distribución, Σ(valores de agrupaciones) = valor de fila "Total".
- **Porcentajes suman ~100%**: en cada tabla de %, Σ(%) ∈ [99,5 ; 100,5].
- **Porcentaje recalculado**: cada `%` mostrado = `valor / total × 100` redondeado a 1 decimal.
- **Variación recalculada**: cada `variación` mostrada = `(nuevo - anterior) / anterior × 100` redondeado a 1 decimal.
- **Total general = Σ secciones**: en la tabla 4 (distribución por secretarías), el total debe ser la suma exacta de los totales por sección reportados en cada Excel.

**Checks de consistencia inter-tabla:**
- **Totales cruzados**: el total del área en la tabla de distribución de la sección debe coincidir con el total en la tabla de comparación feb/mar de esa misma sección, y con el valor reportado en la tabla 4 (distribución por secretarías), y con el total del Excel correspondiente.
- **Valores del mes anterior**: el valor del mes anterior en cada tabla de comparación debe coincidir con el valor publicado en el Word del mes anterior (si existe esa agrupación) — el script no debe "reinventar" valores del mes pasado, solo recalcular cuando una agrupación es nueva.
- **Variación del total = consistencia**: la variación del total de cada sección debe ser consistente con la suma ponderada de sus agrupaciones.

**Checks de narrativa:**
- Por cada párrafo narrativo generado, extraer números y porcentajes que menciona y verificar que existan en la tabla correspondiente. Si menciona un valor que no está en la tabla, reportar (alucinación del LLM).

**Salida de la auditoría:**

Imprime un bloque `===== AUDITORÍA =====` con todos los checks y status `✓ PASS` o `⚠️ FAIL (detalle)`. Si hay fallos:

```
?? AUDIT: X de Y checks fallaron (listado arriba). ¿Continuar y guardar el Word igual, o abortar?
```

El usuario decide. Si aborta, no se escribe el archivo final; se guarda en `~/Documents/tina/<mes nuevo>/_borrador_auditoria_fallida.docx` para inspección.

### 10. Guardar

Output: `~/Documents/tina/<mes nuevo>/TINA_Informe_Metricas_<Mes>_<Año>.docx`

**Artefactos de corrida** guardados junto al Word:

1. **`historico.csv`** — fuente autoritativa para el próximo mes:
   ```
   seccion,agrupacion,valor
   ANSES,Cobros y Haberes,122578
   ANSES,Jubilación / Pensión,36121
   ...
   ```

2. **`narrativas.json`** — auditoría de narrativas generadas por el chat:
   ```json
   {
     "_meta": {
       "timestamp": "2026-05-02T14:32:11",
       "script_version": "1.0.0"
     },
     "Educación": {
       "tabla": [{"nombre": "Becas/programas", "anterior": 98244, "nuevo": 298245, "variacion": 203.6}, ...],
       "driver_principal": "Becas/programas (+203,6%)",
       "parrafo_anterior": "Educación creció un +150,3% ...",
       "parrafo_nuevo": "Educación volvió a expandirse ..."
     },
     ...
   }
   ```

   `driver_principal` se infiere automáticamente como el ítem con mayor variación porcentual (o mayor variación absoluta si no hay valor anterior). Esto permite analizar drift narrativo mes a mes sin NLP.

3. **`run.json`** — snapshot completo de la corrida (reproducibilidad):
   ```json
   {
     "mes_nuevo": "abril 2026",
     "mes_anterior": "marzo 2026",
     "timestamp": "2026-05-02T14:32:11",
     "script_version": "1.0.0",
     "inputs_hash": {
       "Métricas ANSES - Abril 2026.xlsx": "md5:abc123...",
       "Métricas Educación - Abril 2026.xlsx": "md5:def456...",
       "TINA_Informe_Metricas_Marzo_2026.docx": "md5:ghi789..."
     },
     "fuente_valores_anteriores": "historico.csv",
     "decisiones": [
       {"tipo": "huerfano", "seccion": "ANSES", "nodo": "Nuevo trámite X", "decision": "Cobros y Haberes"},
       {"tipo": "fuzzy_match", "excel": "Cobros y Haberes", "config": "Cobros y haberes", "score": 0.94, "aceptado": true},
       {"tipo": "sanidad_fallida", "archivo": "Métricas INAES - Abril 2026.xlsx", "decision": "omitir"}
     ],
     "totales": {
       "ANSES": {"excel": 350074, "agrupaciones": 350074},
       "Educación": {"excel": 400000, "agrupaciones": 400000}
     },
     "valores_por_seccion": {"ANSES": {...}, ...},
     "auditoria": {
       "checks_ejecutados": 42,
       "fallos": 0,
       "detalle": [{"nombre": "total_declarado_vs_nodos", "pasa": true, ...}]
     }
   }
   ```

   **`inputs_hash`** evita el escenario "corrí lo mismo pero dio distinto" — permite verificar que los Excel no cambiaron entre corridas. **`decisiones`** captura todo el camino interactivo para replay mental sin volver a abrir Excel/Word. **`totales`** acelera debugging al mostrar de un vistazo si Excel y agrupaciones coinciden por sección.

Al final imprime un resumen:
- Tablas actualizadas
- Gráficos regenerados
- Agrupaciones agregadas / eliminadas (con preguntas y respuestas)
- Narrativas reescritas
- Resultado de auditoría (N checks ejecutados, M pasaron)

## Componentes

```
generar_informe.py
├── descubrir_archivos(mes_nuevo_arg) -> (mes_nuevo_dir, mes_anterior_dir, excels, word_anterior)
├── parsear_excel(path) -> Arbol
├── cargar_agrupaciones() -> dict
├── guardar_agrupaciones(dict)
├── aplicar_agrupaciones(arbol, agrupaciones_seccion, preguntar_fn) -> dict[str -> valor]
├── parsear_valores_word_anterior(word_path) -> dict[seccion][agrupacion] -> valor
├── construir_tablas(valores_nuevo, valores_anterior) -> lista de dataclass Tabla
├── actualizar_word(word_base, tablas, titulos) -> docx
├── make_chart(categorias, vals_anterior, vals_nuevo) -> PNG
├── reemplazar_imagen(docx, rId, png)
├── generar_narrativa(tabla, narrativa_anterior) -> str (llama Claude API)
├── auditar(arboles, agrupaciones, tablas, narrativas) -> lista de (check, status, detalle)
├── preguntar(texto) -> respuesta (stdin interactivo)
└── main(mes_nuevo_arg)
```

## Interacción con el usuario

Cuando el script necesita decisión humana, imprime una línea empezando con `?? ` y lee stdin.

Claude (que corre el script desde el chat) transcribe la pregunta al usuario, obtiene la respuesta, y se la pasa al stdin del proceso.

Tipos de preguntas esperados:
- Nodo huérfano (agrupación destino)
- Agrupación vacía (mantener con 0 / eliminar)
- Excel con estructura inesperada (omitir sección / abortar)
- Bloque de narrativa (Claude en el chat redacta el párrafo y lo pasa al stdin)

## Errores y casos límite

- **Mes anterior inexistente**: aborta con mensaje pidiendo plantilla manual.
- **Excel sin hoja reconocible**: reporta nombre de archivo y aborta.
- **Nombre de sección no reconocido**: pregunta al usuario con qué sección mapear (o omitir).
- **Agrupación de `agrupaciones.json` referencia un nodo inexistente**: omite silenciosamente (ese subárbol desapareció); registra en el resumen final.
- **Valor total del área no cierra** (suma de agrupaciones ≠ total Excel): imprime warning con la diferencia y un detalle de qué quedó fuera, y pregunta si continuar.

## Formato de números

- Enteros con separador de miles `.` (ej. `350.074`)
- Porcentajes con coma decimal y un decimal (ej. `56,2%`)
- Variaciones positivas con `+` (ej. `+150,3%`)
- Variaciones negativas con `-` (ej. `-1,1%`)

## Testing / validación

- Primera ejecución del script en "abril 2026" con los datos reales → inspección visual del output
- Contra-prueba: correr el script apuntando a "marzo 2026" usando "febrero 2026" como anterior → debería reproducir el Word de marzo (salvo mejoras de estilo)

## Fuera de alcance

- Detectar anomalías en los datos (valores 0, caídas drásticas) — solo se reportan si la narrativa las menciona
- UI gráfica: todo es CLI
- Generar PDF: solo Word
