import { getSpecies } from '../data/species';
import type { Range } from '../types';
import { intersect } from './waterCheck';
import { T } from '../i18n/marca';
import { getIdiomaActual } from '../i18n/strings';
import { txAhora } from '../i18n/strings';

/** Parámetros que se pueden anotar en el diario. */
export type ParamId = 'temperatura' | 'ph' | 'gh' | 'amoniaco' | 'nitritos' | 'nitratos';

export interface ParamInfo {
  id: ParamId;
  nombre: string;
  unidad: string;
  emoji: string;
  color: string;
  decimales: number;
  paso: number;
  min: number;
  max: number;
  /** Valor inicial al abrir el formulario si no hay medición previa. */
  porDefecto: number;
  /** Rango sano genérico si no depende de los peces (null = depende de las especies). */
  idealGenerico: Range | null;
}

export const PARAMS: readonly ParamInfo[] = [
  { id: 'ph', nombre: 'pH', unidad: '', emoji: '🧪', color: '#8E6CEF', decimales: 1, paso: 0.1, min: 4, max: 9.5, porDefecto: 7, idealGenerico: null },
  { id: 'temperatura', nombre: T('Temperatura'), unidad: '°C', emoji: '🌡️', color: '#FF8A5B', decimales: 1, paso: 0.5, min: 10, max: 35, porDefecto: 25, idealGenerico: null },
  { id: 'amoniaco', nombre: T('Amoníaco'), unidad: 'mg/L', emoji: '☣️', color: '#E5484D', decimales: 2, paso: 0.25, min: 0, max: 8, porDefecto: 0, idealGenerico: [0, 0.25] },
  { id: 'nitritos', nombre: T('Nitritos'), unidad: 'mg/L', emoji: '⚗️', color: '#F2A93B', decimales: 2, paso: 0.25, min: 0, max: 5, porDefecto: 0, idealGenerico: [0, 0.25] },
  { id: 'nitratos', nombre: T('Nitratos'), unidad: 'mg/L', emoji: '🫧', color: '#2FB67C', decimales: 0, paso: 5, min: 0, max: 200, porDefecto: 10, idealGenerico: [0, 40] },
  { id: 'gh', nombre: 'Dureza (GH)', unidad: '°dGH', emoji: '💎', color: '#2E9BD6', decimales: 0, paso: 1, min: 0, max: 30, porDefecto: 8, idealGenerico: null },
] as const;

export const paramInfo = (id: ParamId): ParamInfo => PARAMS.find((p) => p.id === id) as ParamInfo;

export interface Entry {
  id: string;
  /** Marca de tiempo en milisegundos. */
  fecha: number;
  valores: Partial<Record<ParamId, number>>;
}

export interface Periodo {
  id: '7d' | '30d' | '90d' | 'todo';
  label: string;
  dias: number | null;
}
export const PERIODOS: readonly Periodo[] = [
  { id: '7d', label: T('7 días'), dias: 7 },
  { id: '30d', label: T('30 días'), dias: 30 },
  { id: '90d', label: '3 meses', dias: 90 },
  { id: 'todo', label: T('Todo'), dias: null },
];

const DIA = 86_400_000;

export interface Punto { t: number; v: number; entryId: string }

/** Serie ordenada por fecha de un parámetro, limitada al periodo (dias = null → todo). */
export function serie(entries: readonly Entry[], param: ParamId, dias: number | null, ahora: number): Punto[] {
  const desde = dias === null ? -Infinity : ahora - dias * DIA;
  return entries
    .filter((e) => e.fecha >= desde && typeof e.valores[param] === 'number' && Number.isFinite(e.valores[param]))
    .map((e) => ({ t: e.fecha, v: e.valores[param] as number, entryId: e.id }))
    .sort((a, b) => a.t - b.t);
}

/**
 * Zona ideal de un parámetro: la que comparten todos los peces del acuario
 * (temperatura, pH, GH) o un rango genérico (amoníaco, nitritos, nitratos).
 * `null` si no hay peces o sus rangos no se solapan.
 */
