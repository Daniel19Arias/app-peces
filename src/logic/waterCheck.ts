import type { Issue, Range, Species, WaterParams } from '../types';
import { nom } from '../i18n/datos';
import { txAhora } from '../i18n/strings';

/** Margen (fuera del rango) hasta el cual solo se emite aviso en vez de alerta crítica. */
export const MARGEN_AVISO = { temperatura: 2, ph: 0.5, gh: 3 } as const;

type Param = keyof WaterParams;

const ETIQUETA: Record<Param, { nombre: () => string; unidad: string }> = {
  temperatura: { nombre: () => txAhora('temperatura'), unidad: '°C' },
  ph: { nombre: () => 'pH', unidad: '' },
  gh: { nombre: () => txAhora('dureza (GH)'), unidad: ' °dGH' },
};

/** Distancia del valor al rango (0 si está dentro). Positiva = por encima, negativa = por debajo. */
export function desviacion(valor: number, [min, max]: Range): number {
  if (valor < min) return valor - min;
  if (valor > max) return valor - max;
  return 0;
}

/**
 * Comprueba los parámetros del agua contra una especie.
 * - Dentro del rango: sin incidencias.
 * - Fuera pero dentro del margen: `aviso`.
 * - Más allá del margen: `incompatible` (riesgo real para el pez).
 */
export function checkWaterForSpecies(agua: WaterParams, especie: Species): Issue[] {
  const issues: Issue[] = [];
  (Object.keys(ETIQUETA) as Param[]).forEach((p) => {
    const rango = especie[p];
    const d = desviacion(agua[p], rango);
    if (d === 0) return;
    const { nombre, unidad } = ETIQUETA[p];
    const critico = Math.abs(d) > MARGEN_AVISO[p];
    issues.push({
      severity: critico ? 'incompatible' : 'aviso',
      code: `agua-${p}-${d > 0 ? 'alta' : 'baja'}`,
      message: txAhora(d > 0 ? '{n}: {param} alta ({v}{u}); rango recomendado {a}–{b}{u}.' : '{n}: {param} baja ({v}{u}); rango recomendado {a}–{b}{u}.', { n: nom(especie), param: nombre(), v: agua[p], u: unidad, a: rango[0], b: rango[1] }),
    });
  });
  return issues;
}

/** Intersección de dos rangos o `null` si no se solapan. */
export function intersect(a: Range, b: Range): Range | null {
  const min = Math.max(a[0], b[0]);
  const max = Math.min(a[1], b[1]);
  return min <= max ? [min, max] : null;
}
