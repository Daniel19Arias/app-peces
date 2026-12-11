import type { Entry, ParamId } from './diary';
import { PARAMS, estadoValor, rangoIdeal } from './diary';
import type { Hecho } from './calendar';
import { DIA } from './reminders';
import type { TipoAgua } from '../types';
import { txAhora } from '../i18n/strings';

/** Si pasan más de estos días sin medir, la racha se corta. */
export const HUECO_MAX_DIAS = 14;

export interface Racha { actual: number; mejor: number }

/** Una medición es estable si ningún parámetro con rango conocido está fuera y al menos uno está dentro. */
export function medicionEstable(e: Entry, especiesIds: readonly string[], tipo: TipoAgua): boolean {
  let alguno = false;
  for (const p of PARAMS) {
    const v = e.valores[p.id as ParamId];
    if (typeof v !== 'number') continue;
    const rango = p.id === 'gh' && tipo === 'marina' ? null : rangoIdeal(p.id, especiesIds);
    const est = estadoValor(v, rango);
    if (est === 'fuera') return false;
    if (est === 'ok') alguno = true;
  }
  return alguno;
}

/** Días seguidos con los parámetros del diario dentro de rango (y midiendo al menos cada 14 días). */
export function rachaEstable(registros: readonly Entry[], especiesIds: readonly string[], tipo: TipoAgua, ahora: number): Racha {
  const orden = [...registros].sort((a, b) => a.fecha - b.fecha);
  let inicio: number | null = null;
  let prev = 0;
  let mejor = 0;
  for (const e of orden) {
    if (!medicionEstable(e, especiesIds, tipo)) { inicio = null; continue; }
    if (inicio === null || e.fecha - prev > HUECO_MAX_DIAS * DIA) inicio = e.fecha;
    prev = e.fecha;
    mejor = Math.max(mejor, Math.floor((e.fecha - inicio) / DIA));
  }
  let actual = 0;
  if (inicio !== null && ahora - prev <= HUECO_MAX_DIAS * DIA) {
    actual = Math.max(0, Math.floor((ahora - inicio) / DIA));
    mejor = Math.max(mejor, actual);
  }
  return { actual, mejor };
}

/** Semanas seguidas (ventanas de 7 días hacia atrás) con al menos una tarea de ese tipo hecha. */
export function rachaSemanas(hechos: readonly Hecho[], tipo: Hecho['tipo'], ahora: number): Racha {
  const semanas = new Set<number>();
  for (const h of hechos) if (h.tipo === tipo && h.fecha <= ahora) semanas.add(Math.floor((ahora - h.fecha) / (7 * DIA)));
  const idx = [...semanas].sort((a, b) => a - b);
  let mejor = 0;
  let run = 0;
  for (let i = 0; i < idx.length; i++) {
    run = i > 0 && idx[i] === idx[i - 1] + 1 ? run + 1 : 1;
    mejor = Math.max(mejor, run);
  }
  // La racha sigue viva si esta semana o la anterior tienen tarea hecha.
  const arranque = semanas.has(0) ? 0 : semanas.has(1) ? 1 : -1;
  let actual = 0;
  if (arranque >= 0) for (let k = arranque; semanas.has(k); k++) actual++;
  return { actual, mejor };
}

export interface Logro {
  id: string;
  emoji: string;
  titulo: string;
  descripcion: string;
  actual: number;
  meta: number;
  conseguido: boolean;
  /** 0-1 */
  progreso: number;
}

const logro = (id: string, emoji: string, titulo: string, descripcion: string, valor: number, meta: number): Logro => ({
  id, emoji, titulo, descripcion, actual: Math.min(valor, meta), meta, conseguido: valor >= meta, progreso: Math.min(1, meta > 0 ? valor / meta : 0),
});

export interface DatosLogros {
  registros: readonly Entry[];
  hechos: readonly Hecho[];
  especiesIds: readonly string[];
  tipo: TipoAgua;
}

export interface ResumenLogros { estable: Racha; agua: Racha; logros: Logro[] }

/** Los logros se conservan aunque la racha actual se rompa (cuenta la mejor racha). */
export function calcularLogros(d: DatosLogros, ahora: number): ResumenLogros {
  const estable = rachaEstable(d.registros, d.especiesIds, d.tipo, ahora);
  const agua = rachaSemanas(d.hechos, 'agua', ahora);
  const tareas = d.hechos.length;
  const med = d.registros.length;
  return {
    estable, agua,
    logros: [
      logro('estable-7', '🌊', txAhora('Una semana tranquila'), txAhora('7 días con los parámetros estables'), estable.mejor, 7),
      logro('estable-30', '🏅', txAhora('Mes estable'), txAhora('30 días con los parámetros estables'), estable.mejor, 30),
      logro('estable-90', '🏆', txAhora('Acuario de roca'), txAhora('90 días con los parámetros estables'), estable.mejor, 90),
      logro('agua-4', '💧', txAhora('Cambios al día'), txAhora('4 semanas seguidas con cambio de agua'), agua.mejor, 4),
      logro('agua-12', '🛁', txAhora('Constancia total'), txAhora('12 semanas seguidas con cambio de agua'), agua.mejor, 12),
      logro('tareas-10', '✅', txAhora('Manos a la obra'), txAhora('10 tareas marcadas como hechas'), tareas, 10),
      logro('tareas-50', '🧰', txAhora('Cuidador experto'), txAhora('50 tareas marcadas como hechas'), tareas, 50),
      logro('diario-10', '📝', txAhora('Buen apunte'), txAhora('10 mediciones en el diario'), med, 10),
      logro('diario-50', '📚', txAhora('Científico del acuario'), txAhora('50 mediciones en el diario'), med, 50),
    ],
  };
}
