import { PARAMS, estadoValor, leerGuardado, crearAcuario, pathSuave, pathRelleno, rangoIdeal, resumen, serializar, serie, entradasEjemplo } from '../logic';
import { SPECIES } from '../data/species';
import type { Entry } from '../logic';

const DIA = 86_400_000;
const ahora = Date.UTC(2026, 11, 11);
const e = (dias: number, ph: number, id = String(dias)): Entry => ({ id, fecha: ahora - dias * DIA, valores: { ph } });

describe('serie', () => {
  const es = [e(40, 6.5), e(3, 7.2), e(10, 7.0), e(1, 7.4)];
  it('ordena por fecha y filtra por periodo', () => {
    expect(serie(es, 'ph', 7, ahora).map((p) => p.v)).toEqual([7.2, 7.4]);
    expect(serie(es, 'ph', 30, ahora).map((p) => p.v)).toEqual([7.0, 7.2, 7.4]);
    expect(serie(es, 'ph', null, ahora)).toHaveLength(4);
  });
  it('ignora entradas sin ese parámetro', () => {
    expect(serie(es, 'nitratos', null, ahora)).toEqual([]);
  });
});

describe('rangoIdeal', () => {
  it('usa rango genérico para amoníaco y nitratos', () => {
    expect(rangoIdeal('amoniaco', [])).toEqual([0, 0.25]);
    expect(rangoIdeal('nitratos', [])).toEqual([0, 40]);
  });
  it('sin peces no hay zona para pH', () => {
    expect(rangoIdeal('ph', [])).toBeNull();
  });
  it('intersecta los rangos de los peces', () => {
    const [a, b] = SPECIES.filter((s) => s.agua !== 'marina');
    const r = rangoIdeal('ph', [a.id]);
    expect(r).toEqual(a.ph);
    const ambos = rangoIdeal('ph', [a.id, b.id]);
    if (ambos) {
      expect(ambos[0]).toBe(Math.max(a.ph[0], b.ph[0]));
      expect(ambos[1]).toBe(Math.min(a.ph[1], b.ph[1]));
    }
  });
});

describe('estado y resumen', () => {
  it('estadoValor', () => {
    expect(estadoValor(7, [6.5, 7.5])).toBe('ok');
    expect(estadoValor(8, [6.5, 7.5])).toBe('fuera');
    expect(estadoValor(8, null)).toBe('sin-rango');
  });
  it('resumen y tendencia', () => {
    const p = serie([e(3, 7.0), e(2, 7.2), e(1, 7.6)], 'ph', null, ahora);
    const r = resumen(p, 'ph')!;
    expect(r).toMatchObject({ ultimo: 7.6, min: 7.0, max: 7.6, tendencia: 'sube' });
    expect(resumen([], 'ph')).toBeNull();
  });
});

describe('curvas', () => {
  const pts = [{ x: 0, y: 10 }, { x: 10, y: 50 }, { x: 20, y: 50 }, { x: 30, y: 20 }];
  it('genera una curva con un tramo por segmento y sin salirse en vertical', () => {
    const d = pathSuave(pts);
    expect(d.startsWith('M0 10')).toBe(true);
    expect(d.match(/C/g)).toHaveLength(3);
    const nums = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
    expect(Math.min(...nums)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...nums)).toBeLessThanOrEqual(50);
  });
  it('relleno cierra hacia el fondo', () => {
    expect(pathRelleno(pts, 100).endsWith('L30 100 L0 100 Z')).toBe(true);
    expect(pathRelleno([pts[0]], 100)).toBe('');
  });
});

describe('guardado de acuarios', () => {
  it('ida y vuelta', () => {
    const a = crearAcuario('Salón', 'marina');
    a.peces = [{ speciesId: 'x', cantidad: 3 }];
    a.registros = entradasEjemplo(ahora);
    const back = leerGuardado(serializar({ version: 1, activoId: a.id, acuarios: [a] }))!;
    expect(back.acuarios[0]).toEqual(a);
    expect(back.activoId).toBe(a.id);
  });
  it('tolera datos rotos', () => {
    expect(leerGuardado(null)).toBeNull();
    expect(leerGuardado('no es json')).toBeNull();
    expect(leerGuardado('{"acuarios":[{"id":"1","litros":"mucho","peces":[{"cantidad":2}]}]}')!.acuarios[0]).toMatchObject({ id: '1', nombre: 'Mi acuario', litros: 60, peces: [] });
  });
  it('cada parámetro tiene ficha', () => {
    expect(PARAMS.map((p) => p.id).sort()).toEqual(['amoniaco', 'gh', 'nitratos', 'nitritos', 'ph', 'temperatura']);
  });
});
