import type { Species, Temperament, TipoAgua } from '../types';
import { testAnadirPez, type AcuarioTest } from './addFishCheck';
import { normaliza } from './identify';
import { nom, nombreEn } from '../i18n/datos';
import { localeActual } from '../i18n/strings';

export type FiltroAgua = TipoAgua | 'todas';
export type Tamano = 'peque' | 'medio' | 'grande';
export type BandaTemp = 'fria' | 'templada' | 'calida';

/** Tallas adultas: pequeño ≤ 6 cm, mediano hasta 15 cm, grande > 15 cm. */
export const LIMITE_PEQUE_CM = 6;
export const LIMITE_MEDIO_CM = 15;
/** Bandas de temperatura del agua (°C). Una especie encaja si su rango se solapa con la banda. */
export const BANDAS_TEMP: Record<BandaTemp, readonly [number, number]> = { fria: [0, 22], templada: [22, 26], calida: [26, 40] };

export const tamanoDe = (cm: number): Tamano => (cm <= LIMITE_PEQUE_CM ? 'peque' : cm <= LIMITE_MEDIO_CM ? 'medio' : 'grande');

export interface FiltrosEspecies {
  q?: string;
  agua?: FiltroAgua;
  temperamento?: Temperament | 'todos';
  tamano?: Tamano | 'todos';
  temperatura?: BandaTemp | 'todas';
  /** Si se pasa un acuario, se ocultan las especies que NO se pueden meter en él (incompatibles). */
  compatibleCon?: AcuarioTest | null;
}

/** Filtra y ordena las especies. Función pura. */
export function filtraEspecies(todas: readonly Species[], f: FiltrosEspecies): Species[] {
  const nq = normaliza((f.q ?? '').trim());
  const banda = f.temperatura && f.temperatura !== 'todas' ? BANDAS_TEMP[f.temperatura] : null;
  return todas
    .filter((sp) => {
      if (f.agua && f.agua !== 'todas' && (sp.agua ?? 'dulce') !== f.agua) return false;
      if (f.temperamento && f.temperamento !== 'todos' && sp.temperamento !== f.temperamento) return false;
      if (f.tamano && f.tamano !== 'todos' && tamanoDe(sp.tallaAdultaCm) !== f.tamano) return false;
      if (banda && !(sp.temperatura[0] <= banda[1] && sp.temperatura[1] >= banda[0])) return false;
      if (nq && !normaliza(`${sp.nombreComun} ${nombreEn(sp.id) ?? ''} ${sp.nombreCientifico}`).includes(nq)) return false;
      return true;
    })
    .filter((sp) => !f.compatibleCon || testAnadirPez(f.compatibleCon, sp).severity !== 'incompatible')
    .sort((a, b) => nom(a).localeCompare(nom(b), localeActual()));
}
