import { SPECIES } from '../data/species';
import { DEMO, enlaza, enlazaTodas, limpiaCandidatas, validaPeticion, MAX_IMAGEN_BYTES } from '../logic/identify';

const b64 = (n: number) => 'A'.repeat(n);

describe('validaPeticion', () => {
  it('acepta una imagen válida', () => expect(validaPeticion({ imagen: b64(400), tipo: 'image/jpeg' })).toBeNull());
  it('rechaza sin imagen, tipo raro, base64 inválido y exceso de tamaño', () => {
    expect(validaPeticion(null)).not.toBeNull();
    expect(validaPeticion({ tipo: 'image/jpeg' })).not.toBeNull();
    expect(validaPeticion({ imagen: b64(400), tipo: 'image/gif' })).not.toBeNull();
    expect(validaPeticion({ imagen: '!'.repeat(400), tipo: 'image/png' })).not.toBeNull();
    expect(validaPeticion({ imagen: b64(Math.ceil((MAX_IMAGEN_BYTES * 4) / 3) + 8), tipo: 'image/png' })).not.toBeNull();
  });
});

describe('limpiaCandidatas', () => {
  it('ordena, recorta a 3, acota 0–100 y descarta basura', () => {
    const r = limpiaCandidatas([
      { nombreComun: 'a', nombreCientifico: 'A a', confianza: 10 },
      { nombreComun: 'b', nombreCientifico: 'B b', confianza: 150 },
      { nombreComun: 'c', nombreCientifico: 'C c', confianza: 30 },
      { nombreComun: 'd', nombreCientifico: 'D d', confianza: 20 },
      { nombreComun: 'x' },
      'nada',
    ]);
    expect(r.map((c) => c.nombreComun)).toEqual(['b', 'c', 'd']);
    expect(r[0].confianza).toBe(100);
    expect(limpiaCandidatas('no')).toEqual([]);
  });
});

describe('enlace con la base de datos', () => {
  it('encuentra por nombre científico aunque cambien mayúsculas o tildes', () => {
    const neon = SPECIES.find((s) => s.id === 'neon')!;
    expect(enlaza({ nombreComun: '?', nombreCientifico: 'paracheirodon INNESI', confianza: 50 }, SPECIES)).toBe(neon);
  });
  it('devuelve null si la especie no está (no inventa)', () => {
    expect(enlaza({ nombreComun: 'Pez imaginario', nombreCientifico: 'Piscis nullus', confianza: 50 }, SPECIES)).toBeNull();
  });
  it('el modo demo enlaza las dos primeras y deja la tercera sin ficha', () => {
    const r = enlazaTodas(DEMO, SPECIES);
    expect(r[0].species).not.toBeNull();
    expect(r[1].species).not.toBeNull();
    expect(r[2].species).toBeNull();
  });
});

import { PLANTS } from '../data/plants';
import { DEMO_PLANTAS, enlazaPlanta, enlazaTodasPlantas } from '../logic/identify';

describe('plantas', () => {
  it('enlaza por nombre científico y no inventa', () => {
    expect(enlazaPlanta({ nombreComun: '?', nombreCientifico: 'microsorum PTEROPUS', confianza: 50 }, PLANTS)?.id).toBe('helecho-java');
    expect(enlazaPlanta({ nombreComun: 'Nada', nombreCientifico: 'Nullus plantus', confianza: 50 }, PLANTS)).toBeNull();
  });
  it('el demo enlaza las dos primeras y deja la tercera sin ficha', () => {
    const r = enlazaTodasPlantas(DEMO_PLANTAS, PLANTS);
    expect(r[0].planta).not.toBeNull();
    expect(r[1].planta).not.toBeNull();
    expect(r[2].planta).toBeNull();
  });
});
