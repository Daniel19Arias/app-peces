import { getSpecies } from '../data/species';
import { checkPair, checkSameSpecies, checkTank, checkWaterForSpecies } from '../logic';
import type { Species } from '../types';

const sp = (id: string): Species => {
  const s = getSpecies(id);
  if (!s) throw new Error(`falta ${id}`);
  return s;
};

describe('checkWaterForSpecies', () => {
  const neon = sp('neon');
  it('sin incidencias dentro de rango', () => {
    expect(checkWaterForSpecies({ temperatura: 24, ph: 6.5, gh: 5 }, neon)).toEqual([]);
  });
  it('aviso si se sale poco', () => {
    const r = checkWaterForSpecies({ temperatura: 27, ph: 6.5, gh: 5 }, neon);
    expect(r).toHaveLength(1);
    expect(r[0].severity).toBe('aviso');
  });
  it('incompatible si se sale mucho', () => {
    const r = checkWaterForSpecies({ temperatura: 32, ph: 8.5, gh: 5 }, neon);
    expect(r.map((i) => i.severity)).toEqual(['incompatible', 'incompatible']);
  });
  it('los límites son inclusivos', () => {
    expect(checkWaterForSpecies({ temperatura: 25, ph: 7.5, gh: 12 }, neon)).toEqual([]);
  });
});

describe('checkPair', () => {
  it('neón + corydora bronce: compatibles salvo márgenes', () => {
    expect(checkPair(sp('neon'), sp('cory-bronce')).severity).not.toBe('incompatible');
  });
  it('escalar se come al neón', () => {
    const r = checkPair(sp('escalar'), sp('neon'));
    expect(r.severity).toBe('incompatible');
    expect(r.issues.some((i) => i.code === 'depredacion')).toBe(true);
  });
  it('oscar + neón incompatibles (agresivo y depredador)', () => {
    expect(checkPair(sp('oscar'), sp('neon')).severity).toBe('incompatible');
  });
  it('barbo tigre avisa con betta (muerde aletas)', () => {
    const r = checkPair(sp('barbo-tigre'), sp('betta'));
    expect(r.issues.some((i) => i.code === 'muerde-aletas')).toBe(true);
  });
  it('rangos sin solape: dorado y disco', () => {
    const r = checkPair(sp('dorado'), sp('disco'));
    expect(r.severity).toBe('incompatible');
    expect(r.issues.some((i) => i.code === 'rango-temperatura-sin-solape')).toBe(true);
  });
  it('agua blanda vs dura: neón y molly no son compatibles', () => {
    // Con los rangos verificados del neón (GH 1–12, pH hasta 7,5) solo rozan el molly: aviso.
    expect(checkPair(sp('neon'), sp('molly')).severity).not.toBe('compatible');
  });
  it('es simétrica', () => {
    const a = checkPair(sp('escalar'), sp('guppy'));
    const b = checkPair(sp('guppy'), sp('escalar'));
    expect(a.severity).toBe(b.severity);
    expect(a.issues.map((i) => i.code).sort()).toEqual(b.issues.map((i) => i.code).sort());
  });
});

describe('checkSameSpecies', () => {
  it('betta: dos ejemplares incompatibles', () => {
    expect(checkSameSpecies(sp('betta'), 2)[0].severity).toBe('incompatible');
    expect(checkSameSpecies(sp('betta'), 1)).toEqual([]);
  });
  it('banco por debajo del mínimo avisa', () => {
    expect(checkSameSpecies(sp('neon'), 3)[0].code).toBe('grupo-pequeno');
    expect(checkSameSpecies(sp('neon'), 8)).toEqual([]);
  });
});

describe('checkTank', () => {
  it('acuario comunitario sano sin incidencias graves', () => {
    const r = checkTank({
      litros: 120,
      agua: { temperatura: 25, ph: 6.8, gh: 6 },
      peces: [
        { speciesId: 'neon', cantidad: 8 },
        { speciesId: 'cory-panda', cantidad: 6 },
      ],
    });
    expect(r.severity).not.toBe('incompatible');
  });
  it('detecta agua incorrecta, depredador y sobrepoblación', () => {
    const r = checkTank({
      litros: 30,
      agua: { temperatura: 32, ph: 6.5, gh: 5 },
      peces: [
        { speciesId: 'escalar', cantidad: 2 },
        { speciesId: 'neon', cantidad: 6 },
      ],
    });
    const codes = r.issues.map((i) => i.code);
    expect(r.severity).toBe('incompatible');
    expect(codes).toContain('agua-temperatura-alta');
    expect(codes).toContain('depredacion');
    expect(codes).toContain('sobrepoblacion');
    expect(codes).toContain('volumen-minimo');
  });
  it('especie desconocida genera aviso y no rompe', () => {
    const r = checkTank({
      litros: 100,
      agua: { temperatura: 25, ph: 7, gh: 8 },
      peces: [{ speciesId: 'xyz', cantidad: 1 }],
    });
    expect(r.issues[0].code).toBe('especie-desconocida');
  });
});

describe('agua dulce y marina', () => {
  it('no se pueden mezclar', () => {
    const r = checkPair(sp('neon'), sp('payaso-ocellaris'));
    expect(r.severity).toBe('incompatible');
    expect(r.issues[0].code).toBe('agua-mixta');
  });
  it('payaso y chromis marinos son compatibles', () => {
    expect(checkPair(sp('payaso-ocellaris'), sp('chromis-verde')).severity).not.toBe('incompatible');
  });
});
