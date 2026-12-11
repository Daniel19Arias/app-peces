import { alertas, fusiona, esVacio, crearAcuario } from '../logic';
import type { Entry } from '../logic';

const DIA = 86_400_000;
const ahora = Date.UTC(2026, 11, 11);
const e = (dias: number, valores: Entry['valores'], id = `${dias}-${Object.keys(valores)[0]}`): Entry => ({ id, fecha: ahora - dias * DIA, valores });

describe('alertas', () => {
  it('sin datos no avisa', () => expect(alertas([], [], ahora)).toEqual([]));
  it('amoníaco alto es peligro', () => {
    const a = alertas([e(1, { amoniaco: 0.75 })], [], ahora);
    expect(a[0]).toMatchObject({ param: 'amoniaco', gravedad: 'peligro' });
  });
  it('temperatura que se dispara avisa de cambio brusco', () => {
    const a = alertas([e(5, { temperatura: 25 }), e(3, { temperatura: 25 }), e(0, { temperatura: 29 })], [], ahora);
    expect(a.find((x) => x.param === 'temperatura')?.titulo).toMatch(/sube/);
  });
  it('estable y sano no avisa', () => {
    expect(alertas([e(4, { ph: 7 }), e(2, { ph: 7.1 }), e(0, { ph: 7 })], [], ahora)).toEqual([]);
  });
  it('tres subidas seguidas de nitritos avisan', () => {
    const a = alertas([e(4, { nitritos: 0.05 }), e(2, { nitritos: 0.15 }), e(0, { nitritos: 0.3 })], [], ahora);
    expect(a.some((x) => x.param === 'nitritos')).toBe(true);
  });
  it('ignora mediciones de hace más de 14 días', () => {
    expect(alertas([e(30, { amoniaco: 2 })], [], ahora)).toEqual([]);
  });
});

describe('fusiona', () => {
  const base = crearAcuario('A');
  const mk = (regs: Entry[], mod: number, nombre = 'A') => ({ saved: { version: 1 as const, activoId: base.id, acuarios: [{ ...base, nombre, registros: regs }] }, modificado: mod });
  it('junta registros de ambos lados y usa lo más reciente', () => {
    const r = fusiona(mk([e(2, { ph: 7 }, 'x')], 10, 'viejo'), mk([e(1, { ph: 7.2 }, 'y')], 20, 'nuevo'));
    expect(r.saved.acuarios[0].nombre).toBe('nuevo');
    expect(r.saved.acuarios[0].registros.map((x) => x.id)).toEqual(['x', 'y']);
    expect(r.modificado).toBe(20);
  });
  it('conserva acuarios que solo están en un lado', () => {
    const otro = crearAcuario('B');
    const a = mk([], 10);
    const b = { saved: { ...a.saved, acuarios: [otro] }, modificado: 5 };
    expect(fusiona(a, b).saved.acuarios).toHaveLength(2);
  });
  it('esVacio', () => {
    expect(esVacio(mk([], 1).saved)).toBe(true);
    expect(esVacio(mk([e(1, { ph: 7 })], 1).saved)).toBe(false);
  });
});
