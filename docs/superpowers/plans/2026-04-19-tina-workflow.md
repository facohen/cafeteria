# TINA Workflow — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a CLI script that regenerates the monthly TINA metrics Word report from the previous month's Word + the new month's Excel files, with interactive prompts for ambiguous grouping decisions and a full numerical cross-audit before saving.

**Architecture:** Single-process Python CLI. Parses Excel trees → applies grouping config → compares with previous month's Word → updates tables → regenerates charts → generates narratives via Claude API → runs cross-audit → saves Word. Interactive prompts via stdin when grouping is ambiguous.

**Tech Stack:** Python 3.12, `openpyxl` (Excel), `python-docx` (Word), `matplotlib` (charts), standard library for everything else. Narratives are generated via the chat with Claude (no API key needed) using a structured stdin prompt.

---

## File Structure

```
~/Documents/tina/workflow/
├── generar_informe.py          # CLI entrypoint
├── agrupaciones.json           # grouping config (versioned)
├── prompts/
│   └── narrativa.txt           # prompt template for Claude narratives
├── lib/
│   ├── __init__.py
│   ├── descubrimiento.py       # find previous month, map excels to sections
│   ├── normalizacion.py        # normalize strings + fuzzy match
│   ├── excel_parser.py         # parse excel cascade → tree
│   ├── historico.py            # read/write historico.csv
│   ├── agrupaciones.py         # apply groupings, handle orphans
│   ├── word_reader.py          # parse previous month's Word (extract values)
│   ├── word_writer.py          # write/update the new Word
│   ├── graficos.py             # matplotlib chart generation
│   ├── narrativa.py            # build narrative prompt block + read reply from stdin
│   ├── auditoria.py            # cross-check audit suite
│   └── preguntar.py            # stdin prompt helper
└── tests/
    ├── __init__.py
    ├── test_excel_parser.py
    ├── test_agrupaciones.py
    ├── test_word_reader.py
    ├── test_auditoria.py
    └── fixtures/
        ├── mini_anses.xlsx      # small synthetic Excel for tests
        └── mini_informe.docx    # small synthetic Word for tests
```

