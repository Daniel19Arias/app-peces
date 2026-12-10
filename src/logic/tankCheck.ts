import { getSpecies } from '../data/species';
import type { Issue, Severity, Tank } from '../types';
import { checkPair, checkSameSpecies, worst } from './compatibility';
import { checkWaterForSpecies } from './waterCheck';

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
        message: `Especie desconocida: ${l.id}.`,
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
        message:
          `${especie.nombreComun}: se recomiendan al menos ${especie.litrosMinimos} L ` +
          `(tu acuario: ${tank.litros} L).`,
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
      message:
        `Posible sobrepoblación: ${Math.round(cmTotales)} cm de pez adulto necesitan ` +
        `~${Math.round(litrosNecesarios)} L (tienes ${tank.litros} L).`,
    });
  }

  return { severity: worst(issues), issues };
}
