import { ESPECIES_EN, PLANTAS_EN } from './en/fichas';
import { getIdiomaActual, tx } from './strings';

/** Lo mínimo que tienen en común las fichas de peces y plantas. */
interface Ficha { id: string; nombreComun: string; notas: string; revisar?: string }

const tabla = (id: string) => ESPECIES_EN[id] ?? PLANTAS_EN[id];

/** Nombre común en el idioma activo (los nombres científicos no se traducen). */
export function nom(f: Pick<Ficha, 'id' | 'nombreComun'>): string {
  return getIdiomaActual() === 'en' ? tabla(f.id)?.n ?? f.nombreComun : f.nombreComun;
}

/** Nombre común en inglés de una ficha (si existe). */
export const nombreEn = (id: string): string | undefined => tabla(id)?.n;

/** Descripción, comportamiento y cuidados de la ficha en el idioma activo. */
export function notasDe(f: Pick<Ficha, 'id' | 'notas'>): string {
  return getIdiomaActual() === 'en' ? tabla(f.id)?.t ?? f.notas : f.notas;
}

/** Qué dato de la ficha es dudoso, en el idioma activo. */
export function revisarDe(f: Pick<Ficha, 'revisar'>): string | undefined {
  return f.revisar === undefined ? undefined : tx(getIdiomaActual(), f.revisar);
}
