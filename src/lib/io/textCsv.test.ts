import { describe, expect, it } from 'vitest';
import { csvSeparatorFor, extractTexts, parseCsv, planImport, toCsv } from './textCsv';
import { newDoc } from '../model/defaults';
import type { ComicDoc } from '../model/types';

const bal = (id: string, text: string, x = 0, y = 0, extra: object = {}) =>
  ({ id, type: 'balloon', x, y, w: 100, h: 50, rotation: 0, text, ...extra }) as never;
const txt = (id: string, text: string, x = 0, y = 0) => ({ id, type: 'text', x, y, w: 100, h: 50, rotation: 0, text }) as never;

function doc(): ComicDoc {
  const d = newDoc('t');
  d.pages = [
    { id: 'p1', objects: [bal('b2', 'Segundo', 300, 0), bal('b1', 'Hola,\n"mundo"', 0, 0), txt('t0', '  ', 0, 200)] } as never,
    { id: 'p2', objects: [txt('t1', 'Fin', 0, 0)] } as never
  ];
  return d;
}

describe('textCsv', () => {
  it('extrae en orden de lectura y omite los vacíos', () => {
    const r = extractTexts(doc());
    expect(r.map((x) => [x.id, x.page, x.n])).toEqual([['b1', 1, 1], ['b2', 1, 2], ['t1', 2, 1]]);
  });

  it('CSV: comillas, saltos de línea y separadores se recuperan igual', () => {
    for (const sep of [',', ';'] as const) {
      const rows = parseCsv(toCsv(extractTexts(doc()), sep));
      expect(rows[0]).toEqual(['id', 'page', 'n', 'type', 'text']);
      expect(rows[1][4]).toBe('Hola,\n"mundo"');
      expect(rows).toHaveLength(4);
    }
  });

  it('lee CRLF, tabuladores y BOM', () => {
    expect(parseCsv('﻿a\tb\r\n1\t2\r\n')).toEqual([['a', 'b'], ['1', '2']]);
  });

  it('separador según idioma', () => {
    expect(csvSeparatorFor('es')).toBe(';');
    expect(csvSeparatorFor('en')).toBe(',');
  });

  it('importa: sustituye por id, cuenta iguales y filas desconocidas', () => {
    const csv = 'id;text\nb1;Hello\nb2;Segundo\nzzz;nada\n';
    const p = planImport(doc(), csv);
    expect(p.updates.map((u) => [u.id, u.text, u.pageId])).toEqual([['b1', 'Hello', 'p1']]);
    expect(p.unchanged).toBe(1);
    expect(p.notFound).toEqual([4]);
  });

  it('sin id usa página + orden; ignora columnas extra', () => {
    const p = planImport(doc(), 'page,n,original,id,text\n2,1,Fin,,End\n');
    expect(p.updates).toMatchObject([{ id: 't1', text: 'End' }]);
  });

  it('conserva el formato si el largo coincide y lo descarta si no', () => {
    const d = doc();
    (d.pages[0].objects[1] as unknown as { spans: unknown }).spans = [{ from: 0, to: 3, bold: true }];
    const same = planImport(d, 'id,text\nb1,"Hola,\n""mundo"" "\n');
    expect(same.updates[0].spans).toBeUndefined(); // «Hola,\n"mundo" » tiene 1 carácter más
    expect(same.spansDropped).toBe(1);
    const eq = planImport(d, 'id,text\nb1,"Adio,\n""mundo"""\n');
    expect(eq.updates[0].spans).toHaveLength(1);
    expect(eq.spansDropped).toBe(0);
  });

  it('error claro si faltan columnas', () => {
    expect(() => planImport(doc(), 'a,b\n1,2')).toThrow(/id/);
  });
});
