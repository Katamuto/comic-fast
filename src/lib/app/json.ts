/** Utilidades mínimas para validar JSON externo (descargas, avisos). */

/** ¿Es un objeto «normal» (no null, no array)? */
export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
