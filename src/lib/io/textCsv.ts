/**
 * Extraer los textos del cómic a un CSV y volver a importarlos.
 *
 * Sirve para corregir o traducir fuera de la app (Excel, Google Sheets, LibreOffice, una
 * herramienta de traducción…). Todo es lógica pura: sin DOM ni archivos, con pruebas.
 *
 * Columnas del CSV exportado:   id · page · n · type · text
 *  - `id`    identificador estable del objeto: es lo que se usa para sustituir al importar.
 *  - `page`  número de página (1…), `n` orden de lectura dentro de la página (solo orientativo).
 *  - `type`  `balloon` (globo) o `text` (cuadro de texto).
 *  - `text`  el texto. Es la ÚNICA columna que se lee al importar (además de `id`).
 * Se pueden añadir columnas propias (original, notas, traductor…): se ignoran.
 *
 * Al importar, si el texto cambia se conserva el formato por partes (negrita, color…) solo
 * cuando el nuevo texto tiene la misma longitud; si no, esas marcas se descartan porque ya no
 * apuntarían a los mismos caracteres.
 */
import type { ComicDoc, ID, Span } from '../model/types';
import { readingOrder } from '../model/distribute';
import { TKError } from '../i18n/core';

export interface TextRow {
  id: ID;
  /** Número de página, desde 1. */
  page: number;
  /** Orden de lectura dentro de la página, desde 1. */
  n: number;
  type: 'balloon' | 'text';
  text: string;
}

export const CSV_COLUMNS = ['id', 'page', 'n', 'type', 'text'] as const;

/** Textos de todas las páginas (no de la página de estilo), en orden de lectura. Se omiten los vacíos. */
export function extractTexts(doc: ComicDoc): TextRow[] {
  const rows: TextRow[] = [];
  doc.pages.forEach((page, pi) => {
    const items = page.objects.filter((o) => (o.type === 'balloon' || o.type === 'text') && o.text.trim() !== '');
    readingOrder(items).forEach((o, i) => {
      if (o.type === 'balloon' || o.type === 'text') rows.push({ id: o.id, page: pi + 1, n: i + 1, type: o.type, text: o.text });
    });
  });
  return rows;
}

// --- Formato CSV -------------------------------------------------------------

/** Separador que espera cada idioma en Excel (los que usan coma decimal esperan «;»). */
export const csvSeparatorFor = (lang: string): ',' | ';' => (['es', 'pt', 'fr'].includes(lang) ? ';' : ',');

const quote = (v: string, sep: string): string => (/["\r\n]/.test(v) || v.includes(sep) ? `"${v.replace(/"/g, '""')}"` : v);

/** CSV en UTF-8 con BOM (para que Excel respete tildes y caracteres asiáticos). Saltos de línea de la fila: CRLF. */
export function toCsv(rows: TextRow[], sep: ',' | ';' = ','): string {
  const lines = [CSV_COLUMNS.join(sep)];
  for (const r of rows) lines.push([r.id, String(r.page), String(r.n), r.type, r.text].map((v) => quote(v, sep)).join(sep));
  return '﻿' + lines.join('\r\n') + '\r\n';
}

/** Detecta el separador mirando la primera línea (fuera de comillas): coma, punto y coma o tabulador. */
function detectSeparator(text: string): string {
  const first = text.split(/\r\n|\n|\r/, 1)[0] ?? '';
  let best = ',';
  let max = -1;
  for (const c of [',', ';', '\t']) {
    const n = first.split(c).length - 1;
    if (n > max) {
      max = n;
      best = c;
    }
  }
  return best;
}

/** Lee un CSV (comillas dobles, campos con saltos de línea, CRLF/LF/CR, BOM). Devuelve filas de celdas. */
export function parseCsv(input: string): string[][] {
  const text = input.replace(/^﻿/, '');
  const sep = detectSeparator(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else inQuotes = false;
      } else cell += c;
    } else if (c === '"' && cell === '') inQuotes = true;
    else if (c === sep) {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      cell = '';
      rows.push(row);
      row = [];
    } else cell += c;
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => !(r.length === 1 && r[0].trim() === ''));
}

// --- Importación -------------------------------------------------------------

export interface TextUpdate {
  pageId: ID;
  id: ID;
  text: string;
  /** Formato por partes resultante: el original si el largo coincide; vacío si no. */
  spans: Span[] | undefined;
}

export interface ImportPlan {
  updates: TextUpdate[];
  /** Filas cuyo texto es igual al actual. */
  unchanged: number;
  /** Filas que no corresponden a ningún texto del cómic (número de línea del archivo, desde 2). */
  notFound: number[];
  /** Cambios que perderán el formato por partes (el largo del texto cambió). */
  spansDropped: number;
}

const norm = (s: string) => s.replace(/\r\n|\r/g, '\n');
const colIndex = (head: string[], ...names: string[]) => head.findIndex((h) => names.includes(h.trim().toLowerCase()));

/** Compara el CSV con el documento y calcula qué textos cambian. No modifica nada. */
export function planImport(doc: ComicDoc, csv: string): ImportPlan {
  const table = parseCsv(csv);
  const head = table[0] ?? [];
  const iText = colIndex(head, 'text', 'texto');
  const iId = colIndex(head, 'id');
  if (iText < 0 || iId < 0) throw new TKError('err.csvColumns', 'El CSV debe tener las columnas «id» y «text»');
  const iPage = colIndex(head, 'page', 'página', 'pagina');
  const iN = colIndex(head, 'n');

  // Índices del documento: por id y por (página, orden de lectura).
  const byId = new Map<ID, { pageId: ID; text: string; spans?: Span[] }>();
  const byPos = new Map<string, ID>();
  for (const r of extractTexts(doc)) byPos.set(`${r.page}:${r.n}`, r.id);
  doc.pages.forEach((p) => p.objects.forEach((o) => {
    if (o.type === 'balloon' || o.type === 'text') byId.set(o.id, { pageId: p.id, text: o.text, spans: o.spans });
  }));

  const plan: ImportPlan = { updates: [], unchanged: 0, notFound: [], spansDropped: 0 };
  const seen = new Set<ID>();
  table.slice(1).forEach((cells, k) => {
    const line = k + 2;
    const id0 = (cells[iId] ?? '').trim();
    // Sin id (fila añadida a mano) se intenta por página + orden.
    const id = id0 || (iPage >= 0 && iN >= 0 ? byPos.get(`${(cells[iPage] ?? '').trim()}:${(cells[iN] ?? '').trim()}`) ?? '' : '');
    const cur = byId.get(id);
    if (!cur || seen.has(id)) {
      plan.notFound.push(line);
      return;
    }
    seen.add(id);
    const text = norm(cells[iText] ?? '');
    if (text === cur.text) {
      plan.unchanged++;
      return;
    }
    const keep = cur.spans && cur.spans.length > 0 && text.length === cur.text.length;
    if (cur.spans && cur.spans.length > 0 && !keep) plan.spansDropped++;
    plan.updates.push({ pageId: cur.pageId, id, text, spans: keep ? cur.spans : undefined });
  });
  return plan;
}
