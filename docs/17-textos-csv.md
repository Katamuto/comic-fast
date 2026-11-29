# Textos en CSV (corregir y traducir fuera de la app)

**Archivo → Exportar textos a CSV…** guarda todos los globos y cuadros de texto en una tabla. **Archivo → Importar textos desde CSV…** lee la tabla y sustituye los textos. La importación es **una sola acción deshacible** (Ctrl+Z).

## Columnas

| Columna | Contenido |
|---|---|
| `id` | Identificador estable del objeto. **No lo cambies**: es lo que enlaza cada fila con su globo. |
| `page` | Número de página (desde 1). Orientativo. |
| `n` | Orden de lectura dentro de la página (de arriba abajo, de izquierda a derecha). Orientativo. |
| `type` | `balloon` (globo) o `text` (cuadro de texto). |
| `text` | El texto. **Es lo único que se lee al importar** (junto con `id`). |

Puedes añadir columnas propias (original, notas, traductor…): se ignoran al importar.

## Reglas

- Solo se exportan los textos con contenido y de las páginas del cómic (no de la página de estilo).
- Saltos de línea dentro de un texto: van entre comillas, como hace cualquier hoja de cálculo.
- Separador: `;` para es/pt/fr (lo que espera Excel en esas regiones) y `,` para el resto. Al importar se detecta solo (`,` `;` o tabulador).
- Codificación UTF-8 con BOM (tildes y alfabetos asiáticos se ven bien en Excel).
- Una fila sin `id` (añadida a mano) se busca por `page` + `n`. Las filas que no coinciden con nada se ignoran y se listan por número de línea.
- Si el texto cambia, el formato por partes (negrita, color de una palabra…) se conserva solo si el nuevo texto tiene **la misma longitud**; si no, se descarta (aparece un aviso con cuántos). El formato general del globo no cambia.
- Los globos reajustan el tamaño de letra solos al nuevo texto.

## Código

`src/lib/io/textCsv.ts` (lógica pura con pruebas: extraer, CSV, planificar la importación), `editor.setTexts()` en `store.svelte.ts` (aplica todo como una acción) y `exportTextsCsv` / `importTextsCsv` en `io/fileActions.ts`. Textos: claves `csv.*` de `src/locales/*.json`.
