/**
 * Contorno de un SVG como polígono, para usarlo de forma de viñeta o de globo.
 *
 * Lógica pura (sin DOM, se prueba con node): se recorren las etiquetas del SVG, se acumulan las
 * transformaciones de los grupos, se aplanan las curvas (Bézier y arcos) a segmentos y, de todos los
 * contornos cerrados, se elige el MAYOR. El resultado se simplifica y se normaliza a fracciones
 * de su caja (0…1), en sentido horario en pantalla, listo para `PanelObj.points` / `BalloonObj.shape`.
 *
 * Qué se entiende: path, polygon, polyline, rect (con esquinas redondeadas), circle y ellipse; transform
 * (matrix, translate, scale, rotate, skewX, skewY). Se ignoran defs, clipPath, mask, symbol, texto e imágenes.
 */
import type { Pt } from '../model/types';
import { TKError } from '../i18n/core';

export interface SvgOutline {
  /** Vértices en fracciones de la caja (0…1), sentido horario en pantalla. */
  points: Pt[];
  /** ancho / alto del dibujo original (para encajarlo sin deformarlo). */
  aspect: number;
}

/** Máximo de vértices del resultado: más no aporta y vuelve pesada la edición. */
export const MAX_SHAPE_POINTS = 160;

type Mat = [number, number, number, number, number, number]; // a b c d e f
const IDENT: Mat = [1, 0, 0, 1, 0, 0];
const mul = (m: Mat, n: Mat): Mat => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5]
];
const apply = (m: Mat, p: Pt): Pt => ({ x: m[0] * p.x + m[2] * p.y + m[4], y: m[1] * p.x + m[3] * p.y + m[5] });

const nums = (s: string): number[] => (s.match(/[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) ?? []).map(Number);

/** Interpreta el atributo transform (lista de funciones, de izquierda a derecha = de fuera a dentro). */
export function parseTransform(s: string | undefined): Mat {
  let m: Mat = IDENT;
  if (!s) return m;
  for (const part of s.matchAll(/(\w+)\s*\(([^)]*)\)/g)) {
    const a = nums(part[2]);
    let t: Mat | null = null;
    switch (part[1]) {
      case 'matrix':
        if (a.length >= 6) t = [a[0], a[1], a[2], a[3], a[4], a[5]];
        break;
      case 'translate':
        t = [1, 0, 0, 1, a[0] ?? 0, a[1] ?? 0];
        break;
      case 'scale':
        t = [a[0] ?? 1, 0, 0, a[1] ?? a[0] ?? 1, 0, 0];
        break;
      case 'rotate': {
        const r = ((a[0] ?? 0) * Math.PI) / 180;
        const c = Math.cos(r);
        const sn = Math.sin(r);
        t = [c, sn, -sn, c, 0, 0];
        if (a.length >= 3) t = mul(mul([1, 0, 0, 1, a[1], a[2]], t), [1, 0, 0, 1, -a[1], -a[2]]);
        break;
      }
      case 'skewX':
        t = [1, 0, Math.tan(((a[0] ?? 0) * Math.PI) / 180), 1, 0, 0];
        break;
      case 'skewY':
        t = [1, Math.tan(((a[0] ?? 0) * Math.PI) / 180), 0, 1, 0, 0];
        break;
    }
    if (t) m = mul(m, t);
  }
  return m;
}

// --- Trazados (atributo d) --------------------------------------------------

const STEPS = 14; // segmentos por curva

function bez(p0: Pt, p1: Pt, p2: Pt, p3: Pt, out: Pt[]): void {
  for (let i = 1; i <= STEPS; i++) {
    const t = i / STEPS;
    const u = 1 - t;
    out.push({
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y
    });
  }
}

