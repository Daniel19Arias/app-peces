import type { Entry } from './diary';
import { txAhora } from '../i18n/strings';
import { T } from '../i18n/marca';

export interface PasoCiclado {
  id: string;
  titulo: string;
  emoji: string;
  /** Texto corto en lenguaje sencillo. */
  texto: string;
  /** Duración orientativa en días desde el inicio (solo informativo). */
  dias?: string;
}

export const PASOS_CICLADO: readonly PasoCiclado[] = [
  { id: 'montar', emoji: '🏗️', titulo: T('Monta el acuario sin peces'), dias: T('Día 0'), texto: T('Coloca el sustrato, la decoración y el filtro. Llena de agua con acondicionador (quita el cloro) y enciende el filtro y el calentador.') },
  { id: 'fuente', emoji: '🧪', titulo: T('Añade una fuente de amoníaco'), dias: T('Día 0–1'), texto: T('Sin peces, el filtro necesita "alimento" para criar bacterias buenas. Echa unas gotas de amoníaco puro (sin perfumes ni detergentes) hasta medir 2 mg/L, o una pizca de comida de peces cada día.') },
  { id: 'medir1', emoji: '📏', titulo: T('Mide cada 2–3 días'), dias: 'Semana 1–2', texto: T('Apunta amoníaco, nitritos y nitratos en el Diario. Al principio el amoníaco sube.') },
  { id: 'nitritos', emoji: '⚗️', titulo: T('Aparecen los nitritos'), dias: 'Semana 2–3', texto: T('Cuando el amoníaco empieza a bajar y salen nitritos, las primeras bacterias ya trabajan. Sigue dándoles amoníaco/comida.') },
  { id: 'nitratos', emoji: '🫧', titulo: T('Aparecen los nitratos'), dias: 'Semana 3–5', texto: T('Los nitritos bajan y suben los nitratos: ya hay las dos clases de bacterias. Falta que se asienten.') },
  { id: 'prueba', emoji: '✅', titulo: T('Prueba de 24 horas'), dias: 'Semana 4–6', texto: T('Echa la dosis de amoníaco: si a las 24 horas amoníaco y nitritos están a 0 y hay nitratos, está ciclado.') },
  { id: 'cambio', emoji: '💧', titulo: T('Cambio de agua grande'), dias: T('Antes de los peces'), texto: T('Cambia 50–80 % del agua para bajar los nitratos (que no pasen de 20–40 mg/L) y usa acondicionador.') },
  { id: 'peces', emoji: '🐟', titulo: T('Añade pocos peces'), dias: 'Después', texto: T('Empieza con un grupo pequeño de peces resistentes y espera 1–2 semanas antes de añadir más, midiendo el agua.') },
];

export type FaseCiclado = 'sin-datos' | 'inicio' | 'amoniaco' | 'nitritos' | 'nitratos' | 'ciclado';

export interface EstadoCiclado {
  fase: FaseCiclado;
  /** Última medición de cada compuesto tras el inicio, si existe. */
  amoniaco?: number;
  nitritos?: number;
  nitratos?: number;
  titulo: string;
  consejo: string;
  /** 0-1, avance aproximado. */
  progreso: number;
  /** Pasos que se pueden marcar automáticamente según los datos del diario. */
  auto: string[];
}

export interface Ciclado {
  /** Marca de tiempo en que empezó, o null si no ha empezado. */
  inicio: number | null;
  /** Pasos marcados a mano. */
  hechos: string[];
}

export const cicladoVacio = (): Ciclado => ({ inicio: null, hechos: [] });

const ult = (es: readonly Entry[], k: 'amoniaco' | 'nitritos' | 'nitratos'): number | undefined => {
  for (let i = es.length - 1; i >= 0; i--) { const v = es[i].valores[k]; if (typeof v === 'number') return v; }
  return undefined;
};

