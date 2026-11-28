/**
 * Utilidades de nombres para los recursos (tramas, texturas e imágenes de stock).
 * Los nombres de archivo y carpeta llevan un prefijo numérico solo para ordenar.
 */

/** Orden «natural»: «img2» va antes que «img10» y no distingue mayúsculas ni tildes. */
export const naturalCompare = (a: string, b: string): number =>
  a.localeCompare(b, 'es', { numeric: true, sensitivity: 'base' });

/** «03-Vehículos_de_policía» → «Vehículos de policía». El prefijo numérico se descarta. */
export function cleanName(raw: string): string {
  const s = raw
    .replace(/^\d+[-_. ]+/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : raw;
}