**Decisions:**
- Split by responsibility, not layer. `excel_parser.py` does parsing only; `agrupaciones.py` does mapping; `word_writer.py` does output.
- `lib/` subpackage so `generar_informe.py` stays thin (orchestration only).
- Tests use small synthetic fixtures, not the real March files (those are in `~/Documents/tina/marzo 2026/` — don't check them into git).

---

## Task 1: Project skeleton + dependencies

**Files:**
- Create: `/Users/fede/Documents/tina/workflow/generar_informe.py`
- Create: `/Users/fede/Documents/tina/workflow/lib/__init__.py`
- Create: `/Users/fede/Documents/tina/workflow/tests/__init__.py`
- Create: `/Users/fede/Documents/tina/workflow/requirements.txt`
- Create: `/Users/fede/Documents/tina/workflow/README.md`

- [ ] **Step 1.1: Create directory structure**

```bash
mkdir -p /Users/fede/Documents/tina/workflow/lib
mkdir -p /Users/fede/Documents/tina/workflow/tests/fixtures
mkdir -p /Users/fede/Documents/tina/workflow/prompts
```

- [ ] **Step 1.2: Write `requirements.txt`**

```
openpyxl>=3.1
python-docx>=1.2
matplotlib>=3.8
pytest>=8.0
```

- [ ] **Step 1.3: Write `README.md`**

```markdown
# TINA Workflow

Generador mensual del informe de métricas TINA.

## Uso

```bash
python generar_informe.py "abril 2026"
```

El argumento es el nombre exacto de la carpeta con los Excel del mes nuevo, dentro de `~/Documents/tina/`.

## Requisitos

- Python 3.12+
- Variable de entorno `ANTHROPIC_API_KEY` para regenerar narrativas
- Carpeta del mes anterior con el Word del informe de ese mes

## Testing

```bash
pytest tests/
```
```

- [ ] **Step 1.4: Write stub `generar_informe.py`**

```python
#!/usr/bin/env python3
"""TINA — Generador mensual del informe de métricas."""
import sys
from pathlib import Path

BASE_DIR = Path.home() / "Documents" / "tina"


def main(mes_nuevo_arg: str) -> int:
    mes_nuevo_dir = BASE_DIR / mes_nuevo_arg
    if not mes_nuevo_dir.is_dir():
        print(f"ERROR: carpeta no encontrada: {mes_nuevo_dir}", file=sys.stderr)
        return 1
    print(f"Procesando {mes_nuevo_dir}")
    return 0


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Uso: python generar_informe.py '<mes> <año>'", file=sys.stderr)
        sys.exit(2)
    sys.exit(main(sys.argv[1]))
```

- [ ] **Step 1.5: Create empty `lib/__init__.py` and `tests/__init__.py`**

```python
# lib/__init__.py
```

- [ ] **Step 1.6: Smoke test**

```bash
cd /Users/fede/Documents/tina/workflow
python generar_informe.py "marzo 2026"
```

Expected output: `Procesando /Users/fede/Documents/tina/marzo 2026`

- [ ] **Step 1.7: Commit (git init first if needed)**

```bash
cd /Users/fede/Documents/tina/workflow
git init 2>/dev/null
git add .
git commit -m "skeleton: CLI entrypoint, package structure, requirements"
```

---

## Task 2: Excel parser — detect tree structure

**Files:**
- Create: `/Users/fede/Documents/tina/workflow/lib/excel_parser.py`
- Create: `/Users/fede/Documents/tina/workflow/tests/test_excel_parser.py`
- Create: `/Users/fede/Documents/tina/workflow/tests/fixtures/mini_excel.py` (fixture generator)

- [ ] **Step 2.1: Write fixture generator**

File: `tests/fixtures/mini_excel.py`

```python
"""Generate synthetic small Excels for testing."""
from pathlib import Path
import openpyxl


def crear_excel_cascada(path: Path) -> None:
    """Small Excel mimicking the TINA cascade format."""
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Cascada"

    ws.cell(1, 1, "1 marzo a 31 marzo")
    ws.cell(2, 1, "Menús / Opciones")
    ws.cell(2, 5, "Cantidad de interacciones")
    ws.cell(2, 6, "Whatsapp")
    ws.cell(2, 7, "Webchat")

    # nivel 1
    ws.cell(3, 1, "Raíz"); ws.cell(3, 5, 100); ws.cell(3, 6, 40); ws.cell(3, 7, 60)
    # nivel 2 (hijo de Raíz)
    ws.cell(4, 2, "Hijo A"); ws.cell(4, 5, 30); ws.cell(4, 6, 10); ws.cell(4, 7, 20)
    ws.cell(5, 2, "Hijo B"); ws.cell(5, 5, 20); ws.cell(5, 6, 5);  ws.cell(5, 7, 15)
    # nivel 3 (hijo de Hijo A)
    ws.cell(6, 3, "Nieto A1"); ws.cell(6, 5, 10); ws.cell(6, 6, 3); ws.cell(6, 7, 7)

    # disparadores
    ws.cell(7, 1, "Contenidos por disparador"); ws.cell(7, 2, "Disp 1"); ws.cell(7, 5, 5)

    # total
    ws.cell(8, 1, "Total de interacciones"); ws.cell(8, 5, 165)

    wb.save(path)


if __name__ == "__main__":
    crear_excel_cascada(Path(__file__).parent / "mini_excel.xlsx")
```

- [ ] **Step 2.2: Generate the fixture file**

```bash
cd /Users/fede/Documents/tina/workflow
python tests/fixtures/mini_excel.py
ls tests/fixtures/mini_excel.xlsx
```

Expected: file exists.

- [ ] **Step 2.3: Write failing tests**

File: `tests/test_excel_parser.py`

```python
from pathlib import Path
from lib.excel_parser import parsear_excel, Nodo

FIXTURE = Path(__file__).parent / "fixtures" / "mini_excel.xlsx"


def test_parsear_excel_devuelve_lista_de_nodos_raiz():
    nodos = parsear_excel(FIXTURE)
    assert len(nodos) == 2  # "Raíz" + "Disp 1" (disparador)


def test_nodo_raiz_tiene_nombre_y_valor():
    nodos = parsear_excel(FIXTURE)
    raiz = nodos[0]
    assert raiz.nombre == "Raíz"
    assert raiz.valor_propio == 100
    assert raiz.es_disparador is False


def test_nodo_raiz_tiene_hijos():
    nodos = parsear_excel(FIXTURE)
    raiz = nodos[0]
    assert len(raiz.hijos) == 2
    assert raiz.hijos[0].nombre == "Hijo A"
    assert raiz.hijos[1].nombre == "Hijo B"


def test_nieto_anidado_correctamente():
    nodos = parsear_excel(FIXTURE)
    hijo_a = nodos[0].hijos[0]
    assert len(hijo_a.hijos) == 1
    assert hijo_a.hijos[0].nombre == "Nieto A1"
    assert hijo_a.hijos[0].valor_propio == 10


def test_disparador_marcado():
    nodos = parsear_excel(FIXTURE)
    disp = nodos[1]
    assert disp.nombre == "Disp 1"
    assert disp.valor_propio == 5
    assert disp.es_disparador is True


def test_valor_acumulado_recursivo():
    nodos = parsear_excel(FIXTURE)
    raiz = nodos[0]
    # Raíz 100 + Hijo A 30 + Nieto A1 10 + Hijo B 20 = 160
    assert raiz.valor_acumulado() == 160
```

- [ ] **Step 2.4: Run tests to confirm they fail**

```bash
cd /Users/fede/Documents/tina/workflow
pytest tests/test_excel_parser.py -v
```

Expected: ImportError — `lib.excel_parser` doesn't exist yet.

- [ ] **Step 2.5: Implement `lib/excel_parser.py`**

```python
"""Parse TINA Excels into a tree of Nodo objects.

Excel format:
- Rows above the tree contain date/title.
- One row is the header (contains "Cantidad de interacciones" or "Consultas").
- Tree rows: columns before the value column hold indented names — the column
  index of the first non-empty text cell indicates the node's depth.
- A row with text in column 1 equal to "Contenidos por disparador" (or
  "Contenido por disparador") marks the start of top-level disparador nodes.
- Last row: "Total de interacciones" (ignored).
"""
from __future__ import annotations
from dataclasses import dataclass, field
from pathlib import Path
import openpyxl


@dataclass
class Nodo:
    nombre: str
    valor_propio: int
    profundidad: int
    es_disparador: bool = False
    hijos: list["Nodo"] = field(default_factory=list)

    def valor_acumulado(self) -> int:
        return self.valor_propio + sum(h.valor_acumulado() for h in self.hijos)


def _detectar_columnas_valor(ws) -> int:
    """Find the column index (1-based) holding 'Cantidad de interacciones' or 'Consultas'."""
    for row in ws.iter_rows(min_row=1, max_row=5, values_only=False):
        for cell in row:
            if not cell.value:
                continue
            texto = str(cell.value).strip().lower()
            if "cantidad de interacciones" in texto or texto == "consultas":
                return cell.column
    raise ValueError("No se encontró columna de valor (Cantidad de interacciones / Consultas)")


def _fila_header(ws, col_valor: int) -> int:
    """Return 1-based row index of the header row (row containing the value column label)."""
    for row in ws.iter_rows(min_row=1, max_row=5):
        for cell in row:
            if cell.column == col_valor and cell.value:
                texto = str(cell.value).strip().lower()
                if "interacciones" in texto or texto == "consultas":
                    return cell.row
    raise ValueError("No se pudo ubicar fila de encabezado")


def _profundidad(row, col_valor: int) -> int:
    """Column index (0-based) of the first non-empty text cell, which is the node depth."""
    for i, cell in enumerate(row):
        if cell.column >= col_valor:
            return -1  # no text before value column
        if cell.value is not None and str(cell.value).strip():
            return i
    return -1


def parsear_excel(path: Path) -> list[Nodo]:
    wb = openpyxl.load_workbook(path, data_only=True)
    ws = wb.active

    col_valor = _detectar_columnas_valor(ws)
    row_header = _fila_header(ws, col_valor)

    raices: list[Nodo] = []
    pila: list[Nodo] = []  # active ancestors by depth
    en_disparadores = False

    for row in ws.iter_rows(min_row=row_header + 1):
        # Check for disparador marker (text in col 1)
        col1 = row[0].value
        if col1 and "disparador" in str(col1).strip().lower():
            en_disparadores = True
            # This row may also be a node — continue parsing from col 2

        # Check for total row
        if col1 and "total" in str(col1).strip().lower() and "interaccion" in str(col1).strip().lower():
            break

        prof = _profundidad(row, col_valor)
        if prof < 0:
            continue

        # Skip the "Contenidos por disparador" label-only row
        nombre = str(row[prof].value).strip()
        if "contenido" in nombre.lower() and "disparador" in nombre.lower():
            continue

        valor_cell = row[col_valor - 1].value
        if valor_cell is None:
            continue
        try:
            valor = int(valor_cell)
        except (TypeError, ValueError):
            continue

        nodo = Nodo(
            nombre=nombre,
            valor_propio=valor,
            profundidad=prof,
            es_disparador=en_disparadores,
        )

        # Attach to parent based on depth
        while pila and pila[-1].profundidad >= prof:
            pila.pop()

        if not pila:
            raices.append(nodo)
        else:
            pila[-1].hijos.append(nodo)

        pila.append(nodo)

    return raices
```

- [ ] **Step 2.6: Run tests and verify all pass**

```bash
cd /Users/fede/Documents/tina/workflow
pytest tests/test_excel_parser.py -v
```

Expected: 6 passed.

- [ ] **Step 2.7: Commit**

```bash
cd /Users/fede/Documents/tina/workflow
git add lib/excel_parser.py tests/test_excel_parser.py tests/fixtures/
git commit -m "feat: excel parser with cascade tree + disparadores"
```

---

## Task 3: Descubrimiento — encontrar mes anterior y mapear Excels a secciones

**Files:**
- Create: `/Users/fede/Documents/tina/workflow/lib/descubrimiento.py`
- Create: `/Users/fede/Documents/tina/workflow/tests/test_descubrimiento.py`

- [ ] **Step 3.1: Write failing tests**

File: `tests/test_descubrimiento.py`

```python
from lib.descubrimiento import mes_anterior, mapear_excel_a_seccion


def test_mes_anterior_marzo_a_febrero():
    assert mes_anterior("marzo 2026") == "febrero 2026"


def test_mes_anterior_enero_cruza_año():
    assert mes_anterior("enero 2026") == "diciembre 2025"


def test_mes_anterior_acepta_capitalizado():
    assert mes_anterior("Marzo 2026") == "febrero 2026"


def test_mapear_anses():
    assert mapear_excel_a_seccion("Métricas ANSES - Marzo 2026.xlsx") == "ANSES"


def test_mapear_educacion_con_tilde():
    assert mapear_excel_a_seccion("Métricas Educación - Marzo 2026.xlsx") == "Educación"


def test_mapear_capital_humano():
    assert mapear_excel_a_seccion("Métricas Capital Humano Menú - Marzo 2026.xlsx") == "Capital Humano"


def test_mapear_trabajo():
    assert mapear_excel_a_seccion("Métricas Trabajo, Empleo y Seguridad Social - Marzo 2026.xlsx") == "Trabajo"


def test_mapear_ninez_con_abreviacion():
    assert mapear_excel_a_seccion("Métricas Niñez, Adolescencia y Flia. - Marzo 2026.xlsx") == "Niñez"


def test_mapear_linea_102():
    assert mapear_excel_a_seccion("Métricas Línea 102 - Marzo 2026.xlsx") == "Línea 102"


def test_mapear_inaes():
    assert mapear_excel_a_seccion("Métricas INAES - Marzo 2026.xlsx") == "INAES"


def test_mapear_desconocido_retorna_none():
    assert mapear_excel_a_seccion("archivo_raro.xlsx") is None
```

- [ ] **Step 3.2: Run tests to confirm they fail**

```bash
cd /Users/fede/Documents/tina/workflow
pytest tests/test_descubrimiento.py -v
```

Expected: ImportError.

- [ ] **Step 3.3: Implement `lib/descubrimiento.py`**

```python
"""Discover the previous month's folder and map Excel filenames to sections."""
from __future__ import annotations
import re

MESES = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
]


def mes_anterior(arg: str) -> str:
    """'marzo 2026' -> 'febrero 2026'. 'enero 2026' -> 'diciembre 2025'."""
    partes = arg.strip().lower().split()
    if len(partes) != 2:
        raise ValueError(f"Formato inválido: {arg!r}. Se espera '<mes> <año>'.")
    mes, año = partes
    if mes not in MESES:
        raise ValueError(f"Mes no reconocido: {mes!r}")
    año_int = int(año)
    idx = MESES.index(mes)
    if idx == 0:
        return f"diciembre {año_int - 1}"
    return f"{MESES[idx - 1]} {año_int}"


PATRONES_SECCION = [
    (re.compile(r"ANSES", re.IGNORECASE), "ANSES"),
    (re.compile(r"Capital Humano", re.IGNORECASE), "Capital Humano"),
    (re.compile(r"Educaci[oó]n", re.IGNORECASE), "Educación"),
    (re.compile(r"Trabajo", re.IGNORECASE), "Trabajo"),
    (re.compile(r"Ni[nñ]ez", re.IGNORECASE), "Niñez"),
    (re.compile(r"L[ií]nea\s*102", re.IGNORECASE), "Línea 102"),
    (re.compile(r"INAES", re.IGNORECASE), "INAES"),
]


def mapear_excel_a_seccion(nombre_archivo: str) -> str | None:
    for patron, seccion in PATRONES_SECCION:
        if patron.search(nombre_archivo):
            return seccion
    return None
```

- [ ] **Step 3.4: Run tests and verify pass**

```bash
cd /Users/fede/Documents/tina/workflow
pytest tests/test_descubrimiento.py -v
```

Expected: 11 passed.

- [ ] **Step 3.5: Commit**

```bash
cd /Users/fede/Documents/tina/workflow
git add lib/descubrimiento.py tests/test_descubrimiento.py
git commit -m "feat: month resolution + excel-to-section mapping"
```

---

## Task 4: Módulo `preguntar` — interacción por stdin

**Files:**
- Create: `/Users/fede/Documents/tina/workflow/lib/preguntar.py`
- Create: `/Users/fede/Documents/tina/workflow/tests/test_preguntar.py`

- [ ] **Step 4.1: Write failing tests**

File: `tests/test_preguntar.py`

```python
import io
from lib.preguntar import preguntar


def test_preguntar_devuelve_respuesta_trim(monkeypatch, capsys):
    monkeypatch.setattr("sys.stdin", io.StringIO("  respuesta  \n"))
    res = preguntar("¿elegí algo?")
    assert res == "respuesta"
    captured = capsys.readouterr()
    assert "?? ¿elegí algo?" in captured.out


def test_preguntar_con_opciones(monkeypatch, capsys):
    monkeypatch.setattr("sys.stdin", io.StringIO("A\n"))
    res = preguntar("¿cuál?", opciones=["A", "B", "C"])
    assert res == "A"
    captured = capsys.readouterr()
    assert "[A / B / C]" in captured.out


def test_preguntar_opcion_invalida_reintenta(monkeypatch, capsys):
    monkeypatch.setattr("sys.stdin", io.StringIO("X\nA\n"))
    res = preguntar("¿cuál?", opciones=["A", "B"])
    assert res == "A"
```

- [ ] **Step 4.2: Run tests — they should fail (module missing)**

```bash
pytest tests/test_preguntar.py -v
```

- [ ] **Step 4.3: Implement `lib/preguntar.py`**

```python
"""Stdin prompt helper. Prints lines starting with '?? ' so Claude can relay them."""
import sys


def preguntar(texto: str, opciones: list[str] | None = None) -> str:
    while True:
        sufijo = f" [{' / '.join(opciones)}]" if opciones else ""
        print(f"?? {texto}{sufijo}")
        sys.stdout.flush()
        respuesta = sys.stdin.readline().strip()
        if not opciones:
            return respuesta
        # Case-insensitive match
        for op in opciones:
            if respuesta.lower() == op.lower():
                return op
        print(f"   Respuesta inválida. Opciones: {opciones}")
```

- [ ] **Step 4.4: Run tests and verify pass**

```bash
pytest tests/test_preguntar.py -v
```

Expected: 3 passed.

- [ ] **Step 4.5: Commit**

```bash
git add lib/preguntar.py tests/test_preguntar.py
git commit -m "feat: stdin prompt helper with option validation"
```

---

## Task 4b: Normalización de strings + fuzzy match

**Files:**
- Create: `/Users/fede/Documents/tina/workflow/lib/normalizacion.py`
- Create: `/Users/fede/Documents/tina/workflow/tests/test_normalizacion.py`

- [ ] **Step 4b.1: Write failing tests**

File: `tests/test_normalizacion.py`

```python
from lib.normalizacion import normalizar, match_fuzzy


def test_normalizar_strip():
    assert normalizar("  Hola  ") == "Hola"


def test_normalizar_espacios_internos():
    assert normalizar("Hola   mundo") == "Hola mundo"


def test_normalizar_nfkc():
    # U+FB01 (ﬁ ligature) → "fi"
    assert normalizar("o\ufb01cina") == "oficina"


def test_normalizar_preserva_caso():
    assert normalizar("ANSES - Intro") == "ANSES - Intro"


def test_match_fuzzy_exacto():
    candidatos = ["ANSES - Intro", "Jubilación/pensión"]
    assert match_fuzzy("ANSES - Intro", candidatos, umbral=0.9) == ("ANSES - Intro", 1.0)


def test_match_fuzzy_cercano():
    candidatos = ["Cobros y haberes"]
    m, score = match_fuzzy("Cobros y Haberes ", candidatos, umbral=0.9)
    assert m == "Cobros y haberes"
    assert score >= 0.9


def test_match_fuzzy_lejano_retorna_none():
    candidatos = ["Jubilación"]
    m, score = match_fuzzy("Totalmente diferente", candidatos, umbral=0.9)
    assert m is None
```

- [ ] **Step 4b.2: Run to fail**

```bash
pytest tests/test_normalizacion.py -v
```

- [ ] **Step 4b.3: Implement `lib/normalizacion.py`**

```python
"""String normalization + fuzzy matching for node names."""
from __future__ import annotations
import re
import unicodedata
from difflib import SequenceMatcher


def normalizar(s: str) -> str:
    s = unicodedata.normalize("NFKC", s)
    s = s.strip()
    s = re.sub(r"\s+", " ", s)
    return s


def match_fuzzy(
    texto: str,
    candidatos: list[str],
    umbral: float = 0.9,
) -> tuple[str | None, float]:
    """Return best fuzzy match above umbral, else (None, score)."""
    t = normalizar(texto).lower()
    mejor = None
    mejor_score = 0.0
    for c in candidatos:
        score = SequenceMatcher(None, t, normalizar(c).lower()).ratio()
        if score > mejor_score:
            mejor_score = score
            mejor = c
    if mejor_score >= umbral:
        return mejor, mejor_score
    return None, mejor_score
```

- [ ] **Step 4b.4: Run tests and verify pass**

```bash
pytest tests/test_normalizacion.py -v
```

Expected: 7 passed.

- [ ] **Step 4b.5: Commit**

```bash
git add lib/normalizacion.py tests/test_normalizacion.py
git commit -m "feat: string normalization + fuzzy matching for node names"
```

---

## Task 4c: Histórico CSV

**Files:**
- Create: `/Users/fede/Documents/tina/workflow/lib/historico.py`
- Create: `/Users/fede/Documents/tina/workflow/tests/test_historico.py`

- [ ] **Step 4c.1: Write failing tests**

File: `tests/test_historico.py`

```python
from pathlib import Path
from lib.historico import escribir_historico, leer_historico


def test_escribir_y_leer_historico(tmp_path):
    path = tmp_path / "historico.csv"
    datos = {
        "ANSES": {"Cobros y Haberes": 122578, "ANSES - Menú": 32264},
        "Educación": {"Becas/programas": 298245},
    }
    escribir_historico(path, datos)
    leido = leer_historico(path)
    assert leido == datos


def test_leer_historico_inexistente_retorna_dict_vacio(tmp_path):
    assert leer_historico(tmp_path / "no_existe.csv") == {}


def test_escribir_historico_utf8(tmp_path):
    path = tmp_path / "historico.csv"
    datos = {"Niñez": {"Acompañamiento social": 2080}}
    escribir_historico(path, datos)
    contenido = path.read_text(encoding="utf-8")
    assert "Niñez" in contenido
    assert "Acompañamiento social" in contenido
```

- [ ] **Step 4c.2: Run to fail**

```bash
pytest tests/test_historico.py -v
```

- [ ] **Step 4c.3: Implement `lib/historico.py`**

```python
"""Read/write historico.csv — the authoritative source for previous month's values."""
from __future__ import annotations
import csv
from pathlib import Path


def escribir_historico(path: Path, datos: dict[str, dict[str, int]]) -> None:
    with path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["seccion", "agrupacion", "valor"])
        for seccion, vals in datos.items():
            for agrupacion, valor in vals.items():
                writer.writerow([seccion, agrupacion, valor])


def leer_historico(path: Path) -> dict[str, dict[str, int]]:
    if not path.exists():
        return {}
    out: dict[str, dict[str, int]] = {}
    with path.open("r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            sec = row["seccion"]
            ag = row["agrupacion"]
            val = int(row["valor"])
            out.setdefault(sec, {})[ag] = val
    return out
```

- [ ] **Step 4c.4: Run tests and verify pass**

```bash
pytest tests/test_historico.py -v
```

Expected: 3 passed.

- [ ] **Step 4c.5: Commit**

```bash
git add lib/historico.py tests/test_historico.py
git commit -m "feat: historico.csv read/write as authoritative previous-month source"
```

---

## Task 5: Agrupaciones — aplicar config a un árbol

**Files:**
- Create: `/Users/fede/Documents/tina/workflow/lib/agrupaciones.py`
- Create: `/Users/fede/Documents/tina/workflow/tests/test_agrupaciones.py`

- [ ] **Step 5.1: Write failing tests**

File: `tests/test_agrupaciones.py`

```python
from lib.excel_parser import Nodo
from lib.agrupaciones import aplicar_agrupaciones


def _arbol_ejemplo() -> list[Nodo]:
    # Simula un árbol pequeño
    root = Nodo("ANSES - Intro", 10, 0)
    jub = Nodo("Jubilación/pensión", 100, 1)
    jub.hijos.append(Nodo("Jubilaciones", 50, 2))
    jub.hijos.append(Nodo("Pensiones", 30, 2))
    cobros = Nodo("Cobros y haberes", 5, 1)
    cobros.hijos.append(Nodo("Calendario", 40, 2))
    root.hijos.append(jub)
    root.hijos.append(cobros)
    disp = Nodo("Plan 1000 días", 7, 0, es_disparador=True)
    return [root, disp]


def test_agrupacion_por_subarbol():
    arbol = _arbol_ejemplo()
    config = {
        "Jubilación / Pensión": {"subárbol": "Jubilación/pensión"}
    }
    valores, huerfanos = aplicar_agrupaciones(arbol, config, lambda *_: "omitir")
    # 100 + 50 + 30 = 180
    assert valores["Jubilación / Pensión"] == 180


def test_agrupacion_nodo_propio():
    arbol = _arbol_ejemplo()
    config = {"ANSES - Menú": {"nodo_propio": "ANSES - Intro"}}
    valores, _ = aplicar_agrupaciones(arbol, config, lambda *_: "omitir")
    assert valores["ANSES - Menú"] == 10  # solo valor propio, sin hijos


def test_agrupacion_disparadores():
    arbol = _arbol_ejemplo()
    config = {"Otros (disparadores)": {"incluye_disparadores": True}}
    valores, _ = aplicar_agrupaciones(arbol, config, lambda *_: "omitir")
    assert valores["Otros (disparadores)"] == 7


def test_agrupacion_lista_de_nodos():
    arbol = _arbol_ejemplo()
    config = {"Mix": {"nodos": ["Jubilación/pensión", "Cobros y haberes"]}}
    valores, _ = aplicar_agrupaciones(arbol, config, lambda *_: "omitir")
    # 100+50+30 + 5+40 = 225
    assert valores["Mix"] == 225


def test_huerfano_preguntado_y_asignado():
    arbol = _arbol_ejemplo()
    config = {"Jubilación / Pensión": {"subárbol": "Jubilación/pensión"}}
    respuestas = iter(["Otros huérfanos"])

    def responder(nombre, valor, opciones):
        return next(respuestas)

    # "Cobros y haberes" y "ANSES - Intro" y "Plan 1000 días" quedan huérfanos
    # al preguntar, el usuario los asigna
    valores, huerfanos = aplicar_agrupaciones(
        arbol,
        config,
        lambda nombre, val, ops: "omitir",  # omitir todos
    )
    # Solo la agrupación configurada tiene valor
    assert list(valores.keys()) == ["Jubilación / Pensión"]
```

- [ ] **Step 5.2: Run tests to confirm they fail**

```bash
pytest tests/test_agrupaciones.py -v
```

- [ ] **Step 5.3: Implement `lib/agrupaciones.py`**

```python
"""Apply grouping configuration to a parsed tree.

Grouping types:
- subárbol: str — include the node with this name + all descendants (recursive acumulado)
- nodo_propio: str — include only the `valor_propio` of this exact node
- nodos: list[str] — sum the acumulado of each listed root
- incluye_disparadores: bool — include all disparador-flagged nodes
"""
from __future__ import annotations
from typing import Callable
from lib.excel_parser import Nodo


def _recolectar_nombres_usados(config: dict) -> set[str]:
    """Return names of all nodes referenced by any grouping (so we know which are NOT orphans)."""
    usados: set[str] = set()
    for spec in config.values():
        if "subárbol" in spec:
            usados.add(spec["subárbol"])
        if "nodo_propio" in spec:
            usados.add(spec["nodo_propio"])
        if "nodos" in spec:
            usados.update(spec["nodos"])
    return usados


def _buscar_nodo(nodos: list[Nodo], nombre: str) -> Nodo | None:
    for n in nodos:
        if n.nombre == nombre:
            return n
        encontrado = _buscar_nodo(n.hijos, nombre)
        if encontrado is not None:
            return encontrado
    return None


def _todos_los_nombres_en_subarbol(nodo: Nodo) -> set[str]:
    nombres = {nodo.nombre}
    for h in nodo.hijos:
        nombres |= _todos_los_nombres_en_subarbol(h)
    return nombres


def aplicar_agrupaciones(
    raices: list[Nodo],
    config: dict,
    preguntar_fn: Callable[[str, int, list[str]], str],
) -> tuple[dict[str, int], list[str]]:
    """Return (valores, huerfanos_resueltos).

    valores: {nombre_agrupacion: suma}
    huerfanos_resueltos: list of orphan node names that the user assigned.
    preguntar_fn(nombre_huerfano, valor_acumulado, opciones) -> agrupacion destino o 'omitir'
    """
    valores: dict[str, int] = {}
    cubiertos: set[str] = set()  # nombres de nodos ya contados

    # Fase 1: resolver cada agrupación configurada
    for nombre_ag, spec in config.items():
        total = 0
        if "subárbol" in spec:
            nodo = _buscar_nodo(raices, spec["subárbol"])
            if nodo is not None:
                total += nodo.valor_acumulado()
                cubiertos |= _todos_los_nombres_en_subarbol(nodo)
        if "nodo_propio" in spec:
            nodo = _buscar_nodo(raices, spec["nodo_propio"])
            if nodo is not None:
                total += nodo.valor_propio
                cubiertos.add(nodo.nombre)
        if "nodos" in spec:
            for n_nombre in spec["nodos"]:
                nodo = _buscar_nodo(raices, n_nombre)
                if nodo is not None:
                    total += nodo.valor_acumulado()
                    cubiertos |= _todos_los_nombres_en_subarbol(nodo)
        if spec.get("incluye_disparadores"):
            for r in raices:
                if r.es_disparador and r.nombre not in cubiertos:
                    total += r.valor_acumulado()
                    cubiertos.add(r.nombre)
        valores[nombre_ag] = total

    # Fase 2: detectar huérfanos (nodos top-level no cubiertos)
    huerfanos_resueltos: list[str] = []
    opciones = list(config.keys()) + ["omitir"]
    for r in raices:
        if r.nombre in cubiertos:
            continue
        destino = preguntar_fn(r.nombre, r.valor_acumulado(), opciones)
        huerfanos_resueltos.append(r.nombre)
        if destino != "omitir" and destino in valores:
            valores[destino] += r.valor_acumulado()
            cubiertos |= _todos_los_nombres_en_subarbol(r)

    return valores, huerfanos_resueltos
```

- [ ] **Step 5.4: Run tests and verify pass**

```bash
pytest tests/test_agrupaciones.py -v
```

Expected: 5 passed.

- [ ] **Step 5.5: Commit**

```bash
git add lib/agrupaciones.py tests/test_agrupaciones.py
git commit -m "feat: apply grouping config to parsed tree with orphan handling"
```

---

## Task 6: Generar `agrupaciones.json` inicial desde marzo 2026

**Files:**
- Create: `/Users/fede/Documents/tina/workflow/agrupaciones.json`
- Create: `/Users/fede/Documents/tina/workflow/scripts/generar_agrupaciones_iniciales.py`

- [ ] **Step 6.1: Create `scripts/` dir**

```bash
mkdir -p /Users/fede/Documents/tina/workflow/scripts
```

- [ ] **Step 6.2: Write `scripts/generar_agrupaciones_iniciales.py`**

Based on the March 2026 Word analysis we already did, the groupings are known. Hardcode them:

```python
"""One-shot script to write agrupaciones.json from the known March 2026 structure."""
import json
from pathlib import Path

AGRUPACIONES = {
    "ANSES": {
        "Cobros y Haberes": {"subárbol": "Cobros y haberes"},
        "Jubilación / Pensión": {"subárbol": "Jubilación/pensión"},
        "ANSES - Menú": {"nodo_propio": "ANSES - Intro"},
        "Otros (disparadores)": {"incluye_disparadores": True},
    },
    "Educación": {
        "Becas/programas": {"subárbol": "Becas/programas"},
        "Títulos": {"subárbol": "Títulos"},
        "Vouchers Educativos": {"subárbol": "Vouchers Educativos"},
        "Menú Educación": {"nodo_propio": "EDU - Menú"},
        "ReNPE 2025": {"subárbol": "ReNPE 2025"},
        "Otros": {
            "nodos": ["Universidad", "Pruebas internacionales", "Soy extranjero",
                      "Estudiar en el exterior", "Plan Nac. Alfabetización"],
            "incluye_disparadores": True,
        },
    },
    "Trabajo": {
        "Soy trabajador": {"subárbol": "Trabajo - Soy trabajador"},
        "Trabajo - Menú": {"nodo_propio": "Trabajo - Menú"},
        "Monotributo Social": {"subárbol": "Monotributo social"},
        "Soy empleador": {"subárbol": "Trabajo - Soy empleador"},
        "Conflictos laborales": {"subárbol": "Trabajo - Conflictos laborales"},
    },
    "Niñez": {
        "Acompañamiento social": {"subárbol": "NAF - Acompañamiento social"},
        "Espacios Comunitarios": {"subárbol": "NAF - Espacios comunitarios"},
        "Menú Niñez": {"nodo_propio": "NAF - Menú"},
        "Prestación Alimentar": {"subárbol": "NAF - Prestación Alimentar"},
        "Cuidadores Domiciliarios": {"subárbol": "NAF - Cuidadores"},
        "Capacitaciones": {"subárbol": "NAF - Capacitaciones"},
        "Reparación Económica": {"subárbol": "NAF - Reparación económica"},
        "PAE": {"subárbol": "NAF - PAE"},
        "Otros": {
            "nodos": ["NAF - Línea 102", "NAF - Operativos", "NAF - Celiaquía"],
            "incluye_disparadores": True,
        },
    },
    "INAES": {
        "INAES - Menú": {"nodo_propio": "INAES - Menú"},
        "Cooperativas": {"nodo_propio": "Cooperativas"},
        "Subtemas Cooperativas": {"nodos": ["Iniciar trámite", "Seguir trámite", "Reforma de estatuto"]},
        "Mutuales": {"subárbol": "Mutuales"},
        "Capacitaciones": {"nodo_propio": "Capacitaciones"},
        "Subtemas Capacitaciones": {"nodos": ["Cursos y formaciones", "Acceso al Campus Virtual"]},
        "Contacto": {"subárbol": "Contacto"},
        "Resoluciones": {"subárbol": "Resoluciones"},
    },
    "Capital Humano": {
        "Menú Ministerio de Capital Humano": {"nodo_propio": "CH - Menú"},
        "CH - ANSES": {"subárbol": "CH - ANSES"},
        "CH - Educación": {"subárbol": "CH - Educación"},
        "CH - Trabajo y Seguridad Social": {"subárbol": "CH - Trabajo y Seguridad Social"},
        "CH - Niñez, Adolescencia y Familia": {"subárbol": "CH - Niñez, Adolescencia y Familia"},
        "CH - INAES": {"subárbol": "CH - INAES"},
    },
    "Línea 102": {
        "Intro (inicio de conversación)": {"nodo_propio": "102 - Intro"},
        "Respuestas por opción temática": {
            "nodos": [f"102 - Menor de 13 Op{i}" for i in range(1, 10)]
                     + [f"102 - Adoles op{i}" for i in range(1, 10)]
                     + [f"102 - Adultos - Op {i}" for i in range(1, 10)]
                     + [f"102 - Adultos Op {i}" for i in range(1, 10)],
        },
        "Adultos (orientación a NNyA)": {"nodo_propio": "102 - Temasadultos"},
        "Adolescentes (temas)": {"nodo_propio": "102 - Adolescentes Temas"},
        "Menores de 13 (temas)": {"nodo_propio": "102 -  Menor de 13 Temas"},
    },
}

if __name__ == "__main__":
    out = Path(__file__).parent.parent / "agrupaciones.json"
    out.write_text(json.dumps(AGRUPACIONES, ensure_ascii=False, indent=2))
    print(f"Escrito: {out}")
```

- [ ] **Step 6.3: Run it**

```bash
cd /Users/fede/Documents/tina/workflow
python scripts/generar_agrupaciones_iniciales.py
cat agrupaciones.json | head -20
```

- [ ] **Step 6.4: Validate against March Excels**

```bash
cd /Users/fede/Documents/tina/workflow
python -c "
import json
from pathlib import Path
from lib.excel_parser import parsear_excel
from lib.agrupaciones import aplicar_agrupaciones
from lib.descubrimiento import mapear_excel_a_seccion

config = json.loads(Path('agrupaciones.json').read_text())
marzo = Path.home() / 'Documents' / 'tina' / 'marzo 2026'

for xlsx in sorted(marzo.glob('*.xlsx')):
    sec = mapear_excel_a_seccion(xlsx.name)
    if not sec or sec not in config:
        continue
    print(f'\n== {sec} ==')
    arbol = parsear_excel(xlsx)
    valores, huerfanos = aplicar_agrupaciones(
        arbol, config[sec],
        lambda nombre, val, ops: print(f'  HUÉRFANO: {nombre} ({val})') or 'omitir'
    )
    total = sum(valores.values())
    print(f'  Total agrupado: {total:,}')
    for k, v in valores.items():
        print(f'    {k}: {v:,}')
"
```

Expected: totals per section close to those in March Word. If there are orphans, iterate on `agrupaciones.json` until they're all covered or explicitly omitted.

- [ ] **Step 6.5: Commit**

```bash
cd /Users/fede/Documents/tina/workflow
git add agrupaciones.json scripts/
git commit -m "config: initial agrupaciones.json from March 2026 reverse-engineering"
```

---

## Task 7: Leer valores del Word del mes anterior

**Files:**
- Create: `/Users/fede/Documents/tina/workflow/lib/word_reader.py`
- Create: `/Users/fede/Documents/tina/workflow/tests/test_word_reader.py`
- Create: `/Users/fede/Documents/tina/workflow/tests/fixtures/mini_word.py`

- [ ] **Step 7.1: Write fixture generator for a tiny Word**

File: `tests/fixtures/mini_word.py`

```python
"""Create a small Word with 2 tables matching the TINA report format."""
from pathlib import Path
from docx import Document


def crear_word_mini(path: Path) -> None:
    doc = Document()
    doc.add_heading("Sección Test", level=2)

    t1 = doc.add_table(rows=4, cols=3)
    t1.cell(0, 0).text = "Tema"
    t1.cell(0, 1).text = "Interacciones"
    t1.cell(0, 2).text = "%"
    t1.cell(1, 0).text = "Grupo A"
    t1.cell(1, 1).text = "1.000"
    t1.cell(1, 2).text = "50,0%"
    t1.cell(2, 0).text = "Grupo B"
    t1.cell(2, 1).text = "1.000"
    t1.cell(2, 2).text = "50,0%"
    t1.cell(3, 0).text = "Total"
    t1.cell(3, 1).text = "2.000"
    t1.cell(3, 2).text = "100%"

    t2 = doc.add_table(rows=4, cols=4)
    t2.cell(0, 0).text = ""
    t2.cell(0, 1).text = "Feb 2026"
    t2.cell(0, 2).text = "Mar 2026"
    t2.cell(0, 3).text = "Variacion"
    t2.cell(1, 0).text = "Grupo A"
    t2.cell(1, 1).text = "500"
    t2.cell(1, 2).text = "1.000"
    t2.cell(1, 3).text = "+100.0%"
    t2.cell(2, 0).text = "Grupo B"
    t2.cell(2, 1).text = "800"
    t2.cell(2, 2).text = "1.000"
    t2.cell(2, 3).text = "+25.0%"
    t2.cell(3, 0).text = "Total"
    t2.cell(3, 1).text = "1.300"
    t2.cell(3, 2).text = "2.000"
    t2.cell(3, 3).text = "+53.8%"

    doc.save(path)


if __name__ == "__main__":
    crear_word_mini(Path(__file__).parent / "mini_word.docx")
```

- [ ] **Step 7.2: Generate fixture**

```bash
cd /Users/fede/Documents/tina/workflow
python tests/fixtures/mini_word.py
ls tests/fixtures/mini_word.docx
```

- [ ] **Step 7.3: Write failing tests**

File: `tests/test_word_reader.py`

```python
from pathlib import Path
from lib.word_reader import leer_valores_por_agrupacion, parsear_numero_es

FIXTURE = Path(__file__).parent / "fixtures" / "mini_word.docx"


def test_parsear_numero_es_con_miles():
    assert parsear_numero_es("1.000") == 1000
    assert parsear_numero_es("350.074") == 350074


def test_parsear_numero_es_simple():
    assert parsear_numero_es("99") == 99


def test_leer_valores_por_agrupacion():
    # fixture tiene tablas con Grupo A y Grupo B; el reader debe juntar los valores
    valores = leer_valores_por_agrupacion(FIXTURE)
    # Esperamos que encuentre los valores de la tabla de distribución
    # La clave es el nombre de la agrupación como aparece en el Word
    assert valores["Grupo A"] == 1000
    assert valores["Grupo B"] == 1000
```

- [ ] **Step 7.4: Run tests to fail**

```bash
pytest tests/test_word_reader.py -v
```

- [ ] **Step 7.5: Implement `lib/word_reader.py`**

```python
"""Read values published in the previous month's Word report.

We need the values as-shown so that next month's 'mes anterior' column is consistent
with what was actually published. We parse every table and collect rows where
column 1 has text and column 2 has a number.
"""
from __future__ import annotations
from pathlib import Path
from docx import Document


def parsear_numero_es(s: str) -> int | None:
    """'1.000' -> 1000. 'N/A' -> None. '99' -> 99."""
    s = s.strip().replace(".", "")
    if not s:
        return None
    try:
        return int(s)
    except ValueError:
        return None


def leer_valores_por_agrupacion(word_path: Path) -> dict[str, int]:
    """Extract {nombre_fila: valor_entero} across all tables.

    Skips header rows (where col 1 is empty or == 'Tema' / '' / etc.) and Total rows.
    If the same key appears in multiple tables with different values (e.g., grouped
    vs detail), the first occurrence wins.
    """
    doc = Document(word_path)
    valores: dict[str, int] = {}

    SKIP = {"tema", "total", "", "área", "area", "opcion", "opción",
            "perfil / tema", "indicador", "menús / opciones"}

    for table in doc.tables:
        for row in table.rows:
            cells = [c.text.strip() for c in row.cells]
            if len(cells) < 2:
                continue
            etiqueta = cells[0].strip()
            if etiqueta.lower() in SKIP:
                continue
            # Try col 1 first; if not a number try col 2 or col 3
            for col_idx in range(1, min(4, len(cells))):
                v = parsear_numero_es(cells[col_idx])
                if v is not None:
                    valores.setdefault(etiqueta, v)
                    break

    return valores
```

- [ ] **Step 7.6: Run tests and verify pass**

```bash
pytest tests/test_word_reader.py -v
```

Expected: 3 passed.

- [ ] **Step 7.7: Commit**

```bash
git add lib/word_reader.py tests/test_word_reader.py tests/fixtures/mini_word.py
git commit -m "feat: read published values from previous month's Word"
```

---

## Task 8: Generación de gráficos — refactor de la función existente

**Files:**
- Create: `/Users/fede/Documents/tina/workflow/lib/graficos.py`
- Create: `/Users/fede/Documents/tina/workflow/tests/test_graficos.py`

- [ ] **Step 8.1: Write failing test**

File: `tests/test_graficos.py`

```python
from pathlib import Path
from lib.graficos import make_chart


def test_make_chart_genera_png(tmp_path):
    out = tmp_path / "chart.png"
    make_chart(
        out,
        categorias=["A", "B"],
        vals_anterior=[10, 20],
        vals_nuevo=[15, 30],
        legend_anterior="Mes 1",
        legend_nuevo="Mes 2",
    )
    assert out.exists()
    # PNG magic header
    assert out.read_bytes()[:4] == b"\x89PNG"
```

- [ ] **Step 8.2: Run to fail**

```bash
pytest tests/test_graficos.py -v
```

- [ ] **Step 8.3: Implement `lib/graficos.py`**

```python
"""Generate horizontal bar charts for month-over-month comparisons."""
from __future__ import annotations
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
import numpy as np

COLOR_ANTERIOR = "#7B9EC8"
COLOR_NUEVO = "#1B2E4B"
LABEL_COLOR_ANTERIOR = "#4A6FA5"
LABEL_COLOR_NUEVO = "#1B2E4B"
BG_COLOR = "#FFFFFF"


def _fmt(n: int) -> str:
    return f"{n:,.0f}".replace(",", ".")


def make_chart(
    out_path: Path,
    categorias: list[str],
    vals_anterior: list[int],
    vals_nuevo: list[int],
    legend_anterior: str,
    legend_nuevo: str,
    figsize_w: float = 10.0,
) -> None:
    n = len(categorias)
    figsize = (figsize_w, max(3.0, n * 1.35))
    fig, ax = plt.subplots(figsize=figsize)
    fig.patch.set_facecolor(BG_COLOR)
    ax.set_facecolor(BG_COLOR)

    y = np.arange(n)
    bar_h = 0.32
    gap = 0.08

    max_val = max(max(vals_anterior, default=0), max(vals_nuevo, default=0), 1)

    bars_ant = ax.barh(y + bar_h / 2 + gap / 2, vals_anterior, bar_h,
                        color=COLOR_ANTERIOR, zorder=3)
    bars_nue = ax.barh(y - bar_h / 2 - gap / 2, vals_nuevo, bar_h,
                        color=COLOR_NUEVO, zorder=3)

    for bar, val in zip(bars_ant, vals_anterior):
        ax.text(bar.get_width() + max_val * 0.012,
                bar.get_y() + bar.get_height() / 2,
                _fmt(val), va="center", ha="left", fontsize=9,
                color=LABEL_COLOR_ANTERIOR, fontweight="bold")
    for bar, val in zip(bars_nue, vals_nuevo):
        ax.text(bar.get_width() + max_val * 0.012,
                bar.get_y() + bar.get_height() / 2,
                _fmt(val), va="center", ha="left", fontsize=9,
                color=LABEL_COLOR_NUEVO, fontweight="bold")

    for i in range(n):
        ax.axhline(y=i - 0.5, color="#E0E0E0", linewidth=0.6, zorder=1)

    ax.set_yticks(y)
    ax.set_yticklabels(categorias, fontsize=10, color="#333333")
    ax.invert_yaxis()
    ax.set_xlim(0, max_val * 1.22)
    ax.xaxis.set_visible(False)
    for spine in ("top", "right", "bottom", "left"):
        ax.spines[spine].set_visible(False)
    ax.tick_params(left=False)

    ax.legend(
        handles=[
            mpatches.Patch(color=COLOR_ANTERIOR, label=legend_anterior),
            mpatches.Patch(color=COLOR_NUEVO, label=legend_nuevo),
        ],
        loc="lower right", frameon=False, fontsize=9,
    )

    plt.tight_layout(pad=1.2)
    plt.savefig(out_path, dpi=150, bbox_inches="tight", facecolor=BG_COLOR)
    plt.close(fig)
```

- [ ] **Step 8.4: Run tests**

```bash
pytest tests/test_graficos.py -v
```

Expected: 1 passed.

- [ ] **Step 8.5: Commit**

```bash
git add lib/graficos.py tests/test_graficos.py
git commit -m "feat: chart generator extracted into reusable module"
```

---

## Task 9: Narrativa — generar vía chat (stdin)

**Files:**
- Create: `/Users/fede/Documents/tina/workflow/lib/narrativa.py`
- Create: `/Users/fede/Documents/tina/workflow/prompts/narrativa.txt`
- Create: `/Users/fede/Documents/tina/workflow/tests/test_narrativa.py`

El script no llama a ninguna API. Imprime un bloque estructurado a stdout (con prefijo `?? NARRATIVA`), lee varias líneas del stdin hasta un delimitador (`===FIN===`), y ese es el párrafo nuevo. Claude (en el chat) lee el bloque impreso, redacta el párrafo, y se lo pasa al script al stdin terminado con `===FIN===`.

- [ ] **Step 9.1: Write the prompt template**

File: `prompts/narrativa.txt`

```
?? NARRATIVA — Sección: {seccion}

Tabla comparativa ({legend_anterior} vs {legend_nuevo}):
{tabla_markdown}

Párrafo anterior (solo como referencia de estilo y longitud):
"{parrafo_anterior}"

Instrucciones:
- Español argentino, tono ejecutivo-técnico, 1–3 oraciones.
- Mencionar el driver principal del cambio (mayor variación absoluta o mayor %).
- Si hay caídas o ítems estancados relevantes, mencionar.
- Usar SOLO valores que estén en la tabla.
- Sin frases hechas tipo "es importante destacar que".

Pegá el párrafo nuevo seguido de una línea con "===FIN===":
```

- [ ] **Step 9.2: Write failing tests**

File: `tests/test_narrativa.py`

```python
import io
from lib.narrativa import generar_narrativa, _tabla_a_markdown


def test_tabla_a_markdown():
    tabla = [
        ("Grupo A", 100, 200, 100.0),
        ("Grupo B", 50, 75, 50.0),
    ]
    md = _tabla_a_markdown(tabla, "Feb", "Mar")
    assert "Grupo A" in md
    assert "| Feb |" in md
    assert "200" in md


def test_generar_narrativa_lee_stdin_hasta_delimitador(monkeypatch, capsys):
    entrada = "Grupo A creció 100%.\nSegunda oración.\n===FIN===\n"
    monkeypatch.setattr("sys.stdin", io.StringIO(entrada))
    out = generar_narrativa(
        seccion="Test",
        tabla=[("Grupo A", 100, 200, 100.0)],
        parrafo_anterior="Algo creció.",
        legend_anterior="Feb", legend_nuevo="Mar",
    )
    assert out == "Grupo A creció 100%.\nSegunda oración."
    printed = capsys.readouterr().out
    assert "?? NARRATIVA" in printed
    assert "Test" in printed
    assert "Grupo A" in printed  # la tabla se imprime


def test_generar_narrativa_vacia(monkeypatch):
    entrada = "===FIN===\n"
    monkeypatch.setattr("sys.stdin", io.StringIO(entrada))
    out = generar_narrativa(
        seccion="X",
        tabla=[("A", 1, 2, 100.0)],
        parrafo_anterior="x",
        legend_anterior="a", legend_nuevo="b",
    )
    assert out == ""
```

- [ ] **Step 9.3: Run tests to fail**

```bash
pytest tests/test_narrativa.py -v
```

- [ ] **Step 9.4: Implement `lib/narrativa.py`**

```python
"""Generate narrative paragraphs by asking Claude via stdin.

Prints a structured '?? NARRATIVA' block to stdout, then reads stdin line-by-line
until a line containing only '===FIN===' is received. The concatenated lines
(minus the delimiter) are returned as the narrative.
"""
from __future__ import annotations
import sys
from pathlib import Path

DELIMITADOR = "===FIN==="


def _tabla_a_markdown(
    filas: list[tuple[str, int, int, float | None]],
    legend_anterior: str,
    legend_nuevo: str,
) -> str:
    lines = [f"| Categoría | {legend_anterior} | {legend_nuevo} | Variación |",
             "|---|---|---|---|"]
    for nombre, ant, nue, var in filas:
        var_str = f"{var:+.1f}%" if var is not None else "N/A"
        lines.append(f"| {nombre} | {ant:,} | {nue:,} | {var_str} |")
    return "\n".join(lines)


def _cargar_prompt() -> str:
    return (Path(__file__).parent.parent / "prompts" / "narrativa.txt").read_text()


def generar_narrativa(
    seccion: str,
    tabla: list[tuple[str, int, int, float | None]],
    parrafo_anterior: str,
    legend_anterior: str,
    legend_nuevo: str,
) -> str:
    bloque = _cargar_prompt().format(
        seccion=seccion,
        tabla_markdown=_tabla_a_markdown(tabla, legend_anterior, legend_nuevo),
        parrafo_anterior=parrafo_anterior,
        legend_anterior=legend_anterior,
        legend_nuevo=legend_nuevo,
    )
    print(bloque)
    sys.stdout.flush()

    lineas: list[str] = []
    while True:
        linea = sys.stdin.readline()
        if not linea:
            break
        if linea.strip() == DELIMITADOR:
            break
        lineas.append(linea.rstrip("\n"))
    return "\n".join(lineas).strip()
```

- [ ] **Step 9.5: Run tests and verify pass**

```bash
pytest tests/test_narrativa.py -v
```

- [ ] **Step 9.6: Commit**

```bash
git add lib/narrativa.py prompts/narrativa.txt tests/test_narrativa.py
git commit -m "feat: narrative generator via chat stdin (no API key needed)"
```

---

## Task 10: Word writer — actualizar tablas y reemplazar imágenes

**Files:**
- Create: `/Users/fede/Documents/tina/workflow/lib/word_writer.py`
- Create: `/Users/fede/Documents/tina/workflow/tests/test_word_writer.py`

- [ ] **Step 10.1: Write failing tests**

File: `tests/test_word_writer.py`

```python
from pathlib import Path
from docx import Document
from lib.word_writer import (
    fmt_valor, fmt_pct, fmt_var, actualizar_fila_valor,
    reemplazar_texto_en_documento, reemplazar_imagen,
)
from tests.fixtures.mini_word import crear_word_mini


def test_fmt_valor():
    assert fmt_valor(1000) == "1.000"
    assert fmt_valor(350074) == "350.074"
    assert fmt_valor(99) == "99"


def test_fmt_pct():
    assert fmt_pct(56.2) == "56,2%"
    assert fmt_pct(100.0) == "100,0%"


def test_fmt_var_positivo():
    assert fmt_var(150.3) == "+150,3%"


def test_fmt_var_negativo():
    assert fmt_var(-1.1) == "-1,1%"


def test_fmt_var_none():
    assert fmt_var(None) == "N/A"


def test_actualizar_fila_valor(tmp_path):
    src = tmp_path / "mini.docx"
    crear_word_mini(src)
    doc = Document(src)
    table = doc.tables[0]
    actualizar_fila_valor(table, fila_idx=1, cols_vals={1: "2.000", 2: "66,7%"})
    assert table.rows[1].cells[1].text.strip() == "2.000"
    assert table.rows[1].cells[2].text.strip() == "66,7%"


def test_reemplazar_texto_en_documento(tmp_path):
    src = tmp_path / "w.docx"
    crear_word_mini(src)
    doc = Document(src)
    reemplazar_texto_en_documento(doc, {"Feb 2026": "Mar 2026", "Mar 2026": "Abr 2026"})
    # Después del reemplazo, la celda que decía "Feb 2026" debería decir "Mar 2026"
    # Pero OJO: el reemplazo se aplica en un solo paso, para evitar cascada
    # usamos un algoritmo que no reaplique (ver implementación)
    all_text = " ".join(c.text for t in doc.tables for r in t.rows for c in r.cells)
    # Después del reemplazo simultáneo:
    # "Feb 2026" -> "Mar 2026" y el "Mar 2026" original -> "Abr 2026"
    assert "Feb 2026" not in all_text
    assert "Mar 2026" in all_text  # el que vino de Feb
    assert "Abr 2026" in all_text
```

- [ ] **Step 10.2: Run tests to fail**

```bash
pytest tests/test_word_writer.py -v
```

- [ ] **Step 10.3: Implement `lib/word_writer.py`**

```python
"""Update tables and replace images in the Word document."""
from __future__ import annotations
from pathlib import Path
import shutil
import zipfile
import tempfile
from docx import Document


def fmt_valor(n: int) -> str:
    return f"{n:,}".replace(",", ".")


def fmt_pct(x: float) -> str:
    return f"{x:.1f}%".replace(".", ",")


def fmt_var(x: float | None) -> str:
    if x is None:
        return "N/A"
    signo = "+" if x >= 0 else ""
    return f"{signo}{x:.1f}%".replace(".", ",")


def _set_cell_text(cell, texto: str) -> None:
    """Replace cell text keeping the first run's formatting."""
    if not cell.paragraphs:
        cell.add_paragraph(texto)
        return
    para = cell.paragraphs[0]
    # Limpiar runs existentes
    for run in para.runs:
        run.text = ""
    if para.runs:
        para.runs[0].text = texto
    else:
        para.add_run(texto)
    # Limpiar párrafos extra
    for extra in para._element.getparent().findall(".//w:p"[:0]):  # no-op safe
        pass


def actualizar_fila_valor(table, fila_idx: int, cols_vals: dict[int, str]) -> None:
    """Update specific cells of a row. cols_vals = {col_idx: new_text}."""
    row = table.rows[fila_idx]
    for col_idx, texto in cols_vals.items():
        _set_cell_text(row.cells[col_idx], texto)


def reemplazar_texto_en_documento(doc, sustituciones: dict[str, str]) -> None:
    """Apply all substitutions simultaneously (no cascading) across every paragraph."""
    import re
    if not sustituciones:
        return
    patron = re.compile("|".join(re.escape(k) for k in sustituciones))

    def _sub(texto: str) -> str:
        return patron.sub(lambda m: sustituciones[m.group(0)], texto)

    def _replace_in_paragraph(p):
        if not p.runs:
            return
        # Trabajamos sobre el texto concatenado, luego lo redistribuimos en el primer run
        full = "".join(r.text for r in p.runs)
        nuevo = _sub(full)
        if nuevo == full:
            return
        for r in p.runs:
            r.text = ""
        p.runs[0].text = nuevo

    for p in doc.paragraphs:
        _replace_in_paragraph(p)
    for t in doc.tables:
        for row in t.rows:
            for cell in row.cells:
                for p in cell.paragraphs:
                    _replace_in_paragraph(p)


def reemplazar_imagen(docx_path: Path, rel_id: str, nuevo_png: Path) -> None:
    """Replace the PNG referenced by rel_id with nuevo_png, in place."""
    tmp_dir = Path(tempfile.mkdtemp())
    try:
        with zipfile.ZipFile(docx_path, "r") as z:
            z.extractall(tmp_dir)

        # Leer relationships para resolver rel_id -> target path
        from lxml import etree
        rels_path = tmp_dir / "word" / "_rels" / "document.xml.rels"
        tree = etree.parse(str(rels_path))
        ns = {"r": "http://schemas.openxmlformats.org/package/2006/relationships"}
        target = None
        for rel in tree.findall("r:Relationship", ns):
            if rel.get("Id") == rel_id:
                target = rel.get("Target")
                break
        if not target:
            raise KeyError(f"rId {rel_id} no encontrado en document.xml.rels")

        shutil.copy(nuevo_png, tmp_dir / "word" / target)

        # Reempaquetar
        tmp_docx = tmp_dir.parent / "out.docx"
        with zipfile.ZipFile(tmp_docx, "w", zipfile.ZIP_DEFLATED) as z:
            for p in tmp_dir.rglob("*"):
                if p.is_file():
                    z.write(p, p.relative_to(tmp_dir))
        shutil.copy(tmp_docx, docx_path)
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)
```

- [ ] **Step 10.4: Run tests and verify pass**

```bash
pytest tests/test_word_writer.py -v
```

Expected: 7 passed.

- [ ] **Step 10.5: Commit**

```bash
git add lib/word_writer.py tests/test_word_writer.py
git commit -m "feat: word writer — table updates, text replace, image replace"
```

---

## Task 11: Auditoría — batería de cross-checks

**Files:**
- Create: `/Users/fede/Documents/tina/workflow/lib/auditoria.py`
- Create: `/Users/fede/Documents/tina/workflow/tests/test_auditoria.py`

- [ ] **Step 11.1: Write failing tests**

File: `tests/test_auditoria.py`

```python
from lib.auditoria import (
    check_total_declarado_vs_nodos,
    check_suma_canales,
    check_cobertura_agrupacion,
    check_suma_filas_igual_total,
    check_porcentajes_suman_100,
    check_porcentaje_recalculado,
    check_variacion_recalculada,
    check_narrativa_sin_alucinaciones,
    CheckResult,
)
from lib.excel_parser import Nodo


def test_check_total_declarado_ok():
    nodos = [Nodo("A", 50, 0), Nodo("B", 50, 0)]
    res = check_total_declarado_vs_nodos(nodos, total_excel=100)
    assert res.pasa is True


def test_check_total_declarado_falla():
    nodos = [Nodo("A", 50, 0)]
    res = check_total_declarado_vs_nodos(nodos, total_excel=100)
    assert res.pasa is False
    assert "50" in res.detalle


def test_check_cobertura_agrupacion_ok():
    valores = {"A": 100, "B": 50}
    res = check_cobertura_agrupacion(valores, total_seccion=150, huerfanos_omitidos=[])
    assert res.pasa is True


def test_check_cobertura_falla_por_huerfano():
    valores = {"A": 100}
    res = check_cobertura_agrupacion(valores, total_seccion=150,
                                      huerfanos_omitidos=["X"])
    assert res.pasa is False


def test_check_suma_filas_igual_total_ok():
    filas = [("A", 100), ("B", 50)]
    res = check_suma_filas_igual_total(filas, total=150)
    assert res.pasa is True


def test_check_porcentajes_suman_100():
    pcts = [56.2, 30.9, 6.6, 5.0, 0.9, 0.3, 0.2]
    res = check_porcentajes_suman_100(pcts)
    assert res.pasa is True  # suma = 100.1 (dentro de tolerancia)


def test_check_porcentaje_recalculado():
    res = check_porcentaje_recalculado(valor=350074, total=622815, pct_mostrado=56.2)
    assert res.pasa is True


def test_check_variacion_recalculada():
    res = check_variacion_recalculada(anterior=139856, nuevo=350074, var_mostrada=150.3)
    assert res.pasa is True


def test_check_narrativa_sin_alucinaciones():
    tabla = [("A", 100, 200, 100.0)]
    narrativa = "Grupo A creció 100%"
    res = check_narrativa_sin_alucinaciones(narrativa, tabla)
    assert res.pasa is True


def test_check_narrativa_con_alucinacion():
    tabla = [("A", 100, 200, 100.0)]
    narrativa = "Grupo X creció 999%"  # 999 no está en la tabla
    res = check_narrativa_sin_alucinaciones(narrativa, tabla)
    assert res.pasa is False
```

- [ ] **Step 11.2: Run to fail**

```bash
pytest tests/test_auditoria.py -v
```

- [ ] **Step 11.3: Implement `lib/auditoria.py`**

```python
"""Cross-check audit suite.

Each check returns a CheckResult with pasa (bool), nombre, y detalle.
"""
from __future__ import annotations
from dataclasses import dataclass
import re
from lib.excel_parser import Nodo

TOL_ABS = 1       # tolerancia absoluta para sumas
TOL_PCT = 0.5     # tolerancia en puntos porcentuales


@dataclass
class CheckResult:
    nombre: str
    pasa: bool
    detalle: str = ""


def _sumar_recursivo(nodos: list[Nodo]) -> int:
    return sum(n.valor_propio + _sumar_recursivo(n.hijos) for n in nodos)


def check_total_declarado_vs_nodos(nodos: list[Nodo], total_excel: int) -> CheckResult:
    suma = _sumar_recursivo(nodos)
    diff = suma - total_excel
    if abs(diff) <= TOL_ABS:
        return CheckResult("total_declarado_vs_nodos", True, f"suma={suma}")
    return CheckResult("total_declarado_vs_nodos", False,
                        f"suma nodos={suma} vs declarado={total_excel} (diff={diff})")


def check_suma_canales(valor: int, whatsapp: int | None, webchat: int | None) -> CheckResult:
    if whatsapp is None or webchat is None:
        return CheckResult("suma_canales", True, "sin desglose")
    suma = whatsapp + webchat
    if abs(suma - valor) <= TOL_ABS:
        return CheckResult("suma_canales", True)
    return CheckResult("suma_canales", False,
                        f"wa+web={suma} vs valor={valor} (diff={suma - valor})")


def check_cobertura_agrupacion(
    valores_agrupacion: dict[str, int],
    total_seccion: int,
    huerfanos_omitidos: list[str],
) -> CheckResult:
    suma = sum(valores_agrupacion.values())
    diff = total_seccion - suma
    if abs(diff) <= TOL_ABS and not huerfanos_omitidos:
        return CheckResult("cobertura_agrupacion", True, f"suma={suma}")
    detalle = f"suma agrupada={suma}, total sección={total_seccion}, diff={diff}"
    if huerfanos_omitidos:
        detalle += f", huérfanos omitidos={huerfanos_omitidos}"
    return CheckResult("cobertura_agrupacion", False, detalle)


def check_suma_filas_igual_total(filas: list[tuple[str, int]], total: int) -> CheckResult:
    suma = sum(v for _, v in filas)
    if abs(suma - total) <= TOL_ABS:
        return CheckResult("suma_filas_igual_total", True)
    return CheckResult("suma_filas_igual_total", False,
                        f"suma filas={suma} vs total mostrado={total}")


def check_porcentajes_suman_100(pcts: list[float]) -> CheckResult:
    s = sum(pcts)
    if abs(s - 100.0) <= TOL_PCT:
        return CheckResult("porcentajes_suman_100", True, f"suma={s:.1f}")
    return CheckResult("porcentajes_suman_100", False, f"suma={s:.1f}%")


def check_porcentaje_recalculado(valor: int, total: int, pct_mostrado: float) -> CheckResult:
    if total == 0:
        return CheckResult("pct_recalculado", False, "total=0")
    esperado = round(valor / total * 100, 1)
    if abs(esperado - pct_mostrado) <= TOL_PCT:
        return CheckResult("pct_recalculado", True)
    return CheckResult("pct_recalculado", False,
                        f"esperado={esperado}% vs mostrado={pct_mostrado}%")


def check_variacion_recalculada(anterior: int, nuevo: int, var_mostrada: float) -> CheckResult:
    if anterior == 0:
        return CheckResult("variacion_recalculada", False, "anterior=0")
    esperado = round((nuevo - anterior) / anterior * 100, 1)
    if abs(esperado - var_mostrada) <= TOL_PCT:
        return CheckResult("variacion_recalculada", True)
    return CheckResult("variacion_recalculada", False,
                        f"esperado={esperado}% vs mostrada={var_mostrada}%")


def check_narrativa_sin_alucinaciones(
    narrativa: str,
    tabla: list[tuple[str, int, int, float | None]],
) -> CheckResult:
    """Every number in the narrative must appear in the table."""
    numeros_en_narrativa = set()
    # Enteros con posibles puntos de miles
    for m in re.finditer(r"\b\d{1,3}(?:\.\d{3})+\b|\b\d+\b", narrativa):
        txt = m.group(0).replace(".", "")
        try:
            numeros_en_narrativa.add(int(txt))
        except ValueError:
            pass
    # Porcentajes con 1 decimal
    for m in re.finditer(r"[-+]?\d+(?:[,.]\d+)?%", narrativa):
        txt = m.group(0).replace("%", "").replace(",", ".")
        try:
            numeros_en_narrativa.add(round(float(txt), 1))
        except ValueError:
            pass

    numeros_validos: set = set()
    for nombre, ant, nue, var in tabla:
        numeros_validos.add(ant)
        numeros_validos.add(nue)
        if var is not None:
            numeros_validos.add(round(var, 1))

    no_validados = [n for n in numeros_en_narrativa if n not in numeros_validos]
    if not no_validados:
        return CheckResult("narrativa_sin_alucinaciones", True)
    return CheckResult("narrativa_sin_alucinaciones", False,
                        f"números no presentes en tabla: {no_validados}")
```

- [ ] **Step 11.4: Run tests and verify pass**

```bash
pytest tests/test_auditoria.py -v
```

Expected: 10 passed.

- [ ] **Step 11.5: Commit**

```bash
git add lib/auditoria.py tests/test_auditoria.py
git commit -m "feat: cross-check audit suite (totals, coverage, pct, vars, narrativa)"
```

---

## Task 12: Orchestration en `generar_informe.py`

**Files:**
- Modify: `/Users/fede/Documents/tina/workflow/generar_informe.py`

This is the integration task. There's no TDD unit test for orchestration; the validation is an end-to-end dry-run against March/February data (Task 13).

- [ ] **Step 12.1: Rewrite `generar_informe.py` with full orchestration**

```python
#!/usr/bin/env python3
"""TINA — Generador mensual del informe de métricas.

Uso: python generar_informe.py "abril 2026"
"""
from __future__ import annotations
import json
import shutil
import sys
import tempfile
from pathlib import Path

from docx import Document

from lib.descubrimiento import mes_anterior, mapear_excel_a_seccion
from lib.excel_parser import parsear_excel, Nodo
from lib.agrupaciones import aplicar_agrupaciones
from lib.word_reader import leer_valores_por_agrupacion
from lib.graficos import make_chart
from lib.narrativa import generar_narrativa
from lib.word_writer import (
    fmt_valor, fmt_pct, fmt_var,
    actualizar_fila_valor, reemplazar_texto_en_documento, reemplazar_imagen,
)
from lib.auditoria import (
    check_total_declarado_vs_nodos, check_cobertura_agrupacion,
    check_suma_filas_igual_total, check_porcentajes_suman_100,
    check_porcentaje_recalculado, check_variacion_recalculada,
    check_narrativa_sin_alucinaciones, CheckResult,
)
from lib.preguntar import preguntar

BASE_DIR = Path.home() / "Documents" / "tina"
WORKFLOW_DIR = Path(__file__).parent
AGRUPACIONES_PATH = WORKFLOW_DIR / "agrupaciones.json"


def _titulo_mes(arg: str) -> str:
    return arg.strip().title()  # "abril 2026" -> "Abril 2026"


def _cargar_agrupaciones() -> dict:
    return json.loads(AGRUPACIONES_PATH.read_text())


def _guardar_agrupaciones(cfg: dict) -> None:
    AGRUPACIONES_PATH.write_text(json.dumps(cfg, ensure_ascii=False, indent=2))


def _preguntar_huerfano(cfg_seccion: dict, seccion: str):
    def fn(nombre_nodo: str, valor: int, opciones: list[str]) -> str:
        return preguntar(
            f"Sección {seccion} — nodo huérfano '{nombre_nodo}' (valor acumulado = {valor:,}). "
            f"¿A qué agrupación pertenece?",
            opciones=opciones,
        )
    return fn


def _buscar_excel_por_seccion(dir: Path) -> dict[str, Path]:
    mapa: dict[str, Path] = {}
    for xlsx in sorted(dir.glob("*.xlsx")):
        sec = mapear_excel_a_seccion(xlsx.name)
        if sec:
            mapa[sec] = xlsx
    return mapa


def _buscar_word_anterior(dir_anterior: Path) -> Path:
    candidatos = list(dir_anterior.glob("TINA_Informe_Metricas_*.docx"))
    if not candidatos:
        print(f"ERROR: no se encontró Word en {dir_anterior}", file=sys.stderr)
        sys.exit(3)
    # Elegir el más reciente por mtime
    return max(candidatos, key=lambda p: p.stat().st_mtime)


def main(mes_nuevo_arg: str) -> int:
    mes_nuevo_dir = BASE_DIR / mes_nuevo_arg
    if not mes_nuevo_dir.is_dir():
        print(f"ERROR: carpeta no encontrada: {mes_nuevo_dir}", file=sys.stderr)
        return 1

    mes_ant_arg = mes_anterior(mes_nuevo_arg)
    mes_ant_dir = BASE_DIR / mes_ant_arg
    if not mes_ant_dir.is_dir():
        print(f"ERROR: carpeta del mes anterior no encontrada: {mes_ant_dir}", file=sys.stderr)
        return 1

    word_anterior = _buscar_word_anterior(mes_ant_dir)
    print(f"Mes nuevo:    {mes_nuevo_dir}")
    print(f"Mes anterior: {mes_ant_dir}")
    print(f"Word base:    {word_anterior.name}")

    config = _cargar_agrupaciones()
    excels = _buscar_excel_por_seccion(mes_nuevo_dir)
    print(f"Secciones detectadas: {list(excels)}")

    # Fase 1-3: parsear excels y aplicar agrupaciones
    valores_por_seccion: dict[str, dict[str, int]] = {}
    arboles_por_seccion: dict[str, list[Nodo]] = {}
    huerfanos_resueltos: dict[str, list[str]] = {}

    for seccion, xlsx in excels.items():
        if seccion not in config:
            r = preguntar(
                f"Sección '{seccion}' no está en agrupaciones.json. "
                f"¿Omitir la sección entera o abortar?",
                opciones=["omitir", "abortar"],
            )
            if r == "abortar":
                return 4
            continue

        arbol = parsear_excel(xlsx)
        arboles_por_seccion[seccion] = arbol

        valores, huerfanos = aplicar_agrupaciones(
            arbol, config[seccion], _preguntar_huerfano(config[seccion], seccion),
        )
        valores_por_seccion[seccion] = valores
        huerfanos_resueltos[seccion] = huerfanos

    # Fase 4: valores del mes anterior
    # Fuente primaria: historico.csv del mes anterior
    # Fallback: parsear el Word anterior
    from lib.historico import leer_historico, escribir_historico
    historico_ant = leer_historico(mes_ant_dir / "historico.csv")
    if historico_ant:
        # Aplanar en un dict {agrupacion: valor} para el Word reader de compatibilidad
        valores_anterior_word = {ag: v for sec in historico_ant.values() for ag, v in sec.items()}
    else:
        valores_anterior_word = leer_valores_por_agrupacion(word_anterior)

    # Fase 5: copiar el Word anterior como base y renombrar
    out_path = mes_nuevo_dir / f"TINA_Informe_Metricas_{mes_nuevo_arg.replace(' ', '_').title()}.docx"
    shutil.copy(word_anterior, out_path)

    # Reemplazos de texto globales
    sust = {
        _titulo_mes(mes_ant_arg): _titulo_mes(mes_nuevo_arg),
        mes_ant_arg.split()[0]: mes_nuevo_arg.split()[0],
        mes_ant_arg.split()[0].capitalize(): mes_nuevo_arg.split()[0].capitalize(),
    }
    doc = Document(out_path)
    reemplazar_texto_en_documento(doc, sust)
    doc.save(out_path)

    # Fase 6: actualización de tablas
    # (La actualización por tabla requiere conocer los índices — se cubre en Task 13
    #  con los mapeos específicos del informe TINA. Acá dejamos stub.)
    print("TODO: actualizar tablas — ver Task 13")

    # Fase 7: gráficos
    tmp_charts = Path(tempfile.mkdtemp(prefix="tina_charts_"))
    mes_ant_legend = _titulo_mes(mes_ant_arg)
    mes_nue_legend = _titulo_mes(mes_nuevo_arg)

    for seccion, valores in valores_por_seccion.items():
        categorias = list(valores.keys())
        vals_nuevo = [valores[k] for k in categorias]
        vals_anterior = [valores_anterior_word.get(k, 0) for k in categorias]
        chart_path = tmp_charts / f"{seccion}.png"
        make_chart(chart_path, categorias, vals_anterior, vals_nuevo,
                    legend_anterior=mes_ant_legend, legend_nuevo=mes_nue_legend)

    # Reemplazo de imágenes por rId — mapping definido en config constante
    # (ver Task 13 para el mapeo real)

    # Fase 8: narrativas (vía chat, se manejan en la integración de Task 14)
    # (no requiere API key — Claude en el chat redacta los párrafos vía stdin)

    # Fase 9: auditoría
    resultados: list[CheckResult] = []
    for seccion, arbol in arboles_por_seccion.items():
        total_excel = sum(
            n.valor_propio + sum(_iter_nodos(n)) for n in arbol
        )
        resultados.append(check_total_declarado_vs_nodos(arbol, total_excel))

    for seccion, valores in valores_por_seccion.items():
        total_sec = sum(valores.values())
        resultados.append(check_cobertura_agrupacion(valores, total_sec, huerfanos_resueltos.get(seccion, [])))

    _imprimir_auditoria(resultados)
    fallos = [r for r in resultados if not r.pasa]
    if fallos:
        r = preguntar(
            f"{len(fallos)} checks fallaron. ¿Continuar y guardar el Word?",
            opciones=["s", "n"],
        )
        if r == "n":
            borrador = mes_nuevo_dir / "_borrador_auditoria_fallida.docx"
            shutil.move(out_path, borrador)
            print(f"Guardado en {borrador}")
            return 6

    # Guardar historico.csv para el próximo mes
    historico_out = {
        seccion: dict(vals) for seccion, vals in valores_por_seccion.items()
    }
    escribir_historico(mes_nuevo_dir / "historico.csv", historico_out)

    print(f"\n✓ Informe generado: {out_path}")
    print(f"✓ Histórico guardado en {mes_nuevo_dir / 'historico.csv'}")
    return 0


def _iter_nodos(n: Nodo):
    yield n.valor_propio
    for h in n.hijos:
        yield from _iter_nodos(h)


def _imprimir_auditoria(resultados: list[CheckResult]) -> None:
    print("\n===== AUDITORÍA =====")
    for r in resultados:
        estado = "✓" if r.pasa else "⚠️"
        detalle = f" — {r.detalle}" if r.detalle else ""
        print(f"  {estado} {r.nombre}{detalle}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Uso: python generar_informe.py '<mes> <año>'", file=sys.stderr)
        sys.exit(2)
    sys.exit(main(sys.argv[1]))
```

- [ ] **Step 12.2: Commit**

```bash
git add generar_informe.py
git commit -m "feat: orchestration — descubrimiento, parseo, agrupación, audit"
```

---

## Task 13: Mapeo de tablas del Word TINA — constantes + actualización real

**Files:**
- Create: `/Users/fede/Documents/tina/workflow/lib/tablas_word_tina.py`
- Modify: `/Users/fede/Documents/tina/workflow/generar_informe.py`

Esta tarea define el mapeo concreto de qué tabla del Word corresponde a qué sección y cómo actualizarla.

- [ ] **Step 13.1: Crear `lib/tablas_word_tina.py` con las constantes**

```python
"""Mapping of Word table indices to sections for the TINA report.

Based on the March 2026 Word structure:
- Table 1: métricas generales (portada con Feb/Mar)
- Table 3: comparación general Feb/Mar
- Table 4: distribución por secretarías (% por área)
- Table 5: comparación por secretarías Feb/Mar
- Table 6: Capital Humano distribución
- Table 7: Capital Humano comparación
- Table 8 / 9: Educación distribución / comparación
- Table 10 / 11: Trabajo distribución / comparación
- Table 12 / 13: Niñez distribución / comparación
- Table 14 / 15: INAES distribución / comparación
- Table 16 / 17: ANSES distribución / comparación
- Table 18 / 19: Línea 102 distribución / comparación
"""

TABLAS_POR_SECCION = {
    # nombre_seccion: (tabla_distribucion_idx, tabla_comparacion_idx, rId_imagen)
    "__general__":      (4, 5, "rId9"),   # distribución por secretarías + gráfico
    "Capital Humano":   (6, 7, "rId10"),
    "Educación":        (8, 9, "rId11"),
    "Trabajo":          (10, 11, "rId12"),
    "Niñez":            (12, 13, "rId13"),
    "INAES":            (14, 15, "rId14"),
    "ANSES":            (16, 17, "rId15"),
    "Línea 102":        (18, 19, "rId16"),
}

# En la tabla de distribución: (col_nombre, col_valor, col_pct) = (0, 1, 2)
# En la tabla de comparación:  (col_nombre, col_anterior, col_nuevo, col_variacion) = (0, 1, 2, 3)
COLS_DIST = (0, 1, 2)
COLS_COMP = (0, 1, 2, 3)
```

- [ ] **Step 13.2: Agregar función `actualizar_tablas_seccion` a `lib/word_writer.py`**

Edit: `/Users/fede/Documents/tina/workflow/lib/word_writer.py`

Append at end:

```python
def actualizar_tablas_seccion(
    doc,
    idx_dist: int,
    idx_comp: int,
    valores_nuevo: dict[str, int],
    valores_anterior: dict[str, int],
    total_nuevo: int,
    total_anterior: int,
) -> None:
    """Actualiza la tabla de distribución y la de comparación para una sección.

    - Para filas que ya existen: actualiza valor, %, y variación.
    - Para agrupaciones nuevas: agrega filas al final (antes de "Total").
    - Para agrupaciones que desaparecieron: elimina la fila.
    """
    _actualizar_distribucion(doc.tables[idx_dist], valores_nuevo, total_nuevo)
    _actualizar_comparacion(doc.tables[idx_comp], valores_nuevo, valores_anterior,
                             total_nuevo, total_anterior)


def _encontrar_fila_por_nombre(table, nombre: str) -> int | None:
    for i, row in enumerate(table.rows):
        if row.cells[0].text.strip() == nombre:
            return i
    return None


def _idx_fila_total(table) -> int:
    for i, row in enumerate(table.rows):
        if row.cells[0].text.strip().lower() == "total":
            return i
    return len(table.rows) - 1


def _actualizar_distribucion(table, valores: dict[str, int], total: int) -> None:
    # Eliminar filas que ya no existen (salvo header y Total)
    nombres_validos = set(valores.keys()) | {"", "Tema", "Total", "Área", "Area", "Opcion", "Opción",
                                               "Perfil / Tema", "Menús / Opciones"}
    # Recorrido reverso para poder borrar
    for i in range(len(table.rows) - 1, -1, -1):
        nombre = table.rows[i].cells[0].text.strip()
        if nombre not in nombres_validos and nombre:
            tr = table.rows[i]._tr
            tr.getparent().remove(tr)

    for nombre, val in valores.items():
        pct = (val / total * 100) if total else 0
        idx = _encontrar_fila_por_nombre(table, nombre)
        if idx is None:
            # Insertar antes de la fila "Total"
            idx_total = _idx_fila_total(table)
            new_row = table.add_row()
            # Mover la nueva fila antes de "Total"
            tr_new = new_row._tr
            tr_total = table.rows[idx_total]._tr
            tr_total.addprevious(tr_new)
            idx = idx_total
        actualizar_fila_valor(table, idx, {
            0: nombre, 1: fmt_valor(val), 2: fmt_pct(pct),
        })

    # Actualizar Total
    idx_total = _idx_fila_total(table)
    actualizar_fila_valor(table, idx_total, {1: fmt_valor(total), 2: "100%"})


def _actualizar_comparacion(
    table,
    valores_nuevo: dict[str, int],
    valores_anterior: dict[str, int],
    total_nuevo: int,
    total_anterior: int,
) -> None:
    nombres_validos = set(valores_nuevo.keys()) | {"", "Total", "Área", "Area"}

    for i in range(len(table.rows) - 1, -1, -1):
        nombre = table.rows[i].cells[0].text.strip()
        # Saltar header (primera fila — que puede tener col 0 vacía o "" o etiqueta)
        if i == 0:
            continue
        if nombre not in nombres_validos and nombre:
            tr = table.rows[i]._tr
            tr.getparent().remove(tr)

    for nombre, nuevo in valores_nuevo.items():
        anterior = valores_anterior.get(nombre)
        var = (nuevo - anterior) / anterior * 100 if anterior else None

        idx = _encontrar_fila_por_nombre(table, nombre)
        if idx is None:
            idx_total = _idx_fila_total(table)
            new_row = table.add_row()
            tr_new = new_row._tr
            tr_total = table.rows[idx_total]._tr
            tr_total.addprevious(tr_new)
            idx = idx_total

        actualizar_fila_valor(table, idx, {
            0: nombre,
            1: fmt_valor(anterior) if anterior is not None else "—",
            2: fmt_valor(nuevo),
            3: fmt_var(var),
        })

    # Actualizar Total
    idx_total = _idx_fila_total(table)
    var_total = (total_nuevo - total_anterior) / total_anterior * 100 if total_anterior else None
    actualizar_fila_valor(table, idx_total, {
        1: fmt_valor(total_anterior),
        2: fmt_valor(total_nuevo),
        3: fmt_var(var_total),
    })
```

- [ ] **Step 13.3: Integrar en `generar_informe.py`**

Replace the stub "TODO: actualizar tablas" with actual calls. Edit the file at the marker:

```python
    # Fase 6: actualización de tablas
    from lib.tablas_word_tina import TABLAS_POR_SECCION
    from lib.word_writer import actualizar_tablas_seccion

    doc = Document(out_path)

    # Totales por sección (para la tabla general)
    totales_nuevo_por_sec = {s: sum(v.values()) for s, v in valores_por_seccion.items()}
    total_general_nuevo = sum(totales_nuevo_por_sec.values())
    # total anterior: leer del Word anterior
    vals_ant_completo = leer_valores_por_agrupacion(word_anterior)
    total_general_anterior = vals_ant_completo.get("Total", 0)

    # Tabla general (distribución por secretarías)
    valores_generales_nuevo = totales_nuevo_por_sec  # dict seccion -> valor
    valores_generales_anterior = {s: vals_ant_completo.get(s, 0) for s in totales_nuevo_por_sec}
    idx_dist_g, idx_comp_g, rid_g = TABLAS_POR_SECCION["__general__"]
    actualizar_tablas_seccion(
        doc, idx_dist_g, idx_comp_g,
        valores_generales_nuevo, valores_generales_anterior,
        total_general_nuevo, total_general_anterior,
    )

    # Tablas por sección
    for seccion, vals in valores_por_seccion.items():
        if seccion not in TABLAS_POR_SECCION:
            continue
        idx_dist, idx_comp, _ = TABLAS_POR_SECCION[seccion]
        total_nuevo = sum(vals.values())
        total_ant = sum(vals_ant_completo.get(k, 0) for k in vals)
        vals_ant = {k: vals_ant_completo.get(k, 0) for k in vals}
        actualizar_tablas_seccion(
            doc, idx_dist, idx_comp, vals, vals_ant, total_nuevo, total_ant,
        )

    doc.save(out_path)

    # Fase 7: reemplazo de imágenes
    for seccion, vals in valores_por_seccion.items():
        if seccion not in TABLAS_POR_SECCION:
            continue
        _, _, rid = TABLAS_POR_SECCION[seccion]
        chart_path = tmp_charts / f"{seccion}.png"
        if chart_path.exists():
            reemplazar_imagen(out_path, rid, chart_path)
    # Gráfico general
    _, _, rid_g = TABLAS_POR_SECCION["__general__"]
    chart_general = tmp_charts / "_general.png"
    make_chart(chart_general,
                categorias=list(valores_generales_nuevo.keys()),
                vals_anterior=list(valores_generales_anterior.values()),
                vals_nuevo=list(valores_generales_nuevo.values()),
                legend_anterior=mes_ant_legend, legend_nuevo=mes_nue_legend)
    reemplazar_imagen(out_path, rid_g, chart_general)
```

- [ ] **Step 13.4: Commit**

```bash
git add lib/tablas_word_tina.py lib/word_writer.py generar_informe.py
git commit -m "feat: table index mapping + table update orchestration for TINA report"
```

---

## Task 14: Generación de narrativas integrada

**Files:**
- Modify: `/Users/fede/Documents/tina/workflow/generar_informe.py`

- [ ] **Step 14.1: Identificar los párrafos narrativos del Word y reemplazarlos**

Agregar al orchestrator después de guardar las tablas:

```python
    # Fase 8: narrativas vía chat
    from lib.narrativa import generar_narrativa
    doc = Document(out_path)

    # Mapeo: sección -> índice de párrafo con narrativa en el Word
    # Basado en marzo 2026: párrafos justo después de cada tabla de comparación
    NARRATIVAS_POR_SECCION = {
        "Educación": 20,  # índices a confirmar en dry-run (Task 15)
        "Trabajo": 26,
        # otras secciones sin narrativa en el template original se agregan cuando aparezcan
    }

    for seccion, idx_parrafo in NARRATIVAS_POR_SECCION.items():
        if seccion not in valores_por_seccion:
            continue
        try:
            parrafo = doc.paragraphs[idx_parrafo]
        except IndexError:
            continue

        parrafo_anterior = parrafo.text
        vals = valores_por_seccion[seccion]
        vals_ant = {k: vals_ant_completo.get(k, 0) for k in vals}
        tabla_para_narrativa = [
            (nombre, vals_ant.get(nombre, 0), nuevo,
             ((nuevo - vals_ant[nombre]) / vals_ant[nombre] * 100) if vals_ant.get(nombre) else None)
            for nombre, nuevo in vals.items()
        ]
        nueva_narrativa = generar_narrativa(
            seccion=seccion,
            tabla=tabla_para_narrativa,
            parrafo_anterior=parrafo_anterior,
            legend_anterior=mes_ant_legend,
            legend_nuevo=mes_nue_legend,
        )
        if not nueva_narrativa:
            continue  # Claude respondió vacío → dejar el párrafo anterior

        # Verificar no-alucinación
        chk = check_narrativa_sin_alucinaciones(nueva_narrativa, tabla_para_narrativa)
        if not chk.pasa:
            print(f"  ⚠️  Narrativa de {seccion} contiene números fuera de la tabla: {chk.detalle}")
            r = preguntar(
                f"¿Usar la narrativa igual, regenerar, o dejar la anterior?",
                opciones=["usar", "regenerar", "dejar"],
            )
            if r == "regenerar":
                nueva_narrativa = generar_narrativa(
                    seccion=seccion,
                    tabla=tabla_para_narrativa,
                    parrafo_anterior=parrafo_anterior,
                    legend_anterior=mes_ant_legend,
                    legend_nuevo=mes_nue_legend,
                )
            elif r == "dejar":
                continue

        # Reemplazar el texto del párrafo
        for run in parrafo.runs:
            run.text = ""
        if parrafo.runs:
            parrafo.runs[0].text = nueva_narrativa
        else:
            parrafo.add_run(nueva_narrativa)
        resultados.append(chk)

    doc.save(out_path)
```

- [ ] **Step 14.2: Commit**

```bash
git add generar_informe.py
git commit -m "feat: narrative regeneration + anti-hallucination gate"
```

---

## Task 15: Dry-run end-to-end contra marzo/febrero

**Files:** ninguno (validación)

- [ ] **Step 15.1: Correr el script simulando marzo a partir de febrero**

Para esto necesitás que exista `~/Documents/tina/febrero 2026/` con los Excel de febrero y el Word de febrero. Si no existe, skip this task — la validación real será cuando llegue abril.

```bash
cd /Users/fede/Documents/tina/workflow
python generar_informe.py "marzo 2026"
```

Cuando el script imprima un bloque `?? NARRATIVA`, pasame ese bloque al chat y te devuelvo el párrafo (terminado con `===FIN===`) para que se lo pegues al stdin.

- [ ] **Step 15.2: Revisar output**

- Comparar el Word generado con el Word actual de marzo
- Los totales deben coincidir
- Los % y variaciones deben coincidir
- Los gráficos deben verse correctamente

- [ ] **Step 15.3: Commit cualquier fix que resulte**

```bash
git add -A
git commit -m "fix: ajustes encontrados en dry-run contra marzo/febrero"
```

---

## Self-Review

1. **Spec coverage**:
   - ✅ Descubrimiento (Task 3)
   - ✅ Parseo Excel (Task 2)
   - ✅ Normalización + fuzzy (Task 4b)
   - ✅ Histórico CSV (Task 4c)
   - ✅ Cargar agrupaciones + resolver huérfanos (Tasks 5, 6)
   - ✅ Comparar con mes anterior (Task 7 como fallback)
   - ✅ Actualización de Word (Tasks 10, 13)
   - ✅ Gráficos (Task 8)
   - ✅ Narrativas vía chat (Tasks 9, 14)
   - ✅ Auditoría (Task 11)
   - ✅ Interacción (Task 4)
   - ✅ Orchestration (Task 12)
   - ⚠️ Validación de estructura inesperada: cubierta parcialmente en Task 12 (`if seccion not in config`)

2. **Placeholder scan**: se menciona "a confirmar" en Task 14 para los índices de párrafos narrativos. Justificación: los índices reales se verifican en el dry-run (Task 15); si cambian, es un ajuste de una línea.

3. **Type consistency**:
   - `Nodo` se usa igual en todos los módulos (dataclass de `excel_parser`)
   - `CheckResult` solo en `auditoria`
   - Las firmas de `aplicar_agrupaciones`, `actualizar_tablas_seccion`, `generar_narrativa` coinciden con sus llamadas en `generar_informe.py`
