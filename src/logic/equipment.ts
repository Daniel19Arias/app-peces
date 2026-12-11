import type { TipoAgua } from '../types';
import { dosis } from './calculator';
import { localeActual, txAhora } from '../i18n/strings';

/** Potencias comerciales habituales de calentadores (W). */
export const POTENCIAS_CALENTADOR = [25, 50, 75, 100, 150, 200, 300, 500] as const;

export interface InfoCalentador {
  /** Potencia teórica necesaria (W). */
  necesarioW: number;
  /** Potencia comercial recomendada por calentador (W); 0 si no hace falta calentar. */
  comercialW: number;
  unidades: 1 | 2;
  texto: string;
}

/**
 * Regla práctica: ≈ 1 W por litro para subir ~8 °C sobre la habitación.
 * Es decir, vatios = litros × (temperatura objetivo − temperatura de la habitación) × 0,125.
 * Si hace falta más de 300 W se recomiendan dos calentadores repartidos.
 */
export function calentador(litros: number, tempHabitacion: number, tempObjetivo: number): InfoCalentador {
  if (![litros, tempHabitacion, tempObjetivo].every(Number.isFinite) || litros <= 0) return { necesarioW: 0, comercialW: 0, unidades: 1, texto: '—' };
  const dt = tempObjetivo - tempHabitacion;
  if (dt <= 0) return { necesarioW: 0, comercialW: 0, unidades: 1, texto: txAhora('Con esa temperatura de habitación no necesitas calentador.') };
  const necesarioW = Math.round(litros * dt * 0.125 * 10) / 10;
  const dos = necesarioW > 300;
  const reparto = dos ? necesarioW / 2 : necesarioW;
  const comercialW = POTENCIAS_CALENTADOR.find((p) => p >= reparto) ?? POTENCIAS_CALENTADOR[POTENCIAS_CALENTADOR.length - 1];
  const texto = dos
    ? txAhora('Dos calentadores de {comercialW} W (mejor repartidos que uno solo muy potente).', { comercialW })
    : txAhora('Un calentador de {comercialW} W.', { comercialW });
  return { necesarioW, comercialW, unidades: dos ? 2 : 1, texto };
}

export interface InfoFiltro { minLh: number; maxLh: number; texto: string }

/** Caudal recomendado (litros/hora indicados en la caja): 4-6 veces el volumen en agua dulce, 6-10 veces en marina. */
export function filtro(litros: number, tipo: TipoAgua = 'dulce'): InfoFiltro {
  if (!Number.isFinite(litros) || litros <= 0) return { minLh: 0, maxLh: 0, texto: '—' };
  const [a, b] = tipo === 'marina' ? [6, 10] : [4, 6];
  const minLh = Math.round(litros * a);
  const maxLh = Math.round(litros * b);
  return { minLh, maxLh, texto: `${minLh}–${maxLh} L/h` };
}

export interface DosisAbono { mlPorDosis: number; mlSemana: number; texto: string }

/** Abono: dosis por vez según la etiqueta y total semanal si se echa `vecesSemana` veces. */
export function dosisAbono(litros: number, mlEtiqueta: number, litrosEtiqueta: number, vecesSemana: number): DosisAbono {
  const d = dosis(litros, mlEtiqueta, litrosEtiqueta);
  const v = Number.isFinite(vecesSemana) ? Math.min(14, Math.max(1, Math.round(vecesSemana))) : 1;
  if (d.ml <= 0) return { mlPorDosis: 0, mlSemana: 0, texto: '—' };
  const mlSemana = Math.round(d.ml * v * 100) / 100;
  return { mlPorDosis: d.ml, mlSemana, texto: txAhora('{texto} cada vez · {ml} ml a la semana', { texto: d.texto, ml: mlSemana.toLocaleString(localeActual(), { maximumFractionDigits: 2 }) }) };
}

/** CO₂ disuelto (mg/L) a partir de la dureza de carbonatos (°dKH) y el pH: 3 × KH × 10^(7 − pH). */
export function co2Ppm(kh: number, ph: number): number {
  if (![kh, ph].every(Number.isFinite) || kh <= 0) return 0;
  return Math.round(3 * kh * Math.pow(10, 7 - ph) * 10) / 10;
}

/** pH que corresponde a un CO₂ objetivo con ese KH. */
export function phParaCo2(kh: number, ppm: number): number {
  if (![kh, ppm].every(Number.isFinite) || kh <= 0 || ppm <= 0) return 0;
  return Math.round((7 - Math.log10(ppm / (3 * kh))) * 100) / 100;
}

export type EstadoCo2 = 'bajo' | 'ideal' | 'alto' | 'peligroso';
export function estadoCo2(ppm: number): { estado: EstadoCo2; texto: string } {
  if (ppm < 15) return { estado: 'bajo', texto: txAhora('Bajo: las plantas exigentes casi no lo notan.') };
  if (ppm <= 30) return { estado: 'ideal', texto: txAhora('Ideal para un acuario plantado (15-30 mg/L).') };
  if (ppm <= 40) return { estado: 'alto', texto: txAhora('Alto: baja un poco el caudal de CO₂ y vigila a los peces.') };
  return { estado: 'peligroso', texto: txAhora('Peligroso para los peces: reduce el CO₂ y airea la superficie.') };
}
