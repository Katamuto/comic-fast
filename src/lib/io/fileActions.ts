/**
 * Acciones de archivo de alto nivel (nuevo, abrir, guardar, importar, exportar).
 * Une el editor con la capa de IO y muestra errores al usuario.
 */
import { editor } from '../model/store.svelte';
import type { Asset } from '../model/types';
import { decodeProject, encodeProject } from './cfast';
import type { PageFailure } from './render';
import { exportCbz, exportPagePng, exportPdf, exportPrintPdf, exportTiffZip, planFor, spreadOf, type ExportOptions } from './exporters';
import { IMAGE_EXTENSIONS, mimeFromName } from './images';
import { t, errorText, i18n } from '../i18n/index.svelte';
import { userFonts } from '../render/userFonts.svelte';
import { FONT_EXTENSIONS } from '../render/fontFiles';
import { outlineFromSvg } from './svgShape';
import { balloon, panel } from '../model/defaults';
import { csvSeparatorFor, extractTexts, planImport, toCsv } from './textCsv';
import { readTemplate, templateName, type TemplateDef } from './templates';
import { alertDialog, confirmDialog, openFiles, readDroppedFile, saveFile, takeOpenedFiles, type FileFilter } from './platform';

const cfastFilter = (): FileFilter[] => [{ name: t('file.filter.project'), extensions: ['cfast'] }];
const imagesFilter = (): FileFilter[] => [{ name: t('file.filter.images'), extensions: IMAGE_EXTENSIONS }];

async function guarded(fn: () => Promise<void>): Promise<void> {
  if (editor.busy) return;
  editor.busy = true;
  try {
    await fn();
  } catch (err) {
    editor.status = '';
    await alertDialog(errorText(err));
  } finally {
    editor.busy = false;
  }
}

async function confirmDiscard(): Promise<boolean> {
  return !editor.dirty || confirmDialog(t('confirm.discard'));
}

const baseTitle = () => editor.doc.title.trim() || t('doc.untitled');

export async function newProject(): Promise<void> {
  if (await confirmDiscard()) editor.newProject();
}

/** Proyecto nuevo a partir de una plantilla: se abre sin guardar (Guardar pedirá nombre). */
export function newFromTemplate(tpl: TemplateDef): Promise<void> {
  return guarded(async () => {
    if (!(await confirmDiscard())) return;
    const { doc, assets, fonts } = await readTemplate(tpl);
    const name = templateName(tpl, i18n.lang);
    doc.title = name;
    editor.loadProject(doc, assets, null, name, fonts);
    editor.status = t('tpl.created', { name });
  });
}

export function openProject(): Promise<void> {
  return guarded(async () => {
    if (!(await confirmDiscard())) return;
    const [file] = await openFiles(cfastFilter(), false);
    if (!file) return;
    const { doc, assets, fonts } = decodeProject(file.bytes);
    editor.loadProject(doc, assets, file.path, file.name, fonts);
    editor.status = t('status.opened', { name: file.name });
  });
}

const isProject = (name: string) => /\.cfast$/i.test(name);
const fileName = (p: string) => p.split(/[\\/]/).pop() ?? p;

/** Abre un proyecto ya leído, avisando si hay cambios sin guardar. */
async function openProjectBytes(name: string, bytes: Uint8Array, path: string | null): Promise<void> {
  if (!(await confirmDiscard())) return;
  const { doc, assets, fonts } = decodeProject(bytes);
  editor.loadProject(doc, assets, path, name, fonts);
  editor.status = t('status.opened', { name });
}

/** Un .cfast soltado sobre la ventana: ofrece abrirlo para editarlo. */
export function offerOpenProject(name: string, read: () => Promise<Uint8Array>, path: string | null): Promise<void> {
  return guarded(async () => {
    if (!(await confirmDialog(t('drop.openProject', { name })))) return;
    await openProjectBytes(name, await read(), path);
  });
}

