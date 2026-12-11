import type { Species } from '../types';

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
};

/** Aplica la verificación (si existe) a una ficha. */
export function aplicarVerificacion(s: Species): Species {
  const v = VERIFICACIONES[s.id];
  if (!v) return s;
  const out: Species = { ...s, ...v.ajustes, verificado: true, fuente: v.fuente, fechaVerificacion: FECHA_VERIFICACION };
  if (v.nota) out.notas = `${s.notas} ${v.nota}`;
  return out;
}
