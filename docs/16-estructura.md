# Mapa del código

Una página para saber **dónde está cada cosa**. Regla general: lo que no depende de Svelte ni del navegador es TypeScript puro y tiene pruebas (`*.test.ts` junto al archivo); lo que se ve es Svelte y solo orquesta.

```
src/
  main.ts, App.svelte, app.css   Arranque y composición de la interfaz
  locales/*.json                 Textos de la interfaz (7 idiomas; es.json es la fuente)
  assets/                        Logo, fuentes, tramas, texturas y stock (Vite los descubre solos)
  lib/
    model/       DATOS Y LÓGICA PURA (sin Svelte, excepto el store)
      types.ts            Documento → Páginas → Objetos
      defaults.ts         Fábricas y valores por defecto
      store.svelte.ts     El estado del editor (`editor`) y TODAS las operaciones; va en secciones
      history.ts          Deshacer/rehacer (patrón Command)
      geometry.ts         Geometría básica (clamp, punto en polígono, cajas rotadas)
      panelGeometry.ts    Viñetas: vértices, capas, contención
      polyBool.ts         Unir/intersectar/restar viñetas
      layout.ts           Maquetación profesional: PPI, márgenes, sangrado, libro/doble página
      gutters.ts, grid.ts, distribute.ts, order.ts, style.ts, globals.ts, scale.ts,
      balloonLinks.ts, panelOps.ts, units.ts, ids.ts
    render/      CÓMO SE DIBUJA (cálculos puros salvo *.svelte.ts)
      balloon.ts, balloonShapes.ts   Globos y colas
      patterns.ts, textures.ts, paint.ts, dotGradient.ts   Tramas, texturas, rellenos
      textLayout.ts, objectText.ts, richText.ts, contourText.ts, textWarp.ts   Texto
      imageFx.ts, blend.ts, flip.ts, color.ts, panelShape.ts
      fonts.svelte.ts, userFonts.svelte.ts, fontFiles.ts, patternNames.svelte.ts
    components/  INTERFAZ SVELTE
      canvas/     Lienzo y dibujo: Canvas (interacción), PageContent (★ único renderizador),
                  PageSvg, ObjectView y objects/ (una vista por tipo de objeto)
      shell/      Marco de la app: MenuBar, Toolbar, StatusBar, MobileApp
      panels/     Paneles laterales: PageList, ResourcePanel(+Preview), Inspector(+InspSection), LayersPanel
      dialogs/    Ventanas modales (*Dialog), ImageEditor y DocBody
      fields/     Campos reutilizables del inspector (número, color, rango, relleno, degradado, TextEdit, TypographyFields, IconBtn, Ribbon, Mini*, ColorChip, FillRow…)
      ui/         Piezas genéricas: Dialog, Sheet, Splitter, SelectPopup, ContextMenu, Icon…
    app/         Estado y servicios de la aplicación (no del documento)
      actions.ts          Lista única de comandos: alimenta menús, atajos y barra
      prefs.ts, config.ts, appearance, density, device, uiSizes, viewMode, collapse
      downloads, notices, json.ts   Avisos y descargas en línea (JSON validado)
      fileDrop.ts, resourceDrag, imageEditor, contextMenu, assetFilter, quality
    io/          ARCHIVOS Y EXPORTACIÓN
      cfast.ts            Formato de proyecto (ZIP: project.json + assets/)
      platform.ts         Tauri o navegador (abrir, guardar, arrastrar, cerrar)
      render.ts           Rasteriza una página: PageContent → SVG → canvas
      exporters.ts        PNG, PDF, PDF de impresión CMYK, TIFF, CBZ
      pdf.ts, cmyk.ts, pngmeta.ts, images.ts, templates.ts, fileActions.ts,
      textCsv.ts          Textos ↔ CSV (corregir/traducir fuera de la app)
      svgShape.ts         Contorno de un SVG como polígono (forma de viñeta/globo)
    resources/   Contenido ofrecido en el panel derecho
      registry.ts         Pestañas e ítems como datos
      patternLib.ts, patternFiles.ts, stock.ts, stockTree.ts, names.ts
    imageedit/   Editor de imágenes: pixels.ts (algoritmos), brushes.ts, proxy.ts (calidades)
    i18n/        core.ts (lógica pura), index.svelte.ts (idioma activo), locales.ts, markdown.ts
src-tauri/       Rust: ventana, plugins, apertura de .cfast desde el sistema
docs/            Esta documentación
```

## Reglas de la casa

1. **El documento es solo datos.** Nada de estado de dibujo dentro de `doc`.
2. **Un solo renderizador** (`PageContent`): lienzo, miniaturas y exportación dibujan igual.
3. **Todo lo deshacible pasa por `history`** (`editor.patch`, `commit`…).
4. **Lógica pura fuera de los componentes.** Si algo se puede probar con node, vive en `model/`, `render/` o `io/`.
5. **Una función, un lugar.** Antes de escribir un ayudante (clamp, punto en polígono, color→RGB, nombre limpio, isRecord…) busca si ya existe: `model/geometry.ts`, `render/color.ts`, `resources/names.ts`, `app/json.ts`.
6. **Textos de interfaz** solo en `src/locales/*.json`; `i18n.test.ts` comprueba que los 7 idiomas tengan las mismas claves.
