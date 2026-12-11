import type { TankFish, TipoAgua } from '../types';
import { nuevoId } from './diary';
import type { Entry, ParamId } from './diary';
import { cicladoVacio, limpiaCiclado } from './cycling';
import type { Ciclado } from './cycling';
import { limpiaFotos } from './album';
import type { Foto } from './album';
import { clamp01 } from './mapa';
import type { Colocado } from './mapa';
import { limpiaRecordatorios } from './reminders';
import type { Recordatorio } from './reminders';
import { limpiaHechos } from './calendar';
import type { Hecho } from './calendar';
import { limpiaCompras } from './shopping';
import type { ItemCompra } from './shopping';
import { txAhora } from '../i18n/strings';

/** Un acuario guardado con todo lo suyo. */
export interface Aquarium {
  id: string;
  nombre: string;
  tipo: TipoAgua;
  litros: number;
  temperatura: number;
  ph: number;
  gh: number;
  peces: TankFish[];
  /** Ids de plantas añadidas. */
  plantas: string[];
  /** Diario de parámetros. */
  registros: Entry[];
  /** Avisos de cuidados (cambio de agua, filtro, comida…). */
  recordatorios: Recordatorio[];
  /** Historial de tareas hechas (cambios de agua, filtro, abonado…). */
  hechos: Hecho[];
  /** Lista de deseos y de compra con precios estimados. */
  compras: ItemCompra[];
  /** Guía de ciclado de un acuario nuevo. */
  ciclado: Ciclado;
  /** Álbum de fotos (las imágenes se guardan aparte). */
  fotos: Foto[];
  /** Esquema visual: dónde está cada pez y planta. */
  mapa: Colocado[];
}

export interface Saved { version: 1; activoId: string; acuarios: Aquarium[] }

export function crearAcuario(nombre: string, tipo: TipoAgua = 'dulce'): Aquarium {
  const marino = tipo === 'marina';
  return {
    id: nuevoId(), nombre, tipo,
    litros: marino ? 200 : 60, temperatura: 25, ph: marino ? 8.2 : 7, gh: marino ? 10 : 8,
    peces: [], plantas: [], registros: [], recordatorios: [], hechos: [], compras: [], ciclado: cicladoVacio(), fotos: [], mapa: [],
  };
}

const num = (v: unknown, def: number) => (typeof v === 'number' && Number.isFinite(v) ? v : def);
const PARAM_IDS: ParamId[] = ['temperatura', 'ph', 'gh', 'amoniaco', 'nitritos', 'nitratos'];

function limpiaAcuario(x: any): Aquarium | null {
  if (!x || typeof x !== 'object' || typeof x.id !== 'string') return null;
  const tipo: TipoAgua = x.tipo === 'marina' ? 'marina' : 'dulce';
  const base = crearAcuario(typeof x.nombre === 'string' && x.nombre.trim() ? x.nombre : txAhora('Mi acuario'), tipo);
  return {
    ...base,
    id: x.id,
    litros: num(x.litros, base.litros), temperatura: num(x.temperatura, base.temperatura),
    ph: num(x.ph, base.ph), gh: num(x.gh, base.gh),
    peces: Array.isArray(x.peces)
      ? x.peces.filter((p: any) => p && typeof p.speciesId === 'string').map((p: any) => ({ speciesId: p.speciesId, cantidad: Math.max(1, Math.round(num(p.cantidad, 1))) }))
      : [],
    plantas: Array.isArray(x.plantas) ? x.plantas.filter((p: unknown): p is string => typeof p === 'string') : [],
    registros: Array.isArray(x.registros)
      ? x.registros
          .filter((e: any) => e && typeof e.id === 'string' && typeof e.fecha === 'number' && e.valores && typeof e.valores === 'object')
          .map((e: any) => {
            const valores: Entry['valores'] = {};
            for (const k of PARAM_IDS) if (typeof e.valores[k] === 'number' && Number.isFinite(e.valores[k])) valores[k] = e.valores[k];
            return { id: e.id, fecha: e.fecha, valores };
          })
      : [],
    recordatorios: limpiaRecordatorios(x.recordatorios),
    hechos: limpiaHechos(x.hechos),
    compras: limpiaCompras(x.compras),
    ciclado: limpiaCiclado(x.ciclado),
    fotos: limpiaFotos(x.fotos),
    mapa: Array.isArray(x.mapa)
      ? x.mapa.filter((c: any) => c && typeof c.id === 'string' && typeof c.ref === 'string' && (c.tipo === 'pez' || c.tipo === 'planta'))
          .map((c: any) => ({ id: c.id, tipo: c.tipo, ref: c.ref, x: clamp01(num(c.x, 0.5)), y: clamp01(num(c.y, 0.5)) }))
      : [],
  };
}

/** Lee lo guardado; devuelve `null` si no hay nada válido (se empieza con un acuario nuevo). */
export function leerGuardado(raw: string | null): Saved | null {
  if (!raw) return null;
  try {
    const j = JSON.parse(raw);
    const acuarios = (Array.isArray(j?.acuarios) ? j.acuarios : []).map(limpiaAcuario).filter(Boolean) as Aquarium[];
    if (!acuarios.length) return null;
    const activoId = acuarios.some((a) => a.id === j.activoId) ? j.activoId : acuarios[0].id;
    return { version: 1, activoId, acuarios };
  } catch {
    return null;
  }
}

export const serializar = (s: Saved) => JSON.stringify(s);
