import { SPECIES, getSpecies } from '../data/species';
import { PLANTS } from '../data/plants';
import { plantFit } from '../logic';

describe('tabla de especies', () => {
  it('tiene al menos 150 especies con ids únicos', () => {
    expect(SPECIES.length).toBeGreaterThanOrEqual(150);
    expect(new Set(SPECIES.map((s) => s.id)).size).toBe(SPECIES.length);
  });

  it.each(SPECIES.map((s) => [s.id, s] as const))('%s tiene datos coherentes', (_id, s) => {
    for (const r of [s.temperatura, s.ph, s.gh]) expect(r[0]).toBeLessThan(r[1]);
    expect(s.temperatura[0]).toBeGreaterThanOrEqual(5);
    expect(s.temperatura[1]).toBeLessThanOrEqual(35);
    expect(s.ph[0]).toBeGreaterThanOrEqual(3);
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

describe('ampliación de datos', () => {
  it('hay especies marinas y de agua dulce', () => {
    expect(SPECIES.filter((s) => s.agua === 'marina').length).toBeGreaterThanOrEqual(40);
    expect(SPECIES.filter((s) => s.agua === 'dulce').length).toBeGreaterThanOrEqual(100);
  });
  it('todas tienen zona del acuario y dieta', () => {
    for (const s of SPECIES) {
      expect(s.nivel).toBeTruthy();
      expect(s.dieta).toBeTruthy();
    }
  });
  it('toda ficha verificada tiene fuente https y fecha', () => {
    for (const s of SPECIES.filter((x) => x.verificado)) {
      expect(s.fuente).toMatch(/^https:\/\//);
      expect(s.fechaVerificacion).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    expect(SPECIES.filter((x) => !x.verificado && x.fuente)).toHaveLength(0);
  });
});

describe('plantas', () => {
  it('tiene al menos 30 plantas con ids únicos y datos coherentes', () => {
    expect(PLANTS.length).toBeGreaterThanOrEqual(30);
    expect(new Set(PLANTS.map((p) => p.id)).size).toBe(PLANTS.length);
    for (const p of PLANTS) {
      for (const r of [p.temperatura, p.ph, p.gh]) expect(r[0]).toBeLessThan(r[1]);
      if (p.confianza === 'media') expect(p.revisar).toBeTruthy();
    }
  });
  it('plantFit distingue ideal / aceptable / no apta', () => {
    const anubias = PLANTS.find((p) => p.id === 'anubias')!;
    expect(plantFit({ temperatura: 25, ph: 7, gh: 8 }, anubias)).toBe('ideal');
    expect(plantFit({ temperatura: 30, ph: 7, gh: 8 }, anubias)).toBe('aceptable');
    expect(plantFit({ temperatura: 34, ph: 7, gh: 8 }, anubias)).toBe('no-apta');
  });
});

import { fotoDe, TOTAL_CON_FOTO } from '../data/imagenes';
describe('fotos de especies', () => {
  it('casi todas las especies tienen foto con autor, licencia abierta y enlace', () => {
    expect(TOTAL_CON_FOTO).toBeGreaterThanOrEqual(170);
    for (const s of SPECIES) {
      const f = fotoDe(s.id);
      if (!f) continue;
      expect(f.url).toMatch(/^https:\/\/upload\.wikimedia\.org|^https:\/\/thumb\.wikimedia\.org/);
      expect(f.autor.length).toBeGreaterThan(0);
      expect(f.licencia).toMatch(/CC0|Public domain|CC BY|Attribution|free use/i);
      expect(f.licencia).not.toMatch(/NC|ND/);
      expect(f.fuente).toMatch(/^https:\/\/commons\.wikimedia\.org/);
    }
  });
});

import { fotoPlantaDe, TOTAL_PLANTAS_CON_FOTO } from '../data/imagenesPlantas';
import { limitaZoom, zoomPellizco, distancia, maxDesplazamiento, limitaDesplazamiento, ZOOM_MAX } from '../logic/zoom';
describe('fotos de plantas', () => {
  it('la mayoría tiene foto con autor, licencia abierta y enlace; el resto usa marcador', () => {
    expect(TOTAL_PLANTAS_CON_FOTO).toBeGreaterThanOrEqual(24);
    expect(PLANTS.filter((p) => !fotoPlantaDe(p.id)).length).toBeLessThanOrEqual(7);
    for (const p of PLANTS) {
      const f = fotoPlantaDe(p.id);
      if (!f) continue;
      expect(f.url).toMatch(/^https:\/\/upload\.wikimedia\.org|^https:\/\/thumb\.wikimedia\.org/);
      expect(f.autor.length).toBeGreaterThan(0);
      expect(f.licencia).toMatch(/CC0|Public domain|CC BY/i);
      expect(f.licencia).not.toMatch(/NC|ND/);
      expect(f.fuente).toMatch(/^https:\/\/commons\.wikimedia\.org/);
    }
  });
  it('no hay fotos para ids que no son plantas', () => {
    expect(fotoPlantaDe('no-existe')).toBeUndefined();
  });
});
describe('zoom del visor', () => {
  it('limita el zoom entre 1 y el máximo', () => {
    expect(limitaZoom(0.2)).toBe(1);
    expect(limitaZoom(99)).toBe(ZOOM_MAX);
    expect(limitaZoom(NaN)).toBe(1);
  });
  it('el pellizco escala según la distancia entre dedos', () => {
    expect(zoomPellizco(1, 100, 200)).toBe(2);
    expect(zoomPellizco(2, 100, 50)).toBe(1);
    expect(zoomPellizco(1, 100, 900)).toBe(ZOOM_MAX);
    expect(zoomPellizco(2, 0, 50)).toBe(2);
  });
  it('mide distancias y limita el arrastre para no dejar huecos', () => {
    expect(distancia({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
    expect(maxDesplazamiento(300, 1)).toBe(0);
    expect(maxDesplazamiento(300, 2)).toBe(150);
    expect(limitaDesplazamiento(500, 300, 2)).toBe(150);
    expect(limitaDesplazamiento(-500, 300, 2)).toBe(-150);
    expect(limitaDesplazamiento(40, 300, 1)).toBe(0);
  });
});
