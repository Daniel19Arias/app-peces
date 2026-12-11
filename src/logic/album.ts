import { getIdiomaActual } from '../i18n/strings';
import { nuevoId } from './diary';

/** Foto del álbum del acuario. La imagen en sí se guarda aparte (ver `storage.ts`); aquí solo los datos. */
export interface Foto {
  id: string;
  /** Fecha de la foto (ms). */
  fecha: number;
  nota: string;
  /** Título corto opcional (p. ej. «Tras el cambio de agua»). */
  titulo?: string;
}

export const MAX_NOTA = 140;
export const MAX_TITULO = 40;

export function crearFoto(ahora: number, nota = ''): Foto {
  return { id: nuevoId(), fecha: ahora, nota: nota.trim().slice(0, MAX_NOTA) };
}

/** Limpia lo leído del disco. */
export function limpiaFotos(x: unknown): Foto[] {
  if (!Array.isArray(x)) return [];
  const out: Foto[] = [];
  for (const f of x as any[]) {
    if (!f || typeof f.id !== 'string' || typeof f.fecha !== 'number' || !Number.isFinite(f.fecha)) continue;
    const titulo = typeof f.titulo === 'string' ? f.titulo.trim().slice(0, MAX_TITULO) : '';
    out.push({ id: f.id, fecha: f.fecha, nota: typeof f.nota === 'string' ? f.nota.slice(0, MAX_NOTA) : '', ...(titulo ? { titulo } : {}) });
  }
  return out;
}

const MESES_IDIOMA = {
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

/** Agrupa por mes (más recientes primero) para mostrar el álbum con fechas. */
export function agrupaPorMes(fotos: readonly Foto[], antiguasPrimero = false): { clave: string; titulo: string; fotos: Foto[] }[] {
  const grupos = new Map<string, Foto[]>();
  for (const f of [...fotos].sort((a, b) => (antiguasPrimero ? a.fecha - b.fecha : b.fecha - a.fecha))) {
    const d = new Date(f.fecha);
    const clave = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    grupos.set(clave, [...(grupos.get(clave) ?? []), f]);
  }
  return [...grupos.entries()].map(([clave, fs]) => {
    const [y, m] = clave.split('-').map(Number);
    return { clave, titulo: `${MESES_IDIOMA[getIdiomaActual()][m - 1]} ${y}`, fotos: fs };
  });
}

export function fechaFoto(ms: number): string {
  const d = new Date(ms);
  return `${d.getDate()} ${MESES_IDIOMA[getIdiomaActual()][d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
}

export type OrdenFoto = 'recientes' | 'antiguas';
export type RangoFoto = 'todo' | '30d' | '90d' | 'anio';
export const DIA_MS = 86_400_000;

export interface FiltroFoto { orden: OrdenFoto; rango: RangoFoto; texto: string }
export const FILTRO_INICIAL: FiltroFoto = { orden: 'recientes', rango: 'todo', texto: '' };

/** Aplica rango de fechas y búsqueda (en título y nota) y ordena. No modifica la lista original. */
export function filtraFotos(fotos: readonly Foto[], filtro: FiltroFoto, ahora: number): Foto[] {
  const desde =
    filtro.rango === '30d' ? ahora - 30 * DIA_MS
    : filtro.rango === '90d' ? ahora - 90 * DIA_MS
    : filtro.rango === 'anio' ? new Date(new Date(ahora).getFullYear(), 0, 1).getTime()
    : -Infinity;
  const q = filtro.texto.trim().toLowerCase();
  const out = fotos.filter((f) => f.fecha >= desde && (!q || `${f.titulo ?? ''} ${f.nota}`.toLowerCase().includes(q)));
  return out.sort((a, b) => (filtro.orden === 'recientes' ? b.fecha - a.fecha : a.fecha - b.fecha));
}

/** Cambia título y nota de una foto (recortados a su máximo). */
export function editaFoto(f: Foto, titulo: string, nota: string): Foto {
  const t = titulo.trim().slice(0, MAX_TITULO);
  const { titulo: _viejo, ...resto } = f;
  return { ...resto, nota: nota.trim().slice(0, MAX_NOTA), ...(t ? { titulo: t } : {}) };
}

/** Ordena dos fotos de más antigua (antes) a más reciente (después) y da los días entre ellas. */
export function parejaComparar(a: Foto, b: Foto): { antes: Foto; despues: Foto; dias: number } {
  const [antes, despues] = a.fecha <= b.fecha ? [a, b] : [b, a];
  return { antes, despues, dias: Math.round((despues.fecha - antes.fecha) / DIA_MS) };
}
