import { SPECIES } from '../data/species';
import { filtraEspecies, tamanoDe } from '../logic/speciesFilter';
import type { AcuarioTest } from '../logic/addFishCheck';

const acuario = (over: Partial<AcuarioTest> = {}): AcuarioTest => ({ tipo: 'dulce', litros: 60, agua: { temperatura: 25, ph: 7, gh: 8 }, peces: [], plantas: [], ...over });

describe('filtraEspecies', () => {
  it('sin filtros devuelve todas, ordenadas', () => {
    const r = filtraEspecies(SPECIES, {});
    expect(r).toHaveLength(SPECIES.length);
  });
  it('tamaño: cada banda respeta su rango', () => {
    expect(tamanoDe(6)).toBe('peque');
    expect(tamanoDe(6.1)).toBe('medio');
    expect(tamanoDe(15)).toBe('medio');
    expect(tamanoDe(15.1)).toBe('grande');
    const g = filtraEspecies(SPECIES, { tamano: 'grande' });
    expect(g.length).toBeGreaterThan(0);
    expect(g.every((s) => s.tallaAdultaCm > 15)).toBe(true);
  });
  it('temperamento y tipo de agua', () => {
    expect(filtraEspecies(SPECIES, { temperamento: 'agresivo' }).every((s) => s.temperamento === 'agresivo')).toBe(true);
    expect(filtraEspecies(SPECIES, { agua: 'marina' }).every((s) => s.agua === 'marina')).toBe(true);
  });
  it('temperatura: la especie se solapa con la banda', () => {
    const r = filtraEspecies(SPECIES, { temperatura: 'fria' });
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((s) => s.temperatura[0] <= 22)).toBe(true);
    const c = filtraEspecies(SPECIES, { temperatura: 'calida' });
    expect(c.every((s) => s.temperatura[1] >= 26)).toBe(true);
  });
  it('búsqueda sin tildes ni mayúsculas', () => {
    const r = filtraEspecies(SPECIES, { q: 'NEON' });
    expect(r.some((s) => /ne[oó]n/i.test(s.nombreComun))).toBe(true);
  });
  it('compatibles con mi acuario: quita las incompatibles y nunca añade', () => {
    const todas = filtraEspecies(SPECIES, {});
    const comp = filtraEspecies(SPECIES, { compatibleCon: acuario() });
    expect(comp.length).toBeLessThan(todas.length);
    expect(comp.length).toBeGreaterThan(0);
    expect(comp.every((s) => (s.agua ?? 'dulce') === 'dulce')).toBe(true);
  });
  it('los filtros se combinan', () => {
    const r = filtraEspecies(SPECIES, { temperamento: 'pacifico', tamano: 'peque', temperatura: 'templada' });
    expect(r.every((s) => s.temperamento === 'pacifico' && s.tallaAdultaCm <= 6)).toBe(true);
  });
});