export function rangoIdeal(param: ParamId, especiesIds: readonly string[]): Range | null {
  const info = paramInfo(param);
  if (info.idealGenerico) return info.idealGenerico;
  let r: Range | null = null;
  let primero = true;
  for (const id of especiesIds) {
    const sp = getSpecies(id);
    if (!sp) continue;
    const rr = sp[param as 'temperatura' | 'ph' | 'gh'];
    if (primero) { r = rr; primero = false; } else if (r) r = intersect(r, rr);
  }
  return r;
}

export type Estado = 'ok' | 'fuera' | 'sin-rango';
export function estadoValor(v: number, rango: Range | null): Estado {
  if (!rango) return 'sin-rango';
  return v >= rango[0] && v <= rango[1] ? 'ok' : 'fuera';
}

export interface Resumen { ultimo: number; min: number; max: number; media: number; tendencia: 'sube' | 'baja' | 'estable' }
export function resumen(puntos: readonly Punto[], param: ParamId): Resumen | null {
  if (!puntos.length) return null;
  const vs = puntos.map((p) => p.v);
  const ultimo = vs[vs.length - 1];
  const umbral = (paramInfo(param).paso || 0.1) / 2;
  const d = vs.length > 1 ? ultimo - vs[vs.length - 2] : 0;
  return {
    ultimo,
    min: Math.min(...vs),
    max: Math.max(...vs),
    media: vs.reduce((a, b) => a + b, 0) / vs.length,
    tendencia: Math.abs(d) < umbral ? 'estable' : d > 0 ? 'sube' : 'baja',
  };
}

export interface Pt { x: number; y: number }
const f = (n: number) => Math.round(n * 100) / 100;

/** Curva suave (Catmull-Rom → Bézier) que no sobrepasa los puntos extremos de cada tramo. */
export function pathSuave(p: readonly Pt[]): string {
  if (!p.length) return '';
  let d = `M${f(p[0].x)} ${f(p[0].y)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[i];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2] ?? p2;
    const lo = Math.min(p1.y, p2.y);
    const hi = Math.max(p1.y, p2.y);
    const clamp = (y: number) => Math.min(hi, Math.max(lo, y));
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = clamp(p1.y + (p2.y - p0.y) / 6);
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = clamp(p2.y - (p3.y - p1.y) / 6);
    d += ` C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(p2.x)} ${f(p2.y)}`;
  }
  return d;
}

/** Cierra la curva hacia el fondo para rellenarla con degradado. */
export function pathRelleno(p: readonly Pt[], fondoY: number): string {
  if (p.length < 2) return '';
  return `${pathSuave(p)} L${f(p[p.length - 1].x)} ${f(fondoY)} L${f(p[0].x)} ${f(fondoY)} Z`;
}

const MESES = {
  es: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};
export function fechaCorta(ms: number): string {
  const d = new Date(ms);
  return `${d.getDate()} ${MESES[getIdiomaActual()][d.getMonth()]}`;
}
export function fechaHora(ms: number): string {
  const d = new Date(ms);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${fechaCorta(ms)} ${hh}:${mm}`;
}

export function nuevoId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/** Datos de ejemplo (últimas 3 semanas) para ver cómo se ven las gráficas. */
export function entradasEjemplo(ahora: number): Entry[] {
  const out: Entry[] = [];
  for (let i = 20; i >= 0; i -= 2) {
    const k = 20 - i;
    out.push({
      id: nuevoId() + k,
      fecha: ahora - i * DIA,
      valores: {
        ph: Math.round((7.0 + Math.sin(k / 3) * 0.35 + k * 0.01) * 10) / 10,
        temperatura: Math.round((25 + Math.cos(k / 4) * 1.2) * 2) / 2,
        amoniaco: k < 6 ? 0.5 - k * 0.08 : 0,
        nitritos: k < 10 ? Math.round(Math.max(0, 0.75 - k * 0.075) * 4) / 4 : 0,
        nitratos: Math.min(60, 5 + k * 2),
        gh: 8 + (k % 4 === 0 ? 1 : 0),
      },
    });
  }
  return out;
}
