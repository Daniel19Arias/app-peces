import type { Species } from '../types';
import { FILAS_VERIF } from './verificacionLote';
import { FUENTE_TALLA, TALLAS_MARINAS } from './tallasMarinas';

/**
 * Fichas contrastadas con una fuente fiable. Se aplican POR ENCIMA de los datos
 * originales (species.ts / speciesExtra.ts), así que añadir una especie nueva
 * no choca con este archivo. Una especie solo está aquí si de verdad se miró su
 * página de la fuente; el resto sigue como "Sin verificar".
 *
 * `ajustes` contiene SOLO los campos que la fuente confirma o corrige.
 * Los campos que la fuente no cubre (p. ej. temperamento si no lo indica)
 * se quedan como estaban y se explican en `nota`.
 */
export interface Verificacion {
  fuente: string;
  ajustes: Partial<Species>;
  nota?: string;
}

const SF = 'https://seriouslyfish.com/species/';
export const FECHA_VERIFICACION = '2026-12-11';

export const VERIFICACIONES: Record<string, Verificacion> = {
  neon: { fuente: SF + 'paracheirodon-innesi',
    ajustes: { temperatura: [21, 25], ph: [4.0, 7.5], gh: [1, 12], tallaAdultaCm: 3.5, litrosMinimos: 54, grupoMinimo: 8 },
    nota: 'Tamaño: 3 cm sin contar la cola (SL); se deja 3,5 cm de largo total.' },
  cardenal: { fuente: SF + 'paracheirodon-axelrodi',
    ajustes: { temperatura: [23, 29], ph: [3.5, 7.5], gh: [1, 12], tallaAdultaCm: 3.5, litrosMinimos: 54, grupoMinimo: 8, revisar: undefined, confianza: 'alta' },
    nota: 'Los ejemplares salvajes rinden mejor en agua más ácida.' },
  guppy: { fuente: SF + 'poecilia-reticulata',
    ajustes: { temperatura: [17, 28], ph: [7.0, 8.5], gh: [8, 30], tallaAdultaCm: 6, litrosMinimos: 41 },
    nota: 'La fuente no da un grupo mínimo; se mantiene 3 (varias hembras por macho).' },
  platy: { fuente: SF + 'xiphophorus-maculatus',
    ajustes: { temperatura: [20, 26], ph: [7.0, 8.2], gh: [10, 30], tallaAdultaCm: 5, litrosMinimos: 54 },
    nota: 'La fuente no da un grupo mínimo; se mantiene 3 (más hembras que machos).' },
  espada: { fuente: SF + 'xiphophorus-hellerii',
    ajustes: { temperatura: [16, 28], ph: [7.0, 8.0], gh: [10, 25], tallaAdultaCm: 14, litrosMinimos: 108 },
    nota: 'La fuente no indica temperamento ni grupo mínimo; esos dos datos siguen sin contrastar.' },
  betta: { fuente: SF + 'betta-splendens',
    ajustes: { temperatura: [22, 30], ph: [6.0, 8.0], gh: [1, 15], tallaAdultaCm: 7, litrosMinimos: 41, temperamento: 'agresivo' },
    nota: 'La fuente lo describe como agresivo; mejor solo en su acuario.' },
  'danio-cebra': { fuente: SF + 'danio-rerio',
    ajustes: { temperatura: [18, 25], ph: [6.0, 8.0], gh: [5, 20], tallaAdultaCm: 5, litrosMinimos: 81, grupoMinimo: 8 } },
  'cory-bronce': { fuente: SF + 'corydoras-aeneus',
    ajustes: { temperatura: [21, 27], ph: [6.0, 8.0], gh: [2, 15], tallaAdultaCm: 7.5, litrosMinimos: 72, grupoMinimo: 6 } },
  escalar: { fuente: SF + 'pterophyllum-scalare',
    ajustes: { temperatura: [24, 30], ph: [6.0, 7.4], gh: [0, 15], tallaAdultaCm: 15, litrosMinimos: 200 },
    nota: 'La fuente lo llama "pacífico" pero puede comerse tetras pequeños y pelear con los suyos; se mantiene semiagresivo por precaución.' },
  ramirezi: { fuente: SF + 'mikrogeophagus-ramirezi',
    ajustes: { temperatura: [27, 30], ph: [4.0, 7.0], gh: [1, 10], tallaAdultaCm: 4, litrosMinimos: 54 },
    nota: 'La fuente no indica temperamento; ese dato sigue sin contrastar.' },
  oscar: { fuente: SF + 'astronotus-ocellatus',
    ajustes: { temperatura: [20, 28], ph: [6.0, 7.5], gh: [5, 20], tallaAdultaCm: 35, litrosMinimos: 540 },
    nota: 'La fuente no indica temperamento; se mantiene como estaba. Es depredador: no con peces pequeños.' },
  disco: { fuente: SF + 'symphysodon-aequifasciatus',
    ajustes: { temperatura: [26, 30], ph: [5.0, 7.0], gh: [0, 5], tallaAdultaCm: 15, litrosMinimos: 255 },
    nota: 'La fuente pide grupo pero no da un número; se mantiene 5.' },
  endler: { fuente: SF + 'poecilia-wingei',
    ajustes: { temperatura: [24, 30], ph: [7.0, 8.5], gh: [15, 35], tallaAdultaCm: 2.5, litrosMinimos: 41 },
    nota: 'La fuente no da un grupo mínimo; se mantiene 4 (varias hembras por macho).' },
  limon: { fuente: SF + 'hyphessobrycon-pulchripinnis',
    ajustes: { temperatura: [20, 28], ph: [5.0, 7.5], gh: [1, 12], tallaAdultaCm: 4, litrosMinimos: 72, grupoMinimo: 8 } },
  serpae: { fuente: SF + 'hyphessobrycon-eques',
    ajustes: { temperatura: [20, 28], ph: [5.0, 7.5], gh: [1, 15], tallaAdultaCm: 4, litrosMinimos: 72, grupoMinimo: 12 },
    nota: 'La fuente lo describe como muy bullicioso y agresivo en comunidad; necesita grupo grande.' },
  'barbo-tigre': { fuente: SF + 'puntigrus-tetrazona',
    ajustes: { temperatura: [20, 26], ph: [5.0, 8.0], gh: [1, 20], tallaAdultaCm: 6, litrosMinimos: 72, grupoMinimo: 8 },
    nota: 'La fuente lo llama territorial y muy agresivo con las aletas si hay pocos ejemplares.' },
  convicto: { fuente: SF + 'amatitlania-nigrofasciata',
    ajustes: { temperatura: [24, 28], ph: [6.0, 8.0], gh: [5, 25], tallaAdultaCm: 15 },
    nota: 'La fuente no da litros mínimos (solo base de 90 × 30 cm para una pareja); litros sin contrastar.' },
  'cory-panda': { fuente: SF + 'corydoras-panda',
    ajustes: { temperatura: [22, 25], ph: [6.0, 7.4], gh: [1, 12], tallaAdultaCm: 5, litrosMinimos: 41, grupoMinimo: 6 } },
  'cory-pigmeo': { fuente: SF + 'corydoras-pygmaeus',
    ajustes: { temperatura: [22, 26], ph: [6.4, 7.4], gh: [0, 8], tallaAdultaCm: 3, litrosMinimos: 41 },
    nota: 'La fuente recomienda al menos 6, mejor 10 o más; se mantiene 8.' },
  ember: { fuente: SF + 'hyphessobrycon-amandae',
    ajustes: { temperatura: [20, 28], ph: [5.0, 7.0], gh: [1, 10], tallaAdultaCm: 2, litrosMinimos: 41, grupoMinimo: 8 } },
  'gurami-perla': { fuente: SF + 'trichopodus-leerii',
    ajustes: { temperatura: [24, 30], ph: [5.5, 8.0], gh: [2, 30], tallaAdultaCm: 12, litrosMinimos: 81 },
    nota: 'Los machos son territoriales entre sí.' },
  'rasbora-arlequin': { fuente: SF + 'trigonostigma-heteromorpha',
    ajustes: { temperatura: [21, 28], ph: [5.0, 7.5], gh: [1, 12], tallaAdultaCm: 4.5, litrosMinimos: 54, grupoMinimo: 8 } },
  'rasbora-galaxia': { fuente: SF + 'danio-margaritatus',
    ajustes: { temperatura: [20, 26], ph: [6.5, 7.5], gh: [5, 15], tallaAdultaCm: 2, litrosMinimos: 41 },
    nota: 'La fuente aconseja 20 o más ejemplares; los machos se enfrentan entre sí. Tímido.' },
  kribensis: { fuente: SF + 'pelvicachromis-pulcher',
    ajustes: { temperatura: [24, 27], ph: [5.0, 7.5], gh: [0, 12], tallaAdultaCm: 10, litrosMinimos: 71, revisar: undefined, confianza: 'alta' },
    nota: 'Se vende mejor en pareja o grupo de 6 jóvenes; territorial al reproducirse.' },
};