/** Arco SVG (parametrización de extremos) → puntos. Sigue el apéndice F.6 de la especificación. */
function arc(p0: Pt, rx: number, ry: number, rotDeg: number, large: boolean, sweep: boolean, p1: Pt, out: Pt[]): void {
  rx = Math.abs(rx);
  ry = Math.abs(ry);
  if (rx === 0 || ry === 0 || (p0.x === p1.x && p0.y === p1.y)) {
    out.push(p1);
    return;
  }
  const phi = (rotDeg * Math.PI) / 180;
  const cp = Math.cos(phi);
  const sp = Math.sin(phi);
  const dx = (p0.x - p1.x) / 2;
  const dy = (p0.y - p1.y) / 2;
  const x1 = cp * dx + sp * dy;
  const y1 = -sp * dx + cp * dy;
  const lam = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry);
  if (lam > 1) {
    rx *= Math.sqrt(lam);
    ry *= Math.sqrt(lam);
  }
  const num = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1;
  const den = rx * rx * y1 * y1 + ry * ry * x1 * x1;
  const co = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, num / den));
  const cxp = (co * rx * y1) / ry;
  const cyp = (-co * ry * x1) / rx;
  const cx = cp * cxp - sp * cyp + (p0.x + p1.x) / 2;
  const cy = sp * cxp + cp * cyp + (p0.y + p1.y) / 2;
  const ang = (ux: number, uy: number, vx: number, vy: number) => {
    const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    return a;
  };
  const th1 = ang(1, 0, (x1 - cxp) / rx, (y1 - cyp) / ry);
  let dth = ang((x1 - cxp) / rx, (y1 - cyp) / ry, (-x1 - cxp) / rx, (-y1 - cyp) / ry);
  if (!sweep && dth > 0) dth -= 2 * Math.PI;
  if (sweep && dth < 0) dth += 2 * Math.PI;
  const n = Math.max(4, Math.ceil((Math.abs(dth) / (2 * Math.PI)) * 48));
  for (let i = 1; i <= n; i++) {
    const th = th1 + (dth * i) / n;
    const x = rx * Math.cos(th);
    const y = ry * Math.sin(th);
    out.push({ x: cp * x - sp * y + cx, y: sp * x + cp * y + cy });
  }
  out[out.length - 1] = p1;
}

/** Contornos (subtrazados) de un atributo `d`. Un subtrazado abierto se trata como cerrado. */
export function pathToRings(d: string): Pt[][] {
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) ?? [];
  const rings: Pt[][] = [];
  let ring: Pt[] = [];
  let cur: Pt = { x: 0, y: 0 };
  let start: Pt = { x: 0, y: 0 };
  let prevCtl: Pt | null = null; // para C/S
  let prevQ: Pt | null = null; // para Q/T
  let cmd = '';
  let i = 0;
  const num = () => Number(tokens[i++]);
  const flag = () => {
    // Los indicadores de arco pueden venir pegados («a5 5 0 11 10 5»): un solo dígito.
    const tk = tokens[i];
    if (tk && tk.length > 1 && /^[01]/.test(tk)) {
      tokens[i] = tk.slice(1);
      return tk[0] === '1';
    }
    return num() === 1;
  };
  const flush = () => {
    if (ring.length > 1) rings.push(ring);
    ring = [];
  };
  while (i < tokens.length) {
    if (/^[a-zA-Z]$/.test(tokens[i])) cmd = tokens[i++];
    else if (cmd === '') break;
    const rel = cmd === cmd.toLowerCase();
    const up = cmd.toUpperCase();
    const ox = rel ? cur.x : 0;
    const oy = rel ? cur.y : 0;
    if (up === 'Z') {
      if (ring.length) {
        cur = start;
        flush();
      }
      prevCtl = prevQ = null;
      if (i < tokens.length && !/^[a-zA-Z]$/.test(tokens[i])) cmd = 'L'; // datos sueltos tras Z: comportamiento de SVG
      continue;
    }
    if (up === 'M') {
      flush();
      cur = { x: ox + num(), y: oy + num() };
      start = cur;
      ring = [cur];
      cmd = rel ? 'l' : 'L'; // los pares siguientes son líneas
      prevCtl = prevQ = null;
    } else if (up === 'L') {
      cur = { x: ox + num(), y: oy + num() };
      ring.push(cur);
      prevCtl = prevQ = null;
    } else if (up === 'H') {
      cur = { x: (rel ? cur.x : 0) + num(), y: cur.y };
      ring.push(cur);
      prevCtl = prevQ = null;
    } else if (up === 'V') {
      cur = { x: cur.x, y: (rel ? cur.y : 0) + num() };
      ring.push(cur);
      prevCtl = prevQ = null;
    } else if (up === 'C' || up === 'S') {
      let c1: Pt;
      if (up === 'C') c1 = { x: ox + num(), y: oy + num() };
      else c1 = prevCtl ? { x: 2 * cur.x - prevCtl.x, y: 2 * cur.y - prevCtl.y } : cur;
      const c2 = { x: ox + num(), y: oy + num() };
      const end = { x: ox + num(), y: oy + num() };
      bez(cur, c1, c2, end, ring);
      prevCtl = c2;
      prevQ = null;
      cur = end;
    } else if (up === 'Q' || up === 'T') {
      let c1: Pt;
      if (up === 'Q') c1 = { x: ox + num(), y: oy + num() };
      else c1 = prevQ ? { x: 2 * cur.x - prevQ.x, y: 2 * cur.y - prevQ.y } : cur;
      const end = { x: ox + num(), y: oy + num() };
      const a = { x: cur.x + (2 / 3) * (c1.x - cur.x), y: cur.y + (2 / 3) * (c1.y - cur.y) };
      const b = { x: end.x + (2 / 3) * (c1.x - end.x), y: end.y + (2 / 3) * (c1.y - end.y) };
      bez(cur, a, b, end, ring);
      prevQ = c1;
      prevCtl = null;
      cur = end;
    } else if (up === 'A') {
      const rx = num();
      const ry = num();
      const rot = num();
      const large = flag();
      const sweep = flag();
      const end = { x: ox + num(), y: oy + num() };
      arc(cur, rx, ry, rot, large, sweep, end, ring);
      cur = end;
      prevCtl = prevQ = null;
    } else {
      i++; // comando desconocido: se salta
    }
    if (Number.isNaN(cur.x) || Number.isNaN(cur.y)) return rings; // datos corruptos: se queda con lo leído
  }
  flush();
  return rings;
}

