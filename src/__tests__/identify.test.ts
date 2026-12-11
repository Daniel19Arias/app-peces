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

import { construyePrompt, nivelConfianza, validaRespuesta, CONFIANZA_MIN } from '../logic/identify';

describe('precisión: validaRespuesta y confianza', () => {
  const neon = { nombreComun: 'Tetra neón', nombreCientifico: 'Paracheirodon innesi', confianza: 80 };
  it('acepta candidatas de la base de datos y normaliza el nombre al de la base', () => {
    const r = validaRespuesta({ identificado: true, candidatas: [{ ...neon, nombreCientifico: 'paracheirodon INNESI', nombreComun: 'otro' }] }, SPECIES);
    expect(r.identificado).toBe(true);
    expect(r.candidatas[0].nombreCientifico).toBe('Paracheirodon innesi');
  });
  it('descarta especies inventadas (fuera de la base de datos)', () => {
    const r = validaRespuesta({ identificado: true, candidatas: [{ nombreComun: 'Pez fantasma', nombreCientifico: 'Piscis nullus', confianza: 90 }] }, SPECIES);
    expect(r).toEqual({ identificado: false, candidatas: [] });
  });
  it('responde no identificado si el modelo lo dice o la confianza es baja', () => {
    expect(validaRespuesta({ identificado: false, candidatas: [neon] }, SPECIES).identificado).toBe(false);
    expect(validaRespuesta({ identificado: true, candidatas: [{ ...neon, confianza: CONFIANZA_MIN - 1 }] }, SPECIES).identificado).toBe(false);
  });
  it('quita duplicados y ruido, y tolera basura', () => {
    const r = validaRespuesta({ identificado: true, candidatas: [neon, { ...neon, confianza: 20 }, { nombreComun: 'Tetra cardenal', nombreCientifico: 'Paracheirodon axelrodi', confianza: 5 }] }, SPECIES);
    expect(r.candidatas).toHaveLength(1);
    expect(validaRespuesta(null, SPECIES).identificado).toBe(false);
    expect(validaRespuesta('x', SPECIES).candidatas).toEqual([]);
  });
  it('niveles de confianza', () => {
    expect([90, 60, 30].map(nivelConfianza)).toEqual(['alta', 'media', 'baja']);
  });
  it('el prompt lista las especies permitidas y exige «no identificado» si hay duda', () => {
    const p = construyePrompt('pez', SPECIES);
    expect(p).toContain('Paracheirodon innesi');
    expect(p).toContain('identificado=false');
  });
});