/** Abre los proyectos con los que el sistema lanzó la app (doble clic en el archivo). Abre el primero. */
export function openLaunchedProjects(): Promise<void> {
  return guarded(async () => {
    const [path] = await takeOpenedFiles();
    if (!path) return;
    await openProjectBytes(fileName(path), await readDroppedFile(path), path);
  });
}

export function saveProject(saveAs = false): Promise<void> {
  return guarded(async () => {
    const bytes = encodeProject(editor.snapshot(), editor.assets, userFonts.list);
    const res = await saveFile(bytes, `${baseTitle()}.cfast`, cfastFilter(), saveAs ? null : editor.filePath);
    if (!res) return;
    editor.markSaved(res.path, res.name);
    editor.status = t('status.saved', { name: res.name });
  });
}

export async function importImages(): Promise<Asset[]> {
  let result: Asset[] = [];
  await guarded(async () => {
    const files = await openFiles(imagesFilter(), true);
    if (files.length === 0) return;
    result = await editor.importImages(
      files.map((f) => ({ name: f.name, bytes: f.bytes, mime: mimeFromName(f.name) }))
    );
    if (result.length > 0) editor.status = t('status.imported', { n: result.length });
  });
  return result;
}

/** Importa archivos de imagen soltados desde el sistema (ignora los demás). Devuelve los recursos creados. */
export async function importDroppedFiles(files: File[]): Promise<Asset[]> {
  const project = files.find((f) => isProject(f.name));
  if (project) {
    await offerOpenProject(project.name, async () => new Uint8Array(await project.arrayBuffer()), null);
    return [];
  }
  const images = files.filter((f) => (f.type || mimeFromName(f.name)).startsWith('image/'));
  if (images.length === 0) {
    if (files.length > 0) editor.status = t('status.dropNoImages');
    return [];
  }
  let result: Asset[] = [];
  await guarded(async () => {
    const loaded = await Promise.all(
      images.map(async (f) => ({ name: f.name, mime: f.type || mimeFromName(f.name), bytes: new Uint8Array(await f.arrayBuffer()) }))
    );
    result = await editor.importImages(loaded);
    if (result.length > 0) editor.status = t('status.imported', { n: result.length });
  });
  return result;
}

/** Importa imágenes soltadas como rutas (escritorio Linux/macOS). Ignora lo que no sea imagen. */
export async function importDroppedPaths(paths: string[]): Promise<Asset[]> {
  const projectPath = paths.find((p) => isProject(p));
  if (projectPath) {
    await offerOpenProject(fileName(projectPath), () => readDroppedFile(projectPath), projectPath);
    return [];
  }
  const images = paths.filter((p) => mimeFromName(p).startsWith('image/'));
  if (images.length === 0) {
    if (paths.length > 0) editor.status = t('status.dropNoImages');
    return [];
  }
  let result: Asset[] = [];
  await guarded(async () => {
    const loaded = await Promise.all(
      images.map(async (p) => ({ name: p.split(/[\\/]/).pop() ?? p, mime: mimeFromName(p), bytes: await readDroppedFile(p) }))
    );
    result = await editor.importImages(loaded);
    if (result.length > 0) editor.status = t('status.imported', { n: result.length });
  });
  return result;
}

/** Importa fuentes (TTF, OTF, WOFF, WOFF2) y las añade al proyecto. */
export async function importFonts(): Promise<void> {
  await guarded(async () => {
    const files = await openFiles([{ name: t('file.filter.fonts'), extensions: FONT_EXTENSIONS }], true);
    if (files.length === 0) return;
    const { added, failed } = await userFonts.add(files.map((f) => ({ name: f.name, bytes: f.bytes })));
    if (added.length > 0) {
      editor.dirty = true;
      editor.status = t('status.fontsAdded', { n: added.length });
    }
    if (failed.length > 0) await alertDialog(t('fonts.badFile', { name: failed.join(', ') }));
  });
}