/** Aplica la verificación (si existe) a una ficha. */
export function aplicarVerificacion(s: Species): Species {
  let v = VERIFICACIONES[s.id];
  if (!v) {
    const f = FILAS_VERIF.find((r) => r[0] === s.id);
    if (!f) {
      const t = TALLAS_MARINAS.find((r) => r[0] === s.id);
      return t ? { ...s, tallaAdultaCm: t[2], tallaFuente: `${FUENTE_TALLA}${t[1]}.html`, fechaVerificacion: FECHA_VERIFICACION } : s;
    }
    const sl = f[8] / 10;
    const ajustes: Partial<Species> = {
      temperatura: [f[2], f[3]], ph: [f[4], f[5]], gh: [f[6], f[7]],
      ...(Math.abs(s.tallaAdultaCm - sl) / sl > 0.25 && { tallaAdultaCm: sl }),
      ...(f[9] !== null && { litrosMinimos: f[9] }),
      ...(f[10] !== null && { grupoMinimo: f[10] }),
      revisar: undefined, confianza: 'alta',
    };
    v = { fuente: SF + f[1], ajustes };
  }
  const out: Species = { ...s, ...v.ajustes, verificado: true, fuente: v.fuente, fechaVerificacion: FECHA_VERIFICACION };
  if (v.nota) out.notas = `${s.notas} ${v.nota}`;
  return out;
}
