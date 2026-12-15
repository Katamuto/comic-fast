# Interfaz compacta e inspector de iconos

## Inspector tipo «editor de texto»

Cada sección del inspector contiene **barras de controles** (`Ribbon`) con botones de icono, campos numéricos con icono y deslizadores en línea. El **nombre de cada control está en su tooltip** (y en su `aria-label`). Las barras saltan de renglón cuando no caben.

| Sección | Qué hay (de izquierda a derecha) |
|---|---|
| Posición y tamaño (todos) | X · Y · ancho ↔ · alto ↕ · giro ⟳ — en una sola barra |
| Texto (globo, texto) | Cuadro de texto + barra de formato por partes: **B** *I* <u>U</u> ~~S~~ ⌫ · color · fuente (resalta el borde si hay selección) |
| Tipografía | Fuente · tamaño · gestor de fuentes / **B** *I* vertical · alinear (izq, centro, der, justificar) · color |
| Forma (viñeta, globo) | Selector de forma o estilo · botón «contorno desde SVG» |
| Relleno y borde | Relleno (color + transparencia + botón degradado) / borde · grosor · mezcla |
| Imagen | Voltear H/V · editar / opacidad · mezcla |
| Trama | Tipo / escala · cantidad · variar (dado) / colores / opacidad · mezcla |
| Cola, Encadenar, Deformar, Distorsión | Deslizadores con icono y selectores compactos (cerradas por omisión) |

El candado de bloqueo es un botón de icono junto al título. Los textos de ayuda largos se ocultan en la densidad mínima.

Componentes (todos en `src/lib/components/fields/`): `IconBtn`, `IconGroup` (botones pegados), `Ribbon` (fila), `MiniNumber`, `MiniRange`, `MiniSelect`, `ColorChip`, `FillRow`, y los ya existentes `TextEdit`, `TypographyFields`, `RichBar`, `BlendField` (ahora compactos). `InspSection` admite un icono por sección. Para un control nuevo: usa `Mini*` o `IconBtn`, ponle `title` y un icono en `ui/Icon.svelte`.

## Densidad de la interfaz

Tres niveles, que cambian el espacio de paneles, barras y controles:

| | Normal | Compacta | Mínima |
|---|---|---|---|
| Panel de páginas / recursos | 13,5 / 22,5 rem | 10,5 / 18 rem | 7,5 / 15 rem |
| Barra de menús / estado | 2,3 / 1,8 rem | 1,95 / 1,55 rem | 1,7 / 1,35 rem |
| Botones de herramientas | 2,5 rem | 2,05 rem | 1,85 rem |
| Controles del inspector | 1,9 rem | 1,65 rem | 1,5 rem |
| Otros | — | — | Títulos de sección solo con icono; sin ayudas largas; barra de estado solo con mensajes |

- **Cómo cambiarla:** botón de la barra de menús (recorre normal → compacta → mínima) o **Ver → Interfaz compacta / mínima**.
- **Primer arranque:** si aún no se ha elegido, se sugiere según la ventana (menos de 800 px de alto o 1280 de ancho → compacta; menos de 600 de alto o 900 de ancho → mínima). Se recuerda entre sesiones.
- **Escala del texto:** además de la densidad, **Ver → Texto más pequeño** ahora llega hasta 80 % (antes 100 %).
- Los anchos de los paneles que se ajusten arrastrando siguen mandando sobre la densidad.

Código: `app/density.ts` (lógica pura con pruebas), `appearance.svelte.ts` (estado), variables `--d-*` en `app.css`.