/** Importa imágenes y rellena con la primera la viñeta indicada. */
export async function importImageInto(panelId: string): Promise<void> {
  const [first] = await importImages();
  if (first) editor.fillPanel(panelId, first.id);
}

/** Muestra la ventana de progreso mientras dura `work`; se cierra siempre, aunque falle. */
async function withProgress<T>(label: string, work: (set: (done: number, total: number, label?: string) => void) => Promise<T>): Promise<T> {
  editor.progress = { label, done: 0, total: 0 };
  try {
    return await work((done, total, l) => {
      editor.progress = { label: l ?? label, done, total };
    });
  } finally {
    editor.progress = null;
  }
}

/** PNG de la página actual; si se están viendo las dos páginas juntas, de la doble página completa. */
export function exportCurrentPng(): Promise<void> {
  return runExport('png', { pages: [editor.pageIndex], spread: editor.spreadOn });
}

export function exportAllPdf(): Promise<void> {
  return runExport('pdf', {});
}

export function exportAllCbz(): Promise<void> {
  return runExport('cbz', {});
}

export type ExportKind = 'png' | 'pdf' | 'cbz' | 'printPdf' | 'tiff';

/** Exporta con las opciones del diálogo de exportación (PPI, sangrado, marcas, CMYK, páginas). */
export function runExport(kind: ExportKind, options: ExportOptions): Promise<void> {
  return guarded(async () => {
    const failures: PageFailure[] = [];
    const opts: ExportOptions = { ...options, failures };
    const doc = editor.snapshot();
    const plan = planFor(doc, kind === 'printPdf' || kind === 'tiff' ? { ...opts, bleed: opts.bleed ?? true } : opts);
    // (para PNG con `spread`, planFor ya calcula la escala de la imagen doble)
    if (plan.capped) editor.status = t('export.capped', { ppi: plan.effectivePpi });
    const progress = (set: (d: number, total: number, l?: string) => void) => (d: number, total: number) => {
      set(d, total, d >= total ? t('progress.assembling') : t('progress.pageOf', { d: d + 1, total }));
    };
    let bytes: Uint8Array;
    let name: string;
    let filter: FileFilter[];
    if (kind === 'png') {
      const i = opts.pages?.[0] ?? editor.pageIndex;
      bytes = await withProgress(t('progress.page'), () => exportPagePng(doc, i, editor.assets, opts));
      const pair = spreadOf(doc, i, opts);
      name = pair ? `${baseTitle()}-${t('export.spreadWord')}-${pair[0] + 1}-${pair[1] + 1}.png` : `${baseTitle()}-${t('export.pageWord')}-${i + 1}.png`;
      filter = [{ name: t('file.filter.png'), extensions: ['png'] }];
    } else if (kind === 'pdf') {
      bytes = await withProgress(t('progress.pdf'), (set) => exportPdf(doc, editor.assets, baseTitle(), progress(set), opts));
      name = `${baseTitle()}.pdf`;
      filter = [{ name: 'PDF', extensions: ['pdf'] }];
    } else if (kind === 'cbz') {
      bytes = await withProgress(t('progress.cbz'), (set) => exportCbz(doc, editor.assets, progress(set), opts));
      name = `${baseTitle()}.cbz`;
      filter = [{ name: t('file.filter.cbz'), extensions: ['cbz'] }];
    } else if (kind === 'printPdf') {
      bytes = await withProgress(t('progress.print'), (set) => exportPrintPdf(doc, editor.assets, baseTitle(), progress(set), opts));
      name = `${baseTitle()}-${t('export.printWord')}.pdf`;
      filter = [{ name: 'PDF', extensions: ['pdf'] }];
    } else {
      bytes = await withProgress(t('progress.print'), (set) => exportTiffZip(doc, editor.assets, progress(set), opts));
      name = `${baseTitle()}-tiff-cmyk.zip`;
      filter = [{ name: 'ZIP', extensions: ['zip'] }];
    }
    const res = await saveFile(bytes, name, filter, null);
    editor.status = res ? t('status.exported', { name: res.name }) : '';
    if (failures.length > 0) await alertDialog(failureText(failures));
  });
}

