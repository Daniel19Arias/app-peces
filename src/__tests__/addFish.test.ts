import { PLANTS } from '../data/plants';
import { getSpecies, SPECIES } from '../data/species';
import { testAnadirPez } from '../logic';
import type { AcuarioTest } from '../logic';
import type { Species } from '../types';

const sp = (id: string): Species => {
  const s = getSpecies(id);
  if (!s) throw new Error(`falta ${id}`);
  return s;
};
const vacio: AcuarioTest = { tipo: 'dulce', litros: 100, agua: { temperatura: 24, ph: 6.8, gh: 6 }, peces: [], plantas: [] };

describe('testAnadirPez', () => {
  it('verde en un acuario vacío con agua adecuada', () => {
    const r = testAnadirPez(vacio, sp('neon'));
    expect(r.severity).toBe('compatible');
    expect(r.motivos).toEqual([]);
  });
  it('rojo si mezcla agua dulce y marina', () => {
    const marino = SPECIES.find((s) => s.agua === 'marina')!;
    const r = testAnadirPez(vacio, marino);
    expect(r.severity).toBe('incompatible');
    expect(r.motivos[0].categoria).toBe('tipo');
  });
  it('rojo con agua muy fuera de rango y con acción', () => {
    const r = testAnadirPez({ ...vacio, agua: { temperatura: 32, ph: 6.8, gh: 6 } }, sp('neon'));
    expect(r.severity).toBe('incompatible');
    const m = r.motivos.find((x) => x.categoria === 'temperatura')!;
    expect(m.accion.length).toBeGreaterThan(0);
  });
  it('amarillo si faltan litros', () => {
    const r = testAnadirPez({ ...vacio, litros: 10 }, sp('neon'));
    expect(r.severity).not.toBe('compatible');
    expect(r.motivos.some((m) => m.categoria === 'litros')).toBe(true);
  });
  it('detecta convivencia con peces ya guardados', () => {
    const agresivo = SPECIES.find((s) => s.temperamento === 'agresivo' && (s.agua ?? 'dulce') === 'dulce')!;
    const r = testAnadirPez({ ...vacio, litros: 1000, peces: [{ speciesId: agresivo.id, cantidad: 1 }] }, sp('neon'));
    expect(r.severity).not.toBe('compatible');
  });
  it('avisa si es herbívoro y hay plantas', () => {
    const herb = SPECIES.find((s) => s.dieta === 'herbivoro' && (s.agua ?? 'dulce') === 'dulce');
    if (!herb) return;
    const r = testAnadirPez({ ...vacio, litros: 2000, agua: { temperatura: (herb.temperatura[0] + herb.temperatura[1]) / 2, ph: (herb.ph[0] + herb.ph[1]) / 2, gh: (herb.gh[0] + herb.gh[1]) / 2 }, plantas: [PLANTS[0].id] }, herb);
    expect(r.motivos.some((m) => m.categoria === 'plantas')).toBe(true);
  });
});
