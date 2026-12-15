import { describe, expect, it } from 'vitest';
import { defaultDensity, nextDensity, parseDensity } from './density';

describe('density', () => {
  it('valida el valor guardado', () => {
    expect(parseDensity('compact')).toBe('compact');
    expect(parseDensity('enorme')).toBeNull();
    expect(parseDensity(undefined)).toBeNull();
  });
  it('sugiere según el tamaño de la ventana', () => {
    expect(defaultDensity(1920, 1080)).toBe('normal');
    expect(defaultDensity(1366, 768)).toBe('compact');
    expect(defaultDensity(1100, 900)).toBe('compact');
    expect(defaultDensity(844, 390)).toBe('minimal');
    expect(defaultDensity(0, 0)).toBe('normal');
  });
  it('el botón recorre las tres', () => {
    expect(nextDensity('normal')).toBe('compact');
    expect(nextDensity('compact')).toBe('minimal');
    expect(nextDensity('minimal')).toBe('normal');
  });
});