/** Mensaje con las páginas que salieron en blanco y qué objeto las rompió. */
function failureText(failures: PageFailure[]): string {
  const lines = failures.map((f) =>
    t('export.pageFailed', { n: f.index + 1, why: f.culprits.length > 0 ? f.culprits.join('; ') : f.reason })
  );
  return `${t('export.failedTitle', { n: failures.length })}\n\n${lines.join('\n')}`;
}

// --- Textos en CSV (corregir o traducir fuera de la app) ----------------------

const csvFilter = (): FileFilter[] => [{ name: t('file.filter.csv'), extensions: ['csv'] }];

/** Guarda todos los globos y cuadros de texto en un CSV (id, página, orden, tipo, texto). */
export function exportTextsCsv(): Promise<void> {
  return guarded(async () => {
    const rows = extractTexts(editor.snapshot());
    if (rows.length === 0) {
      await alertDialog(t('csv.none'));
      return;
    }
    const bytes = new TextEncoder().encode(toCsv(rows, csvSeparatorFor(i18n.lang)));
    const saved = await saveFile(bytes, `${baseTitle()}-${t('csv.suffix')}.csv`, csvFilter(), null);
    if (saved) editor.status = t('csv.exported', { n: rows.length, name: saved.name });
  });
}

/** Lee un CSV y sustituye los textos de los objetos con el mismo id. Se puede deshacer de una vez. */
export function importTextsCsv(): Promise<void> {
  return guarded(async () => {
    const [file] = await openFiles(csvFilter(), false);
    if (!file) return;
    const plan = planImport(editor.snapshot(), new TextDecoder('utf-8').decode(file.bytes));
    if (plan.updates.length > 0) editor.setTexts(plan.updates);
    const lines = [t('csv.imported', { n: plan.updates.length, same: plan.unchanged })];
    if (plan.spansDropped > 0) lines.push(t('csv.spansDropped', { n: plan.spansDropped }));
    if (plan.notFound.length > 0) lines.push(t('csv.notFound', { n: plan.notFound.length, lines: plan.notFound.slice(0, 10).join(', ') }));
    editor.status = lines[0];
    await alertDialog(lines.join('\n\n'));
  });
}

// --- Contorno desde un SVG (formas propias de viñeta y globo) -----------------

const svgFilter = (): FileFilter[] => [{ name: t('file.filter.svg'), extensions: ['svg'] }];

/**
 * Elige un SVG y usa su contorno como forma de la viñeta o del globo seleccionado. Si no hay uno de ese tipo
 * seleccionado, crea uno nuevo en el centro de la página con la forma del SVG.
 */
export function importSvgOutline(kind: 'panel' | 'balloon'): Promise<void> {
  return guarded(async () => {
    const [file] = await openFiles(svgFilter(), false);
    if (!file) return;
    const outline = outlineFromSvg(new TextDecoder('utf-8').decode(file.bytes));
    let target = editor.single;
    if (!target || target.type !== kind) {
      const side = Math.round(Math.min(editor.doc.pageW, editor.doc.pageH) * 0.4);
      const box = { x: Math.round((editor.doc.pageW - side) / 2), y: Math.round((editor.doc.pageH - side) / 2), w: side, h: side };
      [target] = editor.addObjects([kind === 'panel' ? panel(box) : balloon(box, { text: t('shape.sample') })]);
    }
    if (!target) return;
    if (kind === 'panel') editor.setPanelOutline(target.id, outline);
    else editor.setBalloonOutline(target.id, outline);
    editor.status = t('shape.applied', { n: outline.points.length });
  });
}