// --- Elementos ---------------------------------------------------------------

const ellipseRing = (cx: number, cy: number, rx: number, ry: number): Pt[] =>
  Array.from({ length: 64 }, (_, k) => ({ x: cx + rx * Math.cos((k / 64) * 2 * Math.PI), y: cy + ry * Math.sin((k / 64) * 2 * Math.PI) }));

function rectRing(x: number, y: number, w: number, h: number, rx: number, ry: number): Pt[] {
  rx = Math.min(rx, w / 2);
  ry = Math.min(ry, h / 2);
  if (rx <= 0 || ry <= 0) return [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }];
  const d =
    `M ${x + rx} ${y} H ${x + w - rx} A ${rx} ${ry} 0 0 1 ${x + w} ${y + ry} V ${y + h - ry} A ${rx} ${ry} 0 0 1 ${x + w - rx} ${y + h} ` +
    `H ${x + rx} A ${rx} ${ry} 0 0 1 ${x} ${y + h - ry} V ${y + ry} A ${rx} ${ry} 0 0 1 ${x + rx} ${y} Z`;
  return pathToRings(d)[0] ?? [];
}

const attrs = (s: string): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const m of s.matchAll(/([\w:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g)) out[m[1]] = m[3] ?? m[4] ?? '';
  return out;
};

const SKIP = new Set(['defs', 'clippath', 'mask', 'symbol', 'metadata', 'style', 'script', 'title', 'desc', 'pattern', 'marker', 'filter', 'lineargradient', 'radialgradient', 'foreignobject']);
const hidden = (a: Record<string, string>) => a.display === 'none' || /display\s*:\s*none/.test(a.style ?? '');

/** Todos los contornos del SVG ya transformados al espacio del documento. */
export function svgRings(svg: string): Pt[][] {
  const src = svg.replace(/<!--[\s\S]*?-->/g, '').replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '');
  const rings: Pt[][] = [];
  const stack: { name: string; m: Mat; skip: boolean }[] = [];
  const top = () => stack[stack.length - 1] ?? { name: '', m: IDENT, skip: false };
  for (const tag of src.matchAll(/<(\/?)([A-Za-z][\w:-]*)([^>]*?)(\/?)>/g)) {
    const closing = tag[1] === '/';
    const name = tag[2].toLowerCase().replace(/^svg:/, '');
    const selfClose = tag[4] === '/';
    if (closing) {
      if (stack.length && top().name === name) stack.pop();
      continue;
    }
    const a = attrs(tag[3]);
    const parent = top();
    const m = mul(parent.m, parseTransform(a.transform));
    const skip = parent.skip || SKIP.has(name) || hidden(a);
    if (!skip) {
      let rs: Pt[][] = [];
      const n = (k: string) => parseFloat(a[k] ?? '0') || 0;
      if (name === 'path' && a.d) rs = pathToRings(a.d);
      else if (name === 'polygon' || name === 'polyline') {
        const v = nums(a.points ?? '');
        const ring: Pt[] = [];
        for (let k = 0; k + 1 < v.length; k += 2) ring.push({ x: v[k], y: v[k + 1] });
        rs = [ring];
      } else if (name === 'rect') {
        const rx0 = a.rx !== undefined ? n('rx') : a.ry !== undefined ? n('ry') : 0;
        const ry0 = a.ry !== undefined ? n('ry') : rx0;
        rs = [rectRing(n('x'), n('y'), n('width'), n('height'), rx0, ry0)];
      } else if (name === 'circle') rs = [ellipseRing(n('cx'), n('cy'), n('r'), n('r'))];
      else if (name === 'ellipse') rs = [ellipseRing(n('cx'), n('cy'), n('rx'), n('ry'))];
      for (const r of rs) if (r.length >= 3) rings.push(r.map((p) => apply(m, p)));
    }
    if (!selfClose) stack.push({ name, m, skip });
  }
  return rings;
}

