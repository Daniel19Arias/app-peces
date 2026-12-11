import type { Issue, Severity, Species } from '../types';
import { intersect } from './waterCheck';
import { nom } from '../i18n/datos';
import { txAhora } from '../i18n/strings';

/** Un depredador se come a otro pez si es al menos este número de veces más grande. */
export const RATIO_DEPREDACION = 2.5;
/** Diferencia de tamaño a partir de la cual se avisa (por estrés/acoso). */
export const RATIO_AVISO_TAMANO = 4;
/** Solape mínimo de temperatura (°C) para considerar cómoda la convivencia. */
export const SOLAPE_MIN_TEMP = 2;
export const SOLAPE_MIN_PH = 0.5;
export const SOLAPE_MIN_GH = 3;

export interface PairResult {
  severity: Severity;
  issues: Issue[];
}

const NIVEL: Record<Severity, number> = { compatible: 0, aviso: 1, incompatible: 2 };

export function worst(issues: readonly Issue[]): Severity {
  return issues.reduce<Severity>(
    (acc, i) => (NIVEL[i.severity] > NIVEL[acc] ? i.severity : acc),
    'compatible',
  );
}

/**
 * Compatibilidad entre dos especies distintas (o la misma, para convivencia entre congéneres).
 * Es simétrica: checkPair(a, b) y checkPair(b, a) dan el mismo resultado.
 */
export function checkPair(a: Species, b: Species): PairResult {
  const issues: Issue[] = [];
  const par = txAhora('{a} y {b}', { a: nom(a), b: nom(b) });

  // 0. Agua dulce y marina no se pueden mezclar
  if ((a.agua ?? 'dulce') !== (b.agua ?? 'dulce')) {
    return {
      severity: 'incompatible',
      issues: [{
        severity: 'incompatible',
        code: 'agua-mixta',
        message: txAhora('{par}: uno es de agua dulce y el otro marino; no pueden vivir en el mismo acuario.', { par }),
      }],
    };
  }

  // 1. Parámetros del agua
  const rangos = [
    { clave: 'temperatura', nombre: () => txAhora('temperatura'), min: SOLAPE_MIN_TEMP, unidad: '°C' },
    { clave: 'ph', nombre: () => 'pH', min: SOLAPE_MIN_PH, unidad: '' },
    { clave: 'gh', nombre: () => txAhora('dureza'), min: SOLAPE_MIN_GH, unidad: ' °dGH' },
  ] as const;
  for (const r of rangos) {
    const comun = intersect(a[r.clave], b[r.clave]);
    if (!comun) {
      issues.push({
        severity: 'incompatible',
        code: `rango-${r.clave}-sin-solape`,
        message: txAhora('{par} no comparten rango de {nombre}.', { par, nombre: r.nombre() }),
      });
    } else if (comun[1] - comun[0] < r.min) {
      issues.push({
        severity: 'aviso',
        code: `rango-${r.clave}-estrecho`,
        message: txAhora('{par} solo comparten {min}–{max}{unidad} de {nombre}; margen muy ajustado.', { par, min: comun[0], max: comun[1], unidad: r.unidad, nombre: r.nombre() }),
      });
    }
  }

  // 2. Depredación según tamaño
  for (const [grande, pequeno] of [[a, b], [b, a]] as const) {
    if (grande.id === pequeno.id) continue;
    if (grande.depredador && grande.tallaAdultaCm >= RATIO_DEPREDACION * pequeno.tallaAdultaCm) {
      issues.push({
        severity: 'incompatible',
        code: 'depredacion',
        message: txAhora('{grande} se comerá a {pequeno}.', { grande: nom(grande), pequeno: nom(pequeno) }),
      });
    }
  }

  // 3. Temperamento
  const t = [a.temperamento, b.temperamento];
  if (t.includes('agresivo') && t.includes('pacifico')) {
    issues.push({
      severity: 'incompatible',
      code: 'temperamento-agresivo-pacifico',
      message: txAhora('Un pez agresivo acosta a uno pacífico ({par}).', { par }),
    });
  } else if (t.includes('agresivo') && t.includes('semiagresivo')) {
    issues.push({
      severity: 'aviso',
      code: 'temperamento-agresivo-semi',
      message: txAhora('{par}: riesgo de peleas; solo en acuario grande con escondites.', { par }),
    });
  } else if (t.includes('semiagresivo') && t.includes('pacifico')) {
    issues.push({
      severity: 'aviso',
      code: 'temperamento-semi-pacifico',
      message: txAhora('{par}: el semiagresivo puede estresar al pacífico.', { par }),
    });
  }

  // 4. Mordedores de aletas vs. aletas largas
  for (const [mordedor, victima] of [[a, b], [b, a]] as const) {
    if (mordedor.muerdeAletas && victima.aletasLargas) {
      issues.push({
        severity: 'aviso',
        code: 'muerde-aletas',
        message: txAhora('{a} puede mordisquear las aletas de {b}.', { a: nom(mordedor), b: nom(victima) }),
      });
    }
  }

  // 5. Diferencia de tamaño (si no hay ya depredación)
  const [chico, grande] = [a, b].sort((x, y) => x.tallaAdultaCm - y.tallaAdultaCm);
  if (
    a.id !== b.id &&
    grande.tallaAdultaCm >= RATIO_AVISO_TAMANO * chico.tallaAdultaCm &&
    !issues.some((i) => i.code === 'depredacion')
  ) {
    issues.push({
      severity: 'aviso',
      code: 'diferencia-tamano',
      message: txAhora('{grande} ({gcm} cm) es mucho mayor que {chico} ({ccm} cm).', { grande: nom(grande), gcm: grande.tallaAdultaCm, chico: nom(chico), ccm: chico.tallaAdultaCm }),
    });
  }

  return { severity: worst(issues), issues };
}

/** Comprobación de convivencia de varios ejemplares de la misma especie. */
export function checkSameSpecies(especie: Species, cantidad: number): Issue[] {
  const issues: Issue[] = [];
  if (cantidad > 1 && especie.solitario) {
    issues.push({
      severity: 'incompatible',
      code: 'solitario',
      message: txAhora('{n}: no mantener más de un ejemplar (machos se pelean).', { n: nom(especie) }),
    });
  } else if (cantidad > 1 && especie.territorial) {
    issues.push({
      severity: 'aviso',
      code: 'territorial',
      message: txAhora('{n} es territorial: ofrece escondites y espacio.', { n: nom(especie) }),
    });
  }
  if (cantidad < especie.grupoMinimo && especie.grupoMinimo > 1) {
    issues.push({
      severity: 'aviso',
      code: 'grupo-pequeno',
      message: txAhora('{n} vive en grupo: mínimo recomendado {min} (tienes {cant}).', { n: nom(especie), min: especie.grupoMinimo, cant: cantidad }),
    });
  }
  return issues;
}
