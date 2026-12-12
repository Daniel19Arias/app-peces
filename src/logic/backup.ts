import { leerGuardado, serializar } from './aquariums';
import type { Saved } from './aquariums';
import { fusiona } from './sync';
import { T } from '../i18n/marca';

/** Identificador del archivo de copia de seguridad. */
export const APP_COPIA = 'app-peces';
export const FORMATO_COPIA = 1;
/** Tope de tamaño de un archivo de copia al importar (caracteres): evita bloquear el móvil con un archivo enorme. */
export const MAX_COPIA_CHARS = 120_000_000;
/** Mismo tope por imagen que usa `storage.ts` (Android limita cada valor de AsyncStorage). */
export const MAX_FOTO_COPIA = 1_500_000;

/** Todo lo del usuario en un solo archivo: acuarios (peces, plantas, diario, calendario, listas…) y las imágenes del álbum. */
export interface CopiaSeguridad {
  app: typeof APP_COPIA;
  formato: number;
  /** Cuándo se creó (ms). */
  exportado: number;
  saved: Saved;
  /** Imágenes del álbum como data URI, por id de foto. */
  fotos: Record<string, string>;
}

export type ResultadoCopia =
  | { ok: true; saved: Saved; fotos: Record<string, string>; exportado: number; descartadas: number }
  | { ok: false; error: string };

/** Mensajes de error (en español; al mostrarlos hay que pasarlos por `tx`). */
export const ERRORES_COPIA = {
  vacio: T('El archivo está vacío.'),
  grande: T('El archivo es demasiado grande para ser una copia de Peces.'),
  json: T('El archivo no se puede leer: no es una copia de seguridad válida.'),
  noEsCopia: T('Este archivo no es una copia de seguridad de Peces.'),
  version: T('La copia es de una versión más nueva de la app. Actualiza Peces e inténtalo de nuevo.'),
  sinAcuarios: T('La copia no contiene ningún acuario válido.'),
} as const;

const fallo = (error: string): ResultadoCopia => ({ ok: false, error });
const esFotoValida = (v: unknown): v is string => typeof v === 'string' && /^data:image\/[a-z0-9.+-]+;base64,/i.test(v) && v.length <= MAX_FOTO_COPIA;

/** Crea el texto del archivo de copia. Solo se incluyen las imágenes que usa algún acuario. */
export function crearCopia(saved: Saved, imagenes: Record<string, string>, ahora: number): string {
  const fotos: Record<string, string> = {};
  for (const a of saved.acuarios) for (const f of a.fotos) if (esFotoValida(imagenes[f.id])) fotos[f.id] = imagenes[f.id];
  const c: CopiaSeguridad = { app: APP_COPIA, formato: FORMATO_COPIA, exportado: ahora, saved, fotos };
  return JSON.stringify(c);
}

/** Nombre sugerido del archivo, p. ej. `peces-copia-2026-12-12.json`. */
export function nombreArchivoCopia(ahora: number): string {
  const d = new Date(ahora);
  const p = (n: number) => String(n).padStart(2, '0');
  return `peces-copia-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`;
}

/**
 * Lee y valida un archivo de copia. Nunca lanza: devuelve un error legible.
 * Los datos pasan por el mismo saneado que lo guardado en el móvil, así que un archivo
 * manipulado o a medias no puede dejar la app en un estado roto.
 */
export function leerCopia(raw: string | null | undefined): ResultadoCopia {
  if (!raw || !raw.trim()) return fallo(ERRORES_COPIA.vacio);
  if (raw.length > MAX_COPIA_CHARS) return fallo(ERRORES_COPIA.grande);
  let j: any;
  try { j = JSON.parse(raw); } catch { return fallo(ERRORES_COPIA.json); }
  if (!j || typeof j !== 'object' || j.app !== APP_COPIA || !j.saved || typeof j.saved !== 'object') return fallo(ERRORES_COPIA.noEsCopia);
  if (typeof j.formato !== 'number' || !Number.isFinite(j.formato) || j.formato < 1) return fallo(ERRORES_COPIA.noEsCopia);
  if (j.formato > FORMATO_COPIA) return fallo(ERRORES_COPIA.version);
  const saved = leerGuardado(JSON.stringify(j.saved));
  if (!saved) return fallo(ERRORES_COPIA.sinAcuarios);
  const usadas = new Set(saved.acuarios.flatMap((a) => a.fotos.map((f) => f.id)));
  const fotos: Record<string, string> = {};
  let descartadas = 0;
  const src = j.fotos && typeof j.fotos === 'object' && !Array.isArray(j.fotos) ? (j.fotos as Record<string, unknown>) : {};
  for (const id of usadas) {
    if (!Object.prototype.hasOwnProperty.call(src, id)) { descartadas++; continue; }
    if (esFotoValida(src[id])) fotos[id] = src[id] as string; else descartadas++;
  }
  return { ok: true, saved, fotos, exportado: typeof j.exportado === 'number' && Number.isFinite(j.exportado) ? j.exportado : 0, descartadas };
}

/** Resumen de lo que contiene (para enseñarlo antes de importar). */
export function resumenCopia(saved: Saved, fotos: Record<string, string>) {
  const sum = (f: (a: Saved['acuarios'][number]) => number) => saved.acuarios.reduce((n, a) => n + f(a), 0);
  return {
    acuarios: saved.acuarios.length,
    peces: sum((a) => a.peces.reduce((n, p) => n + p.cantidad, 0)),
    plantas: sum((a) => a.plantas.length),
    registros: sum((a) => a.registros.length),
    fotos: Object.keys(fotos).length,
  };
}

/**
 * Importar «añadiendo»: junta la copia con lo que ya hay sin perder nada.
 * Un acuario que está en los dos sitios se queda con la versión de la copia (es lo que el usuario acaba de elegir),
 * conservando además los registros del diario que solo existían en el móvil.
 */
export function mezclaCopia(actual: Saved, copia: Saved): Saved {
  return fusiona({ saved: actual, modificado: 0 }, { saved: copia, modificado: 1 }).saved;
}