// --- Simplificación y normalización -------------------------------------------

/** Área con signo (positiva = horario en pantalla, y hacia abajo). */
export function signedArea(pts: Pt[]): number {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    s += a.x * b.y - b.x * a.y;
  }
  return s / 2;
}

function segDist(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
}

/** Douglas-Peucker sobre una polilínea abierta. */
function dp(pts: Pt[], eps: number): Pt[] {
  if (pts.length < 3) return pts;
  let idx = 0;
  let max = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = segDist(pts[i], pts[0], pts[pts.length - 1]);
    if (d > max) {
      max = d;
      idx = i;
    }
  }
  if (max <= eps) return [pts[0], pts[pts.length - 1]];
  const l = dp(pts.slice(0, idx + 1), eps);
  const r = dp(pts.slice(idx), eps);
  return [...l.slice(0, -1), ...r];
}

/** Simplifica un anillo cerrado, subiendo la tolerancia hasta caber en `max` vértices. */
export function simplifyRing(ring: Pt[], diag: number, max = MAX_SHAPE_POINTS): Pt[] {
  // Se parte por el punto más alejado del primero para que el cierre no sea un vértice «obligado».
  let far = 0;
  let best = -1;
  ring.forEach((p, i) => {
    const d = Math.hypot(p.x - ring[0].x, p.y - ring[0].y);
    if (d > best) {
      best = d;
      far = i;
    }
  });
  const a = ring.slice(0, far + 1);
  const b = [...ring.slice(far), ring[0]];
  let eps = diag * 0.0015;
  for (let k = 0; k < 40; k++) {
    const out = [...dp(a, eps).slice(0, -1), ...dp(b, eps).slice(0, -1)];
    if (out.length <= max) return out;
    eps *= 1.4;
  }
  return ring.filter((_, i) => i % Math.ceil(ring.length / max) === 0);
}

/** Quita vértices repetidos (o casi) seguidos, incluido el último = primero. */
const dedupe = (pts: Pt[], tol: number): Pt[] => {
  const out: Pt[] = [];
  for (const p of pts) {
    const q = out[out.length - 1];
    if (!q || Math.hypot(p.x - q.x, p.y - q.y) > tol) out.push(p);
  }
  while (out.length > 1 && Math.hypot(out[0].x - out[out.length - 1].x, out[0].y - out[out.length - 1].y) <= tol) out.pop();
  return out;
};

/** Contorno del SVG: el contorno cerrado de mayor área, simplificado y normalizado a la caja 0…1. */
export function outlineFromSvg(svg: string): SvgOutline {
  const rings = svgRings(svg)
    .filter((r) => r.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)))
    .map((r) => ({ r, a: Math.abs(signedArea(r)) }))
    .filter((x) => x.a > 0)
    .sort((p, q) => q.a - p.a);
  if (rings.length === 0) throw new TKError('err.svgNoShape', 'El SVG no contiene ninguna forma cerrada que se pueda usar como contorno');
  let ring = rings[0].r;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const p of ring) {
    x0 = Math.min(x0, p.x);
    y0 = Math.min(y0, p.y);
    x1 = Math.max(x1, p.x);
    y1 = Math.max(y1, p.y);
  }
  const w = x1 - x0;
  const h = y1 - y0;
  const diag = Math.hypot(w, h);
  if (w <= 0 || h <= 0) throw new TKError('err.svgNoShape', 'El SVG no contiene ninguna forma cerrada que se pueda usar como contorno');
  ring = dedupe(simplifyRing(dedupe(ring, diag * 1e-5), diag), diag * 1e-4);
  if (ring.length < 3) throw new TKError('err.svgNoShape', 'El SVG no contiene ninguna forma cerrada que se pueda usar como contorno');
  if (signedArea(ring) < 0) ring.reverse();
  const r4 = (n: number) => Math.round(n * 10000) / 10000;
  return {
    points: ring.map((p) => ({ x: r4((p.x - x0) / w), y: r4((p.y - y0) / h) })),
    aspect: w / h
  };
}

/** Encaja una caja (centro `cx,cy`, tamaño máximo `w`×`h`) a la proporción `aspect` sin salirse. */
export function fitAspect(w: number, h: number, aspect: number): { w: number; h: number } {
  const a = Math.max(0.01, Math.min(100, aspect));
  return w / h > a ? { w: Math.max(12, h * a), h } : { w, h: Math.max(12, w / a) };
}
