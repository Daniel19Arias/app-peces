import { nuevoId } from './diary';
import { txAhora } from '../i18n/strings';
import { T } from '../i18n/marca';

export type TipoRecordatorio = 'agua' | 'filtro' | 'abono' | 'comida' | 'otro';

export interface TipoInfo { id: TipoRecordatorio; nombre: string; emoji: string; cadaDias: number; texto: string }

export const TIPOS_RECORDATORIO: readonly TipoInfo[] = [
  { id: 'agua', nombre: T('Cambio de agua'), emoji: '💧', cadaDias: 7, texto: T('Cambia entre un 20 y un 30 % del agua.') },
  { id: 'filtro', nombre: T('Limpiar filtro'), emoji: '🧽', cadaDias: 30, texto: T('Aclara el filtro con agua del acuario, nunca con agua del grifo.') },
  { id: 'abono', nombre: T('Abonado de plantas'), emoji: '🌱', cadaDias: 7, texto: T('Echa el abono con la dosis de la etiqueta de tu producto.') },
  { id: 'comida', nombre: T('Dar de comer'), emoji: '🍽️', cadaDias: 1, texto: T('Echa solo lo que se coman en 2 minutos.') },
  { id: 'otro', nombre: T('Otro'), emoji: '🔔', cadaDias: 7, texto: T('Tarea del acuario.') },
];

export const tipoInfo = (id: TipoRecordatorio): TipoInfo => TIPOS_RECORDATORIO.find((t) => t.id === id) ?? (TIPOS_RECORDATORIO.find((t) => t.id === 'otro') as TipoInfo);

export interface Recordatorio {
  id: string;
  tipo: TipoRecordatorio;
  titulo: string;
  /** Cada cuántos días se repite (≥ 1). */
  cadaDias: number;
  /** Hora del aviso (0-23). */
  hora: number;
  minuto: number;
  /** Próxima vez que toca (marca de tiempo en ms). */
  proxima: number;
  activo: boolean;
}

export const DIA = 86_400_000;
export const MAX_AVISOS = 4;

/** Fija la hora de un día concreto (hora local). */
export function aHora(ms: number, hora: number, minuto: number): number {
  const d = new Date(ms);
  d.setHours(hora, minuto, 0, 0);
  return d.getTime();
}

/** Suma `dias` días naturales (respeta el cambio de hora de verano). */
export function sumaDias(ms: number, dias: number): number {
  const d = new Date(ms);
  d.setDate(d.getDate() + dias);
  return d.getTime();
}

/** Primer aviso: hoy a esa hora si aún no ha pasado, si no mañana. */
export function primeraFecha(ahora: number, hora: number, minuto: number): number {
  const hoy = aHora(ahora, hora, minuto);
  return hoy > ahora ? hoy : sumaDias(hoy, 1);
}

export function crearRecordatorio(tipo: TipoRecordatorio, ahora: number, parcial: Partial<Recordatorio> = {}): Recordatorio {
  const info = tipoInfo(tipo);
  const hora = parcial.hora ?? (tipo === 'comida' ? 9 : 18);
  const minuto = parcial.minuto ?? 0;
  return {
    id: nuevoId(), tipo, titulo: info.nombre, cadaDias: info.cadaDias, hora, minuto,
    proxima: primeraFecha(ahora, hora, minuto), activo: true, ...parcial,
  };
}

/** Marca como hecho: la próxima vez es dentro de `cadaDias` días a la hora fijada. */
export function marcarHecho(r: Recordatorio, ahora: number): Recordatorio {
  return { ...r, proxima: aHora(sumaDias(ahora, r.cadaDias), r.hora, r.minuto) };
}

/** Pospone el aviso hasta mañana a la hora fijada. */
export function posponer(r: Recordatorio, ahora: number): Recordatorio {
  return { ...r, proxima: aHora(sumaDias(ahora, 1), r.hora, r.minuto) };
}

export type EstadoRec = 'vencido' | 'hoy' | 'proximo' | 'pausado';
export function estadoRecordatorio(r: Recordatorio, ahora: number): EstadoRec {
  if (!r.activo) return 'pausado';
  if (r.proxima <= ahora) return 'vencido';
  const finHoy = aHora(ahora, 23, 59) + 59_000;
  return r.proxima <= finHoy ? 'hoy' : 'proximo';
}

/** Próximas fechas en las que debe sonar el aviso (las que aún no han pasado). */
export function proximosAvisos(r: Recordatorio, ahora: number, n = MAX_AVISOS): number[] {
  if (!r.activo) return [];
  const out: number[] = [];
  let t = r.proxima;
  // Si estaba vencido, el siguiente aviso es dentro de poco rato (hoy) y luego sigue el ritmo normal.
  if (t <= ahora) t = primeraFecha(ahora, r.hora, r.minuto);
  for (let i = 0; i < n; i++) { out.push(t); t = aHora(sumaDias(t, r.cadaDias), r.hora, r.minuto); }
  return out;
}

export function textoRepeticion(dias: number): string {
  if (dias === 1) return txAhora('cada día');
  if (dias === 7) return txAhora('cada semana');
  if (dias === 14) return txAhora('cada 2 semanas');
  if (dias === 30) return txAhora('cada mes');
  return txAhora('cada {dias} días', { dias });
}

export function textoCuando(r: Recordatorio, ahora: number): string {
  const est = estadoRecordatorio(r, ahora);
  if (est === 'pausado') return txAhora('Pausado');
  const hh = String(r.hora).padStart(2, '0') + ':' + String(r.minuto).padStart(2, '0');
  if (est === 'vencido') {
    const d = Math.max(1, Math.floor((aHora(ahora, 0, 0) - aHora(r.proxima, 0, 0)) / DIA));
    return aHora(ahora, 0, 0) === aHora(r.proxima, 0, 0) ? txAhora('Toca ya ({hh})', { hh }) : txAhora(d === 1 ? 'Retrasado {d} día' : 'Retrasado {d} días', { d });
  }
  if (est === 'hoy') return txAhora('Hoy a las {hh}', { hh });
  const d = Math.round((aHora(r.proxima, 0, 0) - aHora(ahora, 0, 0)) / DIA);
  return d === 1 ? txAhora('Mañana a las {hh}', { hh }) : txAhora('En {d} días ({hh})', { d, hh });
}

const num = (v: unknown, def: number) => (typeof v === 'number' && Number.isFinite(v) ? v : def);

/** Limpia lo leído del disco. */
export function limpiaRecordatorios(x: unknown): Recordatorio[] {
  if (!Array.isArray(x)) return [];
  const out: Recordatorio[] = [];
  for (const r of x as any[]) {
    if (!r || typeof r.id !== 'string') continue;
    const tipo: TipoRecordatorio = TIPOS_RECORDATORIO.some((t) => t.id === r.tipo) ? r.tipo : 'otro';
    out.push({
      id: r.id, tipo,
      titulo: typeof r.titulo === 'string' && r.titulo.trim() ? r.titulo.slice(0, 40) : tipoInfo(tipo).nombre,
      cadaDias: Math.min(365, Math.max(1, Math.round(num(r.cadaDias, 7)))),
      hora: Math.min(23, Math.max(0, Math.round(num(r.hora, 18)))),
      minuto: Math.min(59, Math.max(0, Math.round(num(r.minuto, 0)))),
      proxima: num(r.proxima, Date.now()),
      activo: r.activo !== false,
    });
  }
  return out;
}
