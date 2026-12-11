import { aHora, sumaDias, tipoInfo, TIPOS_RECORDATORIO } from './reminders';
import type { Recordatorio, TipoRecordatorio } from './reminders';
import { nuevoId } from './diary';
import { getIdiomaActual } from '../i18n/strings';

/** Una tarea marcada como hecha (el historial del acuario). */
export interface Hecho {
  id: string;
  recordatorioId: string;
  tipo: TipoRecordatorio;
  titulo: string;
  /** Marca de tiempo en ms. */
  fecha: number;
}

/** Máximo de tareas que se guardan en el historial (las más recientes). */
export const MAX_HECHOS = 500;

export function registrarHecho(r: Recordatorio, ahora: number): Hecho {
  return { id: nuevoId(), recordatorioId: r.id, tipo: r.tipo, titulo: r.titulo, fecha: ahora };
}

/** Añade al historial recortando lo más antiguo. */
export function anadirHecho(hechos: readonly Hecho[], h: Hecho): Hecho[] {
  return [...hechos, h].slice(-MAX_HECHOS);
}

export function limpiaHechos(x: unknown): Hecho[] {
  if (!Array.isArray(x)) return [];
  const out: Hecho[] = [];
  for (const h of x as any[]) {
    if (!h || typeof h.id !== 'string' || typeof h.fecha !== 'number' || !Number.isFinite(h.fecha)) continue;
    const tipo: TipoRecordatorio = TIPOS_RECORDATORIO.some((t) => t.id === h.tipo) ? h.tipo : 'otro';
    out.push({
      id: h.id,
      recordatorioId: typeof h.recordatorioId === 'string' ? h.recordatorioId : '',
      tipo,
      titulo: typeof h.titulo === 'string' && h.titulo.trim() ? h.titulo.slice(0, 40) : tipoInfo(tipo).nombre,
      fecha: h.fecha,
    });
  }
  return out.slice(-MAX_HECHOS);
}

/** Últimas tareas hechas, de la más reciente a la más antigua. */
export const hechosRecientes = (hechos: readonly Hecho[], n = 10): Hecho[] => [...hechos].sort((a, b) => b.fecha - a.fecha).slice(0, n);

export interface TareaDia { tipo: TipoRecordatorio; titulo: string }
export interface DiaCalendario {
  /** Día del mes (1-31). */
  dia: number;
  esHoy: boolean;
  /** Tareas que tocan ese día y aún no se han hecho. */
  programadas: TareaDia[];
  hechas: TareaDia[];
}

/** Días del mes (1-31) en los que toca el recordatorio. Las tareas retrasadas aparecen en su día original. */
export function diasProgramados(r: Recordatorio, anio: number, mes: number): number[] {
  if (!r.activo || r.cadaDias < 1) return [];
  const inicio = new Date(anio, mes, 1).getTime();
  const fin = new Date(anio, mes + 1, 1).getTime();
  const out: number[] = [];
  let t = r.proxima;
  for (let i = 0; t < fin && i < 800; i++) {
    if (t >= inicio) out.push(new Date(t).getDate());
    t = aHora(sumaDias(t, r.cadaDias), r.hora, r.minuto);
  }
  return out;
}

/** Cuadrícula del mes (semanas de lunes a domingo; `null` = hueco). */
export function calendarioMes(anio: number, mes: number, recs: readonly Recordatorio[], hechos: readonly Hecho[], ahora: number): (DiaCalendario | null)[][] {
  const n = new Date(anio, mes + 1, 0).getDate();
  const hoy = new Date(ahora);
  const dias: DiaCalendario[] = [];
  for (let d = 1; d <= n; d++) {
    dias.push({ dia: d, esHoy: hoy.getFullYear() === anio && hoy.getMonth() === mes && hoy.getDate() === d, programadas: [], hechas: [] });
  }
  for (const r of recs) for (const d of diasProgramados(r, anio, mes)) dias[d - 1].programadas.push({ tipo: r.tipo, titulo: r.titulo });
  for (const h of hechos) {
    const f = new Date(h.fecha);
    if (f.getFullYear() === anio && f.getMonth() === mes) dias[f.getDate() - 1].hechas.push({ tipo: h.tipo, titulo: h.titulo });
  }
  const huecosInicio = (new Date(anio, mes, 1).getDay() + 6) % 7; // lunes = 0
  const celdas: (DiaCalendario | null)[] = [...Array(huecosInicio).fill(null), ...dias];
  while (celdas.length % 7 !== 0) celdas.push(null);
  const semanas: (DiaCalendario | null)[][] = [];
  for (let i = 0; i < celdas.length; i += 7) semanas.push(celdas.slice(i, i + 7));
  return semanas;
}

const MESES_LARGOS = {
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
export const nombreMes = (anio: number, mes: number) => `${MESES_LARGOS[getIdiomaActual()][((mes % 12) + 12) % 12]} ${anio + Math.floor(mes / 12)}`;

/** Desplaza (anio, mes) `delta` meses. */
export function sumaMeses(anio: number, mes: number, delta: number): { anio: number; mes: number } {
  const d = new Date(anio, mes + delta, 1);
  return { anio: d.getFullYear(), mes: d.getMonth() };
}
