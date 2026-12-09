/**
 * Rasterización de páginas para exportar.
 *
 * Se reutiliza el MISMO componente que dibuja el lienzo (PageSvg), así lo
 * exportado coincide con lo que se ve. Pasos:
 *   1. Montar PageSvg fuera de pantalla y serializar el <svg>.
 *   2. Incrustar imágenes (data:) y fuentes (@font-face base64): un SVG que
 *      se carga como <img> no puede ver recursos de la página.
 *   3. Cargar ese SVG como imagen y dibujarlo en un canvas.
 */
import { TKError } from '../i18n/core';
import { flushSync, mount, unmount } from 'svelte';
import PageSvg from '../components/canvas/PageSvg.svelte';
import { FONT_FACES, loadFonts } from '../render/fonts.svelte';
import { userFonts } from '../render/userFonts.svelte';
import { pageInfo, pageSpill } from '../model/style';
import { pageSide, resolveLayout, spreadSlices } from '../model/layout';
import { bytesToBase64, mimeFromName } from './images';
import { IMAGE_TEXTURES } from '../resources/patternLib';
import type { Asset, ComicDoc, ID, Page } from '../model/types';

const dataUrlCache = new Map<string, string>();

function assetDataUrl(a: Asset): string {
  let url = dataUrlCache.get(a.url);
  if (!url) {
    url = `data:${a.mime};base64,${bytesToBase64(a.bytes)}`;
    dataUrlCache.set(a.url, url);
  }
  return url;
}

/** Incrusta una imagen de la app (p. ej. una textura de la carpeta) como data: para poder exportarla. */
async function resourceDataUrl(url: string): Promise<string> {
  let out = dataUrlCache.get(url);
  if (!out) {
    const res = await fetch(url);
    const bytes = new Uint8Array(await res.arrayBuffer());
    const mime = res.headers.get('content-type')?.split(';')[0] || mimeFromName(url.split('?')[0]) || 'image/png';
    out = `data:${mime};base64,${bytesToBase64(bytes)}`;
    dataUrlCache.set(url, out);
  }
  return out;
}

const userCss = new Map<string, string>();

/** @font-face de las fuentes importadas (con los datos incrustados). */
function userFontCss(): { family: string; css: string }[] {
  return userFonts.list.map((f) => {
    let css = userCss.get(f.id);
    if (!css) {
      const fmt = f.mime === 'font/woff2' ? 'woff2' : f.mime === 'font/woff' ? 'woff' : f.mime === 'font/otf' ? 'opentype' : 'truetype';
      css =
        `@font-face{font-family:"${f.family}";font-weight:${f.weight};font-style:${f.style};` +
        `src:url("data:${f.mime};base64,${bytesToBase64(f.bytes)}") format("${fmt}");}`;
      userCss.set(f.id, css);
    }
    return { family: f.family, css };
  });
}

const faceCssCache = new Map<string, { family: string; css: string }>();

/** Solo descarga e incrusta las fuentes que el SVG usa (las CJK pesan varios MB). */
async function fontFaceCss(markup: string): Promise<{ family: string; css: string }[]> {
  const out: { family: string; css: string }[] = [];
  for (const def of FONT_FACES) {
    if (!markup.includes(def.family)) continue;
    const key = `${def.family}|${def.weight}|${def.style}`;
    let hit = faceCssCache.get(key);
    if (!hit) {
      const res = await fetch(def.url);
      const b64 = bytesToBase64(new Uint8Array(await res.arrayBuffer()));
      hit = {
        family: def.family,
        css:
          `@font-face{font-family:"${def.family}";font-weight:${def.weight};font-style:${def.style};` +
          `src:url("data:${def.mime};base64,${b64}") format("${def.format}");}`
      };
      faceCssCache.set(key, hit);
    }
    out.push(hit);
  }
  return out;
}

/**
 * Quita lo que XML 1.0 no admite (caracteres de control pegados desde otros programas, sustitutos
 * sueltos): un solo carácter así hace que el navegador rechace el SVG entero.
 */
export function xmlSafe(markup: string): string {
  return markup
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/g, '')
    .replace(/(^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '$1');
}

