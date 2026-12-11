import { getPlant } from '../data/plants';
import { getSpecies } from '../data/species';
import type { Severity, Tank, TankFish } from '../types';
import { checkPair, worst } from './compatibility';
import { LITROS_POR_CM } from './tankCheck';
import { plantFit } from './plantCheck';
import { txAhora } from '../i18n/strings';
import { nom } from '../i18n/datos';

/** Un pez o una planta colocado en el esquema del acuario. x e y van de 0 (izquierda/arriba) a 1. */
export interface Colocado {
  id: string;
  tipo: 'pez' | 'planta';
  /** Id de la especie o de la planta. */
  ref: string;
  x: number;
  y: number;
}

/** Dos peces incompatibles más cerca que esto (fracción del ancho) se marcan como "demasiado cerca". */
export const DISTANCIA_CONFLICTO = 0.3;

export const clamp01 = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.5);

/** Altura inicial según la zona donde suele nadar el pez o la posición de la planta. */
function yInicial(tipo: Colocado['tipo'], ref: string): number {
  if (tipo === 'pez') {
    const n = getSpecies(ref)?.nivel;
    return n === 'superficie' ? 0.15 : n === 'fondo' ? 0.75 : 0.45;
  }
  const p = getPlant(ref)?.posicion;
  return p === 'flotante' ? 0.08 : p === 'medio' ? 0.62 : 0.86;
}

const idMarca = (tipo: Colocado['tipo'], ref: string) => `${tipo}:${ref}`;

/**
 * Deja el mapa acorde con lo que hay en el acuario: conserva lo ya colocado,
 * añade en una zona razonable lo que falta y quita lo que ya no está.
 */
export function sincronizarMapa(mapa: readonly Colocado[], peces: readonly TankFish[], plantas: readonly string[]): Colocado[] {
  const quiere = [
    ...peces.filter((p) => p.cantidad > 0).map((p) => ({ tipo: 'pez' as const, ref: p.speciesId })),
    ...plantas.map((ref) => ({ tipo: 'planta' as const, ref })),
  ];
  const previos = new Map(mapa.map((c) => [c.id, c]));
  return quiere.map((q, i) => {
    const id = idMarca(q.tipo, q.ref);
    const previo = previos.get(id);
    if (previo) return previo;
    // x repartida de forma estable para que no se amontonen
    const x = clamp01(0.12 + ((i * 0.23) % 0.76));
    return { id, tipo: q.tipo, ref: q.ref, x, y: yInicial(q.tipo, q.ref) };
  });
}

export function moverColocado(mapa: readonly Colocado[], id: string, x: number, y: number): Colocado[] {
  return mapa.map((c) => (c.id === id ? { ...c, x: clamp01(x), y: clamp01(y) } : c));
}

export type NivelDensidad = 'holgado' | 'justo' | 'lleno' | 'sobrepoblado';

export interface Densidad {
  /** cm de pez adulto en total. */
  cmTotales: number;
  litrosNecesarios: number;
  /** Litros necesarios / litros disponibles. >1 = sobrepoblado. */
  ocupacion: number;
  nivel: NivelDensidad;
  /** cm de pez adulto por zona del acuario (los que nadan en todas se reparten a partes iguales). */
  zonas: { superficie: number; medio: number; fondo: number };
}

export function densidad(tank: Tank): Densidad {
  const zonas = { superficie: 0, medio: 0, fondo: 0 };
  let cm = 0;
  for (const f of tank.peces) {
    const sp = getSpecies(f.speciesId);
    if (!sp || f.cantidad <= 0) continue;
    const t = sp.tallaAdultaCm * f.cantidad;
    cm += t;
    if (sp.nivel === 'superficie' || sp.nivel === 'medio' || sp.nivel === 'fondo') zonas[sp.nivel] += t;
    else { zonas.superficie += t / 3; zonas.medio += t / 3; zonas.fondo += t / 3; }
  }
  const litrosNecesarios = cm * LITROS_POR_CM;
  const ocupacion = tank.litros > 0 ? litrosNecesarios / tank.litros : litrosNecesarios > 0 ? Infinity : 0;
  const nivel: NivelDensidad = ocupacion > 1 ? 'sobrepoblado' : ocupacion > 0.85 ? 'lleno' : ocupacion > 0.55 ? 'justo' : 'holgado';
  return { cmTotales: cm, litrosNecesarios, ocupacion, nivel, zonas };
}

export interface EstadoColocado {
  severity: Severity;
  /** Mensajes cortos de por qué. */
  motivos: string[];
  /** Ids de peces incompatibles que están demasiado cerca en el esquema. */
  cerca: string[];
}

/** Compatibilidad de cada elemento colocado: con los demás peces (peces) o con el agua (plantas). */
export function estadoMapa(mapa: readonly Colocado[], tank: Tank): Record<string, EstadoColocado> {
  const res: Record<string, EstadoColocado> = {};
  const peces = mapa.filter((c) => c.tipo === 'pez');
  for (const c of mapa) {
    if (c.tipo === 'planta') {
      const p = getPlant(c.ref);
      const fit = p ? plantFit(tank.agua, p) : 'aceptable';
      res[c.id] = {
        severity: fit === 'ideal' ? 'compatible' : fit === 'aceptable' ? 'aviso' : 'incompatible',
        motivos: fit === 'ideal' ? [] : [fit === 'aceptable' ? txAhora('Tu agua no es la ideal para esta planta.') : txAhora('Esta planta no encaja con tu agua.')],
        cerca: [],
      };
      continue;
    }
    const a = getSpecies(c.ref);
    const issues = [];
    const cerca: string[] = [];
    if (a) {
      for (const o of peces) {
        if (o.id === c.id) continue;
        const b = getSpecies(o.ref);
        if (!b) continue;
        const r = checkPair(a, b);
        if (r.severity === 'compatible') continue;
        issues.push(...r.issues.map((i) => ({ ...i, message: `${nom(b)}: ${i.message}` })));
        if (Math.hypot(c.x - o.x, c.y - o.y) < DISTANCIA_CONFLICTO) cerca.push(o.id);
      }
    }
    res[c.id] = { severity: worst(issues), motivos: issues.map((i) => i.message), cerca };
  }
  return res;
}
