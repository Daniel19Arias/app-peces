import { SPECIES, getSpecies } from '../data/species';

describe('tabla de especies', () => {
  it('tiene al menos 50 especies con ids únicos', () => {
    expect(SPECIES.length).toBeGreaterThanOrEqual(50);
    expect(new Set(SPECIES.map((s) => s.id)).size).toBe(SPECIES.length);
  });

  it.each(SPECIES.map((s) => [s.id, s] as const))('%s tiene datos coherentes', (_id, s) => {
    for (const r of [s.temperatura, s.ph, s.gh]) expect(r[0]).toBeLessThan(r[1]);
    expect(s.temperatura[0]).toBeGreaterThanOrEqual(5);
    expect(s.temperatura[1]).toBeLessThanOrEqual(35);
    expect(s.ph[0]).toBeGreaterThanOrEqual(3.5);
    expect(s.ph[1]).toBeLessThanOrEqual(9.5);
    expect(s.tallaAdultaCm).toBeGreaterThan(0);
    expect(s.grupoMinimo).toBeGreaterThanOrEqual(1);
    expect(s.litrosMinimos).toBeGreaterThan(0);
    if (s.confianza === 'media') expect(s.revisar).toBeTruthy();
  });

  it('getSpecies encuentra por id', () => {
    expect(getSpecies('neon')?.nombreCientifico).toBe('Paracheirodon innesi');
    expect(getSpecies('no-existe')).toBeUndefined();
  });
});
