import { getSpecies } from '../data/species';
import type { TankFish, TipoAgua } from '../types';
import { localeActual, txAhora } from '../i18n/strings';

/** Litros a partir de las medidas en cm. `llenado` = fracción del cristal que realmente tiene agua (0-1). */
export function litrosDesdeMedidas(largoCm: number, anchoCm: number, altoCm: number, llenado = 0.9): number {
  if (![largoCm, anchoCm, altoCm].every((n) => Number.isFinite(n) && n > 0)) return 0;
  const f = Math.min(1, Math.max(0.5, llenado));
  return Math.round(((largoCm * anchoCm * altoCm) / 1000) * f * 10) / 10;
}

/** Regla prudente: centímetros de pez adulto que admite cada litro (agua dulce ≈ 1 cm por 1,5 L; marina ≈ 1 cm por 4 L). */
export const LITROS_POR_CM_TIPO: Record<TipoAgua, number> = { dulce: 1.5, marina: 4 };

export interface Ocupacion {
  /** cm de pez adulto que caben en total. */
  capacidadCm: number;
  /** cm que ya ocupan los peces actuales. */
  usadoCm: number;
  libreCm: number;
  /** 0-1+ (más de 1 = sobrepoblado). */
  porcentaje: number;
  estado: 'holgado' | 'justo' | 'lleno' | 'sobrepoblado';
}

export function ocupacion(litros: number, peces: readonly TankFish[], tipo: TipoAgua = 'dulce'): Ocupacion {
  const capacidadCm = litros > 0 ? litros / LITROS_POR_CM_TIPO[tipo] : 0;
  const usadoCm = peces.reduce((a, p) => a + (getSpecies(p.speciesId)?.tallaAdultaCm ?? 0) * p.cantidad, 0);
  const porcentaje = capacidadCm > 0 ? usadoCm / capacidadCm : usadoCm > 0 ? Infinity : 0;
  const estado = porcentaje > 1 ? 'sobrepoblado' : porcentaje > 0.9 ? 'lleno' : porcentaje > 0.65 ? 'justo' : 'holgado';
  return { capacidadCm, usadoCm, libreCm: Math.max(0, capacidadCm - usadoCm), porcentaje, estado };
}

export interface CabenInfo {
  /** Cuántos ejemplares más de esa especie caben. */
  masCaben: number;
  /** Ejemplares totales que podrían vivir (los que ya hay + los que caben). */
  total: number;
  motivo: string;
}

/** Cuántos peces de una especie más caben, según el espacio y el volumen mínimo de la especie. */
export function cuantosCaben(litros: number, peces: readonly TankFish[], speciesId: string, tipo: TipoAgua = 'dulce'): CabenInfo | null {
  const sp = getSpecies(speciesId);
  if (!sp || sp.tallaAdultaCm <= 0) return null;
  const ya = peces.find((p) => p.speciesId === speciesId)?.cantidad ?? 0;
  const oc = ocupacion(litros, peces, tipo);
  let mas = Math.max(0, Math.floor(oc.libreCm / sp.tallaAdultaCm));
  let motivo = txAhora('Según los centímetros de pez adulto que admite el agua.');
  if (sp.solitario) {
    mas = Math.max(0, Math.min(mas, 1 - ya));
    motivo = txAhora('Esta especie es solitaria: mejor uno solo.');
  }
  if (litros < sp.litrosMinimos) {
    return { masCaben: 0, total: ya, motivo: txAhora('Esta especie necesita al menos {litrosMinimos} L y tu acuario tiene {litros} L.', { litrosMinimos: sp.litrosMinimos, litros: Math.round(litros) }) };
  }
  if (ya + mas > 0 && ya + mas < sp.grupoMinimo && !sp.solitario) {
    return { masCaben: 0, total: ya, motivo: txAhora('Viven en grupo (mínimo {grupoMinimo}) y no caben tantos.', { grupoMinimo: sp.grupoMinimo }) };
  }
  return { masCaben: mas, total: ya + mas, motivo };
}

export interface Dosis { ml: number; texto: string }

/**
 * Dosis proporcional a la etiqueta del producto: `mlEtiqueta` ml por cada `litrosEtiqueta` L.
 * `litros` = agua a tratar (el agua nueva en un cambio, o todo el acuario).
 */
export function dosis(litros: number, mlEtiqueta: number, litrosEtiqueta: number): Dosis {
  if (![litros, mlEtiqueta, litrosEtiqueta].every((n) => Number.isFinite(n) && n > 0)) return { ml: 0, texto: '—' };
  const ml = Math.round((litros * mlEtiqueta) / litrosEtiqueta * 100) / 100;
  const tapones = ml / 5;
  return { ml, texto: `${ml.toLocaleString(localeActual(), { maximumFractionDigits: 2 })} ml${ml >= 5 ? ` (≈ ${Math.round(tapones * 10) / 10} ${txAhora('cucharaditas')})` : ''}` };
}

/** Litros de agua nueva en un cambio parcial. */
export const litrosCambio = (litros: number, porcentaje: number) => Math.round(litros * (Math.min(100, Math.max(0, porcentaje)) / 100) * 10) / 10;
