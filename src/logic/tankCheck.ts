import { getSpecies } from '../data/species';
import type { Issue, Severity, Tank } from '../types';
import { checkPair, checkSameSpecies, worst } from './compatibility';
import { checkWaterForSpecies } from './waterCheck';
import { nom } from '../i18n/datos';
import { txAhora } from '../i18n/strings';

/** Litros de acuario recomendados por cada cm de pez adulto (regla orientativa ~1 pulgada/galón). */
export const LITROS_POR_CM = 1.5;

export interface TankReport {
  severity: Severity;
  issues: Issue[];
}

/** Evalúa un acuario completo: agua, convivencia, tamaño y ocupación. */
export function checkTank(tank: Tank): TankReport {
  const issues: Issue[] = [];
  const lineas = tank.peces
    .filter((p) => p.cantidad > 0)
    .map((p) => ({ especie: getSpecies(p.speciesId), cantidad: p.cantidad, id: p.speciesId }));

  for (const l of lineas) {
    if (!l.especie) {
      issues.push({
        severity: 'aviso',
        code: 'especie-desconocida',
        message: txAhora('Especie desconocida: {id}.', { id: l.id }),
      });
    }
  }
  const conocidas = lineas.filter(
    (l): l is { especie: NonNullable<typeof l.especie>; cantidad: number; id: string } =>
      Boolean(l.especie),
  );

  // Agua + grupo + volumen mínimo por especie
  for (const { especie, cantidad } of conocidas) {
    issues.push(...checkWaterForSpecies(tank.agua, especie));
    issues.push(...checkSameSpecies(especie, cantidad));
    if (tank.litros < especie.litrosMinimos) {
      issues.push({
        severity: 'aviso',
        code: 'volumen-minimo',
        message: txAhora('{n}: se recomiendan al menos {min} L (tu acuario: {l} L).', { n: nom(especie), min: especie.litrosMinimos, l: tank.litros }),
      });
    }
  }

  // Parejas distintas
  for (let i = 0; i < conocidas.length; i++) {
    for (let j = i + 1; j < conocidas.length; j++) {
      issues.push(...checkPair(conocidas[i].especie, conocidas[j].especie).issues);
    }
  }

  // Ocupación total
  const cmTotales = conocidas.reduce((s, l) => s + l.especie.tallaAdultaCm * l.cantidad, 0);
  const litrosNecesarios = cmTotales * LITROS_POR_CM;
  if (litrosNecesarios > tank.litros) {
    issues.push({
      severity: 'aviso',
      code: 'sobrepoblacion',
      message: txAhora('Posible sobrepoblación: {cm} cm de pez adulto necesitan ~{need} L (tienes {l} L).', { cm: Math.round(cmTotales), need: Math.round(litrosNecesarios), l: tank.litros }),
    });
  }

  return { severity: worst(issues), issues };
}
