import { DICCIONARIOS, es, en, idiomaDesdeLocale, traduce } from '../i18n/strings';

describe('i18n', () => {
  it('detecta el idioma del sistema', () => {
    expect(idiomaDesdeLocale('en-US')).toBe('en');
    expect(idiomaDesdeLocale('en_GB')).toBe('en');
    expect(idiomaDesdeLocale('en')).toBe('en');
    expect(idiomaDesdeLocale('es-ES')).toBe('es');
    expect(idiomaDesdeLocale('fr-FR')).toBe('es');
    expect(idiomaDesdeLocale('enx')).toBe('es');
    expect(idiomaDesdeLocale(undefined)).toBe('es');
    expect(idiomaDesdeLocale('')).toBe('es');
  });
  it('inglés y español tienen las mismas claves, sin textos vacíos', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(es).sort());
    for (const d of Object.values(DICCIONARIOS)) for (const v of Object.values(d)) expect(v.trim()).not.toBe('');
  });
  it('sustituye variables y conserva los mismos marcadores en ambos idiomas', () => {
    expect(traduce('en', 'sp.results', { n: 5 })).toBe('5 results');
    expect(traduce('es', 'sp.search', { n: 120 })).toContain('120');
    for (const k of Object.keys(es) as (keyof typeof es)[]) {
      const marcas = (x: string) => (x.match(/\{\w+\}/g) ?? []).sort().join();
      expect(marcas(en[k])).toBe(marcas(es[k]));
    }
  });
});