/** Pasos del ciclado: máximo de cada compuesto desde el inicio, para saber qué fases ha pasado. */
export function estadoCiclado(registros: readonly Entry[], inicio: number | null): EstadoCiclado {
  if (inicio === null) {
    return { fase: 'inicio', titulo: txAhora('Aún no has empezado'), consejo: txAhora('Pulsa «Empezar ciclado» cuando montes el acuario.'), progreso: 0, auto: [] };
  }
  const es = registros.filter((e) => e.fecha >= inicio).sort((a, b) => a.fecha - b.fecha);
  if (!es.length) {
    return { fase: 'sin-datos', titulo: txAhora('Esperando mediciones'), consejo: txAhora('Apunta en el Diario amoníaco, nitritos y nitratos cada 2–3 días.'), progreso: 0.1, auto: [] };
  }
  const amoniaco = ult(es, 'amoniaco'), nitritos = ult(es, 'nitritos'), nitratos = ult(es, 'nitratos');
  const hubo = (k: 'amoniaco' | 'nitritos' | 'nitratos', umbral: number) => es.some((e) => (e.valores[k] ?? 0) > umbral);
  const huboAmo = hubo('amoniaco', 0.25), huboNit = hubo('nitritos', 0.1), huboNtr = hubo('nitratos', 5);
  const auto: string[] = ['montar'];
  if (huboAmo) auto.push('fuente', 'medir1');
  if (huboNit) auto.push('nitritos');
  if (huboNtr) auto.push('nitratos');

  const cero = (v: number | undefined) => typeof v === 'number' && v <= 0.1;
  const listo = huboNtr && cero(amoniaco) && cero(nitritos) && (nitratos ?? 0) > 0;
  if (listo) {
    auto.push('prueba');
    return {
      fase: 'ciclado', amoniaco, nitritos, nitratos, auto, progreso: 1,
      titulo: txAhora('¡Ciclado completo!'),
      consejo: txAhora('Amoníaco y nitritos están a 0 y hay nitratos. Haz la prueba de 24 h, un cambio de agua grande y añade pocos peces.'),
    };
  }
  if (huboNit && (amoniaco ?? 0) <= 0.25 && (nitritos ?? 0) > 0.1) {
    return { fase: 'nitritos', amoniaco, nitritos, nitratos, auto, progreso: 0.55, titulo: txAhora('Fase de nitritos'), consejo: txAhora('Buena señal: las bacterias de la 2.ª etapa están creciendo. Sigue dándoles amoníaco y espera a que los nitritos bajen a 0. No pongas peces todavía.') };
  }
  if (huboNtr && (nitritos ?? 0) <= 0.1) {
    return { fase: 'nitratos', amoniaco, nitritos, nitratos, auto, progreso: 0.8, titulo: txAhora('Casi listo'), consejo: txAhora('Ya hay nitratos y bajan los nitritos. Aguanta unos días más hasta que amoníaco y nitritos se queden en 0 tras añadir amoníaco.') };
  }
  return { fase: 'amoniaco', amoniaco, nitritos, nitratos, auto, progreso: huboAmo ? 0.3 : 0.15, titulo: txAhora('Fase de amoníaco'), consejo: txAhora('Es normal que el amoníaco suba al principio. Cuando empiece a bajar y aparezcan nitritos, estás avanzando. Paciencia: son varias semanas.') };
}

export function limpiaCiclado(x: any): Ciclado {
  if (!x || typeof x !== 'object') return cicladoVacio();
  const ids = new Set(PASOS_CICLADO.map((p) => p.id));
  return {
    inicio: typeof x.inicio === 'number' && Number.isFinite(x.inicio) ? x.inicio : null,
    hechos: Array.isArray(x.hechos) ? x.hechos.filter((h: unknown): h is string => typeof h === 'string' && ids.has(h)) : [],
  };
}

export function diasDesde(inicio: number | null, ahora: number): number {
  return inicio === null ? 0 : Math.max(0, Math.floor((ahora - inicio) / 86_400_000));
}
