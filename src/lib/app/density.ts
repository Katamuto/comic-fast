/**
 * Densidad de la interfaz: cuánto espacio ocupan paneles, barras y controles.
 *  - normal:  la de siempre.
 *  - compact: paneles más estrechos y controles más bajos (portátiles, pantallas pequeñas).
 *  - minimal: lo mínimo imprescindible (tabletas pequeñas, pantallas muy bajas).
 * Se aplica con `data-density` en <html>; las medidas concretas están en app.css (variables --d-*).
 * Lógica pura: se prueba con node.
 */
export const DENSITIES = ['normal', 'compact', 'minimal'] as const;
export type Density = (typeof DENSITIES)[number];

export const parseDensity = (v: unknown): Density | null => (DENSITIES.includes(v as Density) ? (v as Density) : null);

/**
 * Densidad sugerida la primera vez (cuando la persona aún no ha elegido) según el área útil de la ventana en px.
 * Pantallas bajas o estrechas arrancan compactas para dejar sitio al lienzo.
 */
export function defaultDensity(width: number, height: number): Density {
  if (width <= 0 || height <= 0) return 'normal';
  if (height < 600 || width < 900) return 'minimal';
  if (height < 800 || width < 1280) return 'compact';
  return 'normal';
}

/** Siguiente densidad al pulsar el botón de la barra (normal → compacta → mínima → normal). */
export const nextDensity = (d: Density): Density => DENSITIES[(DENSITIES.indexOf(d) + 1) % DENSITIES.length];
