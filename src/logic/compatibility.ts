import type { Issue, Severity, Species } from '../types';
import { intersect } from './waterCheck';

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
  const par = `${a.nombreComun} y ${b.nombreComun}`;

  // 0. Agua dulce y marina no se pueden mezclar
  if ((a.agua ?? 'dulce') !== (b.agua ?? 'dulce')) {
    return {
      severity: 'incompatible',
      issues: [{
        severity: 'incompatible',
        code: 'agua-mixta',
        message: `${par}: uno es de agua dulce y el otro marino; no pueden vivir en el mismo acuario.`,
      }],
    };
  }

  // 1. Parámetros del agua
  const rangos = [
    { clave: 'temperatura', nombre: 'temperatura', min: SOLAPE_MIN_TEMP, unidad: '°C' },
    { clave: 'ph', nombre: 'pH', min: SOLAPE_MIN_PH, unidad: '' },
    { clave: 'gh', nombre: 'dureza', min: SOLAPE_MIN_GH, unidad: ' °dGH' },
  ] as const;
  for (const r of rangos) {
    const comun = intersect(a[r.clave], b[r.clave]);
    if (!comun) {
      issues.push({
        severity: 'incompatible',
        code: `rango-${r.clave}-sin-solape`,
        message: `${par} no comparten rango de ${r.nombre}.`,
      });
    } else if (comun[1] - comun[0] < r.min) {
      issues.push({
        severity: 'aviso',
        code: `rango-${r.clave}-estrecho`,
        message:
          `${par} solo comparten ${comun[0]}–${comun[1]}${r.unidad} de ${r.nombre}; ` +
          `margen muy ajustado.`,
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
        message: `${grande.nombreComun} se comerá a ${pequeno.nombreComun}.`,
      });
    }
  }

  // 3. Temperamento
  const t = [a.temperamento, b.temperamento];
  if (t.includes('agresivo') && t.includes('pacifico')) {
    issues.push({
      severity: 'incompatible',
      code: 'temperamento-agresivo-pacifico',
      message: `Un pez agresivo acosta a uno pacífico (${par}).`,
    });
  } else if (t.includes('agresivo') && t.includes('semiagresivo')) {
    issues.push({
      severity: 'aviso',
      code: 'temperamento-agresivo-semi',
      message: `${par}: riesgo de peleas; solo en acuario grande con escondites.`,
    });
  } else if (t.includes('semiagresivo') && t.includes('pacifico')) {
    issues.push({
      severity: 'aviso',
      code: 'temperamento-semi-pacifico',
      message: `${par}: el semiagresivo puede estresar al pacífico.`,
    });
  }

  // 4. Mordedores de aletas vs. aletas largas
  for (const [mordedor, victima] of [[a, b], [b, a]] as const) {
    if (mordedor.muerdeAletas && victima.aletasLargas) {
      issues.push({
        severity: 'aviso',
        code: 'muerde-aletas',
        message: `${mordedor.nombreComun} puede mordisquear las aletas de ${victima.nombreComun}.`,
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
      message:
        `${grande.nombreComun} (${grande.tallaAdultaCm} cm) es mucho mayor que ` +
        `${chico.nombreComun} (${chico.tallaAdultaCm} cm).`,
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
      message: `${especie.nombreComun}: no mantener más de un ejemplar (machos se pelean).`,
    });
  } else if (cantidad > 1 && especie.territorial) {
    issues.push({
      severity: 'aviso',
      code: 'territorial',
      message: `${especie.nombreComun} es territorial: ofrece escondites y espacio.`,
    });
  }
  if (cantidad < especie.grupoMinimo && especie.grupoMinimo > 1) {
    issues.push({
      severity: 'aviso',
      code: 'grupo-pequeno',
      message:
        `${especie.nombreComun} vive en grupo: mínimo recomendado ${especie.grupoMinimo} ` +
        `(tienes ${cantidad}).`,
    });
  }
  return issues;
}
