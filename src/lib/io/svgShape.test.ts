import { describe, expect, it } from 'vitest';
import { fitAspect, outlineFromSvg, parseTransform, pathToRings, signedArea } from './svgShape';

const wrap = (inner: string) => `<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${inner}</svg>`;

describe('svgShape', () => {
  it('path de un cuadrado: 4 vértices normalizados y proporción 1', () => {
    const o = outlineFromSvg(wrap('<path d="M10 10 H 50 V 50 H 10 Z"/>'));
    expect(o.points).toHaveLength(4);
    expect(o.aspect).toBeCloseTo(1);
    const xs = o.points.map((p) => p.x);
    expect(Math.min(...xs)).toBe(0);
    expect(Math.max(...xs)).toBe(1);
  });

  it('siempre sale en sentido horario (área positiva) aunque el SVG vaya al revés', () => {
    const o = outlineFromSvg(wrap('<polygon points="0,0 0,10 20,10 20,0"/>'));
    expect(signedArea(o.points)).toBeGreaterThan(0);
    expect(o.aspect).toBeCloseTo(2);
  });

  it('elige el contorno de mayor área y relativos/curvas', () => {
    const o = outlineFromSvg(wrap('<path d="M0 0 h5 v5 h-5z"/><path d="m 0,0 c 0,-20 40,-20 40,0 s -40,20 -40,0 z"/>'));
    expect(o.points.length).toBeGreaterThan(8); // el de curvas, no el cuadradito
  });

  it('circle y rect redondeado', () => {
    const c = outlineFromSvg(wrap('<circle cx="50" cy="50" r="30"/>'));
    expect(c.aspect).toBeCloseTo(1, 2);
    expect(c.points.length).toBeGreaterThan(12);
    const r = outlineFromSvg(wrap('<rect x="0" y="0" width="80" height="40" rx="10"/>'));
    expect(r.aspect).toBeCloseTo(2, 2);
  });

  it('arco de círculo: caja de ≈ 10×10', () => {
    const [ring] = pathToRings('M 0 5 A 5 5 0 1 1 10 5 A 5 5 0 1 1 0 5 Z');
    const xs = ring.map((p) => p.x);
    const ys = ring.map((p) => p.y);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(10, 1);
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(10, 1);
  });

  it('transformaciones de grupo se aplican; defs y clipPath se ignoran', () => {
    const o = outlineFromSvg(
      wrap('<defs><clipPath id="c"><rect width="500" height="500"/></clipPath></defs><g transform="scale(2 1)"><rect x="0" y="0" width="10" height="10"/></g>')
    );
    expect(o.aspect).toBeCloseTo(2);
    expect(parseTransform('translate(5 6) scale(2)')).toEqual([2, 0, 0, 2, 5, 6]);
  });

  it('limita el número de vértices', () => {
    const pts = Array.from({ length: 2000 }, (_, k) => `${50 + 40 * Math.cos(k / 100)},${50 + 40 * Math.sin(k / 100) * (1 + 0.1 * Math.sin(k))}`).join(' ');
    const o = outlineFromSvg(wrap(`<polygon points="${pts}"/>`));
    expect(o.points.length).toBeLessThanOrEqual(160);
  });

  it('error claro si no hay formas', () => {
    expect(() => outlineFromSvg(wrap('<text>hola</text>'))).toThrow(/forma cerrada/);
  });

  it('fitAspect conserva la proporción dentro de la caja', () => {
    expect(fitAspect(200, 100, 1)).toEqual({ w: 100, h: 100 });
    expect(fitAspect(100, 200, 2)).toEqual({ w: 100, h: 50 });
  });
});