export async function pageToSvgString(
  doc: ComicDoc,
  page: Page,
  assets: Record<ID, Asset>,
  scale: number,
  bleed = 0
): Promise<string> {
  await loadFonts();
  const host = document.createElement('div');
  const index = Math.max(0, doc.pages.findIndex((p) => p.id === page.id));
  const info = pageInfo(doc, index);
  const comp = mount(PageSvg, {
    target: host,
    props: {
      w: doc.pageW,
      h: doc.pageH,
      page,
      assets,
      scope: 'export',
      bleed,
      side: pageSide(resolveLayout(doc.layout), index),
      spill: pageSpill(doc, index),
      ...info
    }
  });
  flushSync();

  const svg = host.querySelector('svg');
  if (!svg) throw new TKError('err.pageGen', 'No se pudo generar la página');
  svg.setAttribute('width', String(Math.round((doc.pageW + 2 * bleed) * scale)));
  svg.setAttribute('height', String(Math.round((doc.pageH + 2 * bleed) * scale)));
  let markup = new XMLSerializer().serializeToString(svg);
  unmount(comp);

  for (const a of Object.values(assets)) {
    if (markup.includes(a.url)) markup = markup.split(a.url).join(assetDataUrl(a));
  }

  for (const tex of IMAGE_TEXTURES.values()) {
    if (markup.includes(tex.url)) markup = markup.split(tex.url).join(await resourceDataUrl(tex.url));
  }

  markup = xmlSafe(markup);

  const faces = [...(await fontFaceCss(markup)), ...userFontCss()].filter((f) => markup.includes(f.family));
  if (faces.length > 0) {
    const css = faces.map((f) => f.css).join('');
    markup = markup.replace(/<svg[^>]*>/, (open) => `${open}<style>${css}</style>`);
  }
  return markup;
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export async function renderPageCanvas(
  doc: ComicDoc,
  page: Page,
  assets: Record<ID, Asset>,
  scale: number,
  bleed = 0
): Promise<HTMLCanvasElement> {
  const markup = await pageToSvgString(doc, page, assets, scale, bleed);
  const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new TKError('err.pageRender', 'No se pudo renderizar la página'));
      img.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round((doc.pageW + 2 * bleed) * scale);
    canvas.height = Math.round((doc.pageH + 2 * bleed) * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new TKError('err.canvas', 'No se pudo crear el lienzo de exportación');

    // Calentamiento: las fuentes incrustadas pueden tardar un instante en
    // estar listas la primera vez que se pinta el SVG.
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    await sleep(40);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function canvasToBytes(canvas: HTMLCanvasElement, type: 'image/png' | 'image/jpeg', quality = 0.92): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new TKError('err.encode', 'No se pudo codificar la imagen'))), type, quality)
  );
  return new Uint8Array(await blob.arrayBuffer());
}

/** Una página que no se pudo dibujar: se exportó en blanco. */
export interface PageFailure {
  /** Índice de la página (0 = primera). */
  index: number;
  /** Motivo técnico. */
  reason: string;
  /** Objetos que, dibujados solos, también fallan (descripción corta). */
  culprits: string[];
}

const short = (t: string) => (t.length > 24 ? `${t.slice(0, 24)}…` : t);

function describeObject(o: Page['objects'][number], n: number): string {
  const text = 'text' in o && typeof o.text === 'string' && o.text ? ` «${short(o.text.replace(/\s+/g, ' '))}»` : '';
  return `#${n + 1} ${o.type}${text}`;
}

/** Busca qué objetos de la página impiden dibujarla: dibuja cada uno solo (y la página sin objetos). */
async function findCulprits(doc: ComicDoc, index: number, assets: Record<ID, Asset>): Promise<string[]> {
  const page = doc.pages[index];
  const attempt = async (objects: Page['objects']) => {
    const tmp: Page = { ...page, objects };
    const d: ComicDoc = { ...doc, pages: doc.pages.map((p, i) => (i === index ? tmp : p)) };
    try {
      await renderPageCanvas(d, tmp, assets, 0.1, 0);
      return true;
    } catch {
      return false;
    }
  };
  const out: string[] = [];
  if (!(await attempt([]))) return [doc.style && !page.noStyle ? 'página de estilo / fondo / vecina' : 'fondo o página vecina'];
  for (let n = 0; n < page.objects.length; n++) {
    if (!(await attempt([page.objects[n]]))) out.push(describeObject(page.objects[n], n));
    if (out.length >= 5) break;
  }
  return out;
}

/** Lienzo en blanco del tamaño de una página exportada. */
function blankCanvas(doc: ComicDoc, scale: number, bleed: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round((doc.pageW + 2 * bleed) * scale);
  canvas.height = Math.round((doc.pageH + 2 * bleed) * scale);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  return canvas;
}

/**
 * Como renderPageCanvas, pero si la página falla devuelve una página en blanco y anota el fallo
 * (con los objetos culpables) en `failures`, para que una sola página mala no impida exportar el resto.
 */
export async function renderPageSafe(
  doc: ComicDoc,
  index: number,
  assets: Record<ID, Asset>,
  scale: number,
  bleed: number,
  failures?: PageFailure[]
): Promise<HTMLCanvasElement> {
  try {
    return await renderPageCanvas(doc, doc.pages[index], assets, scale, bleed);
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    let culprits: string[] = [];
    try {
      culprits = await findCulprits(doc, index, assets);
    } catch {
      /* el diagnóstico es opcional */
    }
    failures?.push({ index, reason, culprits });
    console.warn(`Página ${index + 1}: no se pudo renderizar; se exporta en blanco`, err, culprits);
    return blankCanvas(doc, scale, bleed);
  }
}

/**
 * Doble página: dibuja las dos páginas y las pega (la izquierda a la izquierda), con el sangrado solo por
 * fuera (no en el lomo). Si una página falla, sale en blanco y se anota en `failures`, como en renderPageSafe.
 */
export async function renderSpreadSafe(
  doc: ComicDoc,
  pages: [number, number],
  assets: Record<ID, Asset>,
  scale: number,
  bleed: number,
  failures?: PageFailure[]
): Promise<HTMLCanvasElement> {
  const left = await renderPageSafe(doc, pages[0], assets, scale, bleed, failures);
  const right = await renderPageSafe(doc, pages[1], assets, scale, bleed, failures);
  const cut = spreadSlices(left.width, Math.round(bleed * scale));
  const out = document.createElement('canvas');
  out.width = cut.width;
  out.height = left.height;
  const ctx = out.getContext('2d');
  if (!ctx) throw new TKError('err.canvas', 'No se pudo crear el lienzo de exportación');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(left, 0, 0, cut.srcW, left.height, cut.leftX, 0, cut.srcW, left.height);
  ctx.drawImage(right, cut.rightSrcX, 0, cut.srcW, right.height, cut.rightX, 0, cut.srcW, right.height);
  return out;
}
