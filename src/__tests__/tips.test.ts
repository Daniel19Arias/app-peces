import { crearAcuario, consejoDelDia, consejosPersonales, numeroDeDia, TOTAL_CONSEJOS_GENERALES } from '../logic';
import { SPECIES } from '../data/species';
import { PLANTS } from '../data/plants';
import { EN_TEXTOS } from '../i18n/en';

const DIA = 86_400_000;
const hoy = new Date(2026, 5, 10, 9).getTime();

describe('consejos diarios', () => {
  it('es el mismo durante todo el día y cambia al siguiente', () => {
    const a = crearAcuario('x'); a.peces = [{ speciesId: SPECIES[0].id, cantidad: 4 }];
    expect(consejoDelDia(a, hoy).id).toBe(consejoDelDia(a, new Date(2026, 5, 10, 23, 59).getTime()).id);
    expect(numeroDeDia(hoy + DIA)).toBe(numeroDeDia(hoy) + 1);
  });

  it('usa los peces y plantas del usuario', () => {
    const a = crearAcuario('x');
    a.peces = [{ speciesId: SPECIES[0].id, cantidad: 4 }];
    a.plantas = [PLANTS[0].id];
    a.registros = [{ id: 'r', fecha: hoy, valores: { ph: 7 } }];
    const ids = consejosPersonales(a, hoy).map((c) => c.id);
    expect(ids.some((i) => i.startsWith(`f-${SPECIES[0].id}-`))).toBe(true);
    expect(ids.some((i) => i.startsWith(`l-${PLANTS[0].id}-`))).toBe(true);
    const vistos = new Set(Array.from({ length: 30 }, (_, i) => consejoDelDia(a, hoy + i * DIA)).filter((c) => c.personal).map((c) => c.id));
    expect(vistos.size).toBeGreaterThan(3);
  });

  it('sin peces ni plantas sigue dando consejos (generales o «ciclar»)', () => {
    const a = crearAcuario('x');
    const c = Array.from({ length: 30 }, (_, i) => consejoDelDia(a, hoy + i * DIA));
    expect(c.every((x) => x.texto.length > 10)).toBe(true);
    expect(new Set(c.map((x) => x.id)).size).toBeGreaterThanOrEqual(Math.min(TOTAL_CONSEJOS_GENERALES, 5));
  });

  it('avisa si hace una semana que no se mide el agua', () => {
    const a = crearAcuario('x'); a.peces = [{ speciesId: SPECIES[0].id, cantidad: 4 }];
    a.registros = [{ id: 'r', fecha: hoy - 10 * DIA, valores: { ph: 7 } }];
    expect(consejosPersonales(a, hoy).find((c) => c.id === 'p-medir')?.vars).toEqual({ d: 10 });
  });

  it('todos los consejos de todas las especies y plantas tienen traducción al inglés', () => {
    const a = crearAcuario('x');
    a.peces = SPECIES.map((s) => ({ speciesId: s.id, cantidad: 1 }));
    a.plantas = PLANTS.map((p) => p.id);
    const todos = [...consejosPersonales(a, hoy), ...Array.from({ length: 40 }, (_, i) => consejoDelDia(crearAcuario('y'), hoy + i * DIA))];
    for (const c of todos) expect(EN_TEXTOS[c.texto]).toBeDefined();
  });
});
