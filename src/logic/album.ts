import { nuevoId } from './diary';

/** Foto del álbum del acuario. La imagen en sí se guarda aparte (ver `storage.ts`); aquí solo los datos. */
export interface Foto {
  id: string;
  /** Fecha de la foto (ms). */
  fecha: number;
  nota: string;
}

export const MAX_NOTA = 140;

export function crearFoto(ahora: number, nota = ''): Foto {
  return { id: nuevoId(), fecha: ahora, nota: nota.trim().slice(0, MAX_NOTA) };
}

/** Limpia lo leído del disco. */
export function limpiaFotos(x: unknown): Foto[] {
  if (!Array.isArray(x)) return [];
  const out: Foto[] = [];
  for (const f of x as any[]) {
    if (!f || typeof f.id !== 'string' || typeof f.fecha !== 'number' || !Number.isFinite(f.fecha)) continue;
    out.push({ id: f.id, fecha: f.fecha, nota: typeof f.nota === 'string' ? f.nota.slice(0, MAX_NOTA) : '' });
  }
  return out;
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** Agrupa por mes (más recientes primero) para mostrar el álbum con fechas. */
export function agrupaPorMes(fotos: readonly Foto[]): { clave: string; titulo: string; fotos: Foto[] }[] {
  const grupos = new Map<string, Foto[]>();
  for (const f of [...fotos].sort((a, b) => b.fecha - a.fecha)) {
    const d = new Date(f.fecha);
    const clave = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    grupos.set(clave, [...(grupos.get(clave) ?? []), f]);
  }
  return [...grupos.entries()].map(([clave, fs]) => {
    const [y, m] = clave.split('-').map(Number);
    return { clave, titulo: `${MESES[m - 1]} ${y}`, fotos: fs };
  });
}

export function fechaFoto(ms: number): string {
  const d = new Date(ms);
  return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
}
