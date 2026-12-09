# Formas desde SVG, doble página en PNG e inspector

## Contorno desde un SVG (viñetas y globos con forma propia)

- **Con un objeto seleccionado:** en el inspector, sección *Forma*, botón **«Contorno desde SVG…»** (viñeta o globo).
- **Desde el menú Edición:** «Viñeta con contorno SVG…» y «Globo con contorno SVG…». Si no hay una viñeta/globo seleccionado, crean uno nuevo en el centro de la página con esa forma.

Qué hace:

1. Lee el SVG (path, polygon, polyline, rect —también redondeado—, circle y ellipse; respeta `transform`, incluidos los de los grupos; ignora `defs`, `clipPath`, máscaras, texto e imágenes).
2. Aplana curvas y arcos, elige el **contorno cerrado de mayor área** y lo simplifica (máx. 160 vértices).
3. Ajusta la caja del objeto a la **proporción del dibujo** (sin salirse de su tamaño actual y manteniendo el centro).
   - **Viñeta:** pasa a polígono (`shape: 'poly'`); se pueden seguir moviendo vértices a mano. Las capas de imagen acompañan el cambio de tamaño.
   - **Globo:** estilo **«Personalizado (SVG)»** (`style: 'custom'`, vértices en `shape`). Mantiene cola, enlace y ajuste de texto al contorno. Cambiar el estilo vuelve a una forma del programa.

Consejos: usa un SVG con la silueta como forma cerrada (un solo `path` es lo mejor); los agujeros y las demás piezas se ignoran. La cola de un globo sale desde su centro, así que formas muy cóncavas (donde el centro queda fuera del dibujo) pueden quedarse sin cola. Si el SVG no tiene ninguna forma cerrada, la app lo avisa.

Código: `io/svgShape.ts` (lógica pura con pruebas), `editor.setPanelOutline()` / `setBalloonOutline()` (una acción deshacible), `importSvgOutline()` en `io/fileActions.ts`, `customPoly()` en `render/balloonShapes.ts`.

## PNG de doble página

Con el libro activo (Maquetación → libro) y las dos páginas visibles juntas (**Ver → Doble página**):

- **Archivo → Exportar página como PNG** (Ctrl+E) exporta **la doble página completa** en una sola imagen.
- En **Exportar…** (formato PNG) hay una casilla «Doble página» (marcada por omisión si se están viendo juntas) y se puede activar aunque no se vea la doble.

El sangrado, si se activa, va solo por fuera (no en el lomo). Los objetos que cruzan el lomo salen continuos. El PPI y los límites del lienzo funcionan igual (si la imagen sería demasiado grande, se baja el PPI y se avisa). El archivo se llama `título-doble-3-4.png`.

Código: `spreadPages` / `spreadPlan` / `spreadSlices` en `model/layout.ts`, `renderSpreadSafe` en `io/render.ts`, opción `spread` en `io/exporters.ts`.

## Inspector reorganizado

Todos los objetos empiezan con **Posición y tamaño** (X, Y, ancho, alto, giro). Después, por tipo, siempre en el mismo orden «qué es → cómo se ve»:

| Objeto | Secciones |
|---|---|
| Viñeta | Forma · Relleno y borde · Capas |
| Imagen | Imagen (voltear/editar) · Apariencia (opacidad, mezcla) · Filtros |
| Globo | Texto · Tipografía (fuente, tamaño, alineación, negrita/cursiva/vertical, color, margen) · Forma · Relleno y borde · Cola · Encadenar |
| Texto | Texto · Tipografía (+ rol) · Colores · Deformar |
| Trama | Trama · Colores · Apariencia |

Al final, **Distorsión** (cerrada por omisión). Las secciones recuerdan si estaban abiertas. El cuadro de texto y la tipografía, que antes estaban duplicados en globos y textos, son ahora `fields/TextEdit.svelte` y `fields/TypographyFields.svelte`.
