import type { Dieta, Nivel, Species, Temperament } from '../types';

const TEMP: Record<string, Temperament> = { p: 'pacifico', s: 'semiagresivo', a: 'agresivo' };
const NIVEL: Record<string, Nivel> = { s: 'superficie', m: 'medio', f: 'fondo', t: 'todos' };
const DIETA: Record<string, Dieta> = { o: 'omnivoro', h: 'herbivoro', c: 'carnivoro', i: 'insectivoro' };

export const REVISAR_GENERICO =
  'Ficha añadida de memoria a partir de rangos habituales; contrastar en FishBase / Seriously Fish antes de comprar.';

/** Decodifica nivel+dieta ("mo" = medio + omnívoro) y flags ("DFLST"). */
export function decode(nd: string, flags = '') {
  return {
    nivel: NIVEL[nd[0]],
    dieta: DIETA[nd[1]],
    ...(flags.includes('D') && { depredador: true }),
    ...(flags.includes('F') && { muerdeAletas: true }),
    ...(flags.includes('L') && { aletasLargas: true }),
    ...(flags.includes('S') && { solitario: true }),
    ...(flags.includes('T') && { territorial: true }),
  };
}

/** [id, común, científico, tMin, tMax, phMin, phMax, ghMin, ghMax, talla, temp, grupo, litros, nivel+dieta, flags, notas, revisar?] */
export type FreshRow = readonly [
  string, string, string, number, number, number, number, number, number,
  number, string, number, number, string, string, string, string?,
];

export function fresh(r: FreshRow): Species {
  return {
    id: r[0], nombreComun: r[1], nombreCientifico: r[2],
    temperatura: [r[3], r[4]], ph: [r[5], r[6]], gh: [r[7], r[8]],
    tallaAdultaCm: r[9], temperamento: TEMP[r[10]], grupoMinimo: r[11], litrosMinimos: r[12],
    ...decode(r[13], r[14]), agua: 'dulce', notas: r[15],
    confianza: 'media', revisar: r[16] ?? REVISAR_GENERICO,
  };
}

/** [id, común, científico, talla, temp, grupo, litros, nivel+dieta, flags, notas, revisar?] — marinos: 24–27 °C, pH 8.1–8.4. */
export type MarineRow = readonly [
  string, string, string, number, string, number, number, string, string, string, string?,
];

export function marine(r: MarineRow): Species {
  return {
    id: r[0], nombreComun: r[1], nombreCientifico: r[2],
    temperatura: [24, 27], ph: [8.1, 8.4], gh: [0, 30],
    tallaAdultaCm: r[3], temperamento: TEMP[r[4]], grupoMinimo: r[5], litrosMinimos: r[6],
    ...decode(r[7], r[8]), agua: 'marina', notas: r[9],
    confianza: 'media',
    revisar: r[10] ?? 'Litros mínimos y talla varían mucho según la fuente; contrastar en FishBase o guías de acuario marino.',
  };
}
