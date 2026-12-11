import type { Plant, WaterParams } from '../types';
import { desviacion, MARGEN_AVISO } from './waterCheck';

export type PlantFit = 'ideal' | 'aceptable' | 'no-apta';

/**
 * ¿Encaja la planta con el agua del acuario?
 * - ideal: todo dentro de rango. - aceptable: algún parámetro fuera pero dentro del margen.
 * - no-apta: algún parámetro más allá del margen.
 */
export function plantFit(agua: WaterParams, planta: Plant): PlantFit {
  let fit: PlantFit = 'ideal';
  for (const p of ['temperatura', 'ph', 'gh'] as const) {
    const d = Math.abs(desviacion(agua[p], planta[p]));
    if (d === 0) continue;
    if (d > MARGEN_AVISO[p]) return 'no-apta';
    fit = 'aceptable';
  }
  return fit;
}
