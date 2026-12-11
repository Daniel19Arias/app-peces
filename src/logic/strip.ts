import { PARAMS, paramInfo } from './diary';
import type { ParamId } from './diary';
import type { Idioma } from '../i18n/strings';

/** Parámetros que se pueden leer de una tira reactiva (la temperatura no sale de una tira). */
export const PARAMS_TIRA: readonly ParamId[] = ['ph', 'gh', 'amoniaco', 'nitritos', 'nitratos'];

export type LecturaTira = Partial<Record<ParamId, number>>;

export interface RespuestaTira {
  /** `false` si la tira no se ve bien o no hay tira en la foto. */
  legible: boolean;
  valores: LecturaTira;
}

/** Prompt (en español) para leer una tira reactiva. Pide `null` ante cualquier duda: nunca adivinar. */
export function construyePromptTira(idioma: Idioma = 'es'): string {
  const lista = PARAMS_TIRA.map((id) => {
    const p = paramInfo(id);
    return `- "${id}": ${p.nombre}${p.unidad ? ' en ' + p.unidad : ''} (entre ${p.min} y ${p.max})`;
  }).join('\n');
  return `Eres un experto acuarista. La foto muestra una tira reactiva de test de agua de acuario, a veces junto a la tabla de colores del envase.
Lee el color de cada zona de la tira y compáralo con la tabla de colores que se vea en la foto.
Parámetros posibles:
${lista}

Reglas estrictas:
1. Si no hay una tira reactiva clara en la foto, o está borrosa, con mala luz, o es un dibujo/pantalla, responde legible=false y valores={}.
2. Si no ves la tabla de colores o no estás seguro de una zona concreta, pon null en ese parámetro. Es mejor null que un número inventado.
3. No incluyas parámetros que la tira no tenga.
4. Usa los números de la tabla de colores (el valor del cuadro más parecido), sin inventar decimales.
${idioma === 'en' ? 'If you add any free text, write it in English.\n' : ''}Responde SOLO con JSON: {"legible": true|false, "valores": {"ph": numero|null, "gh": numero|null, "amoniaco": numero|null, "nitritos": numero|null, "nitratos": numero|null}}`;
}

/** Valida la respuesta del modelo: descarta lo que no sea un número dentro de rango y redondea. */
export function validaTira(parsed: unknown): RespuestaTira {
  const p = (parsed && typeof parsed === 'object' ? parsed : {}) as { legible?: unknown; valores?: unknown };
  if (p.legible === false || !p.valores || typeof p.valores !== 'object') return { legible: false, valores: {} };
  const raw = p.valores as Record<string, unknown>;
  const valores: LecturaTira = {};
  for (const id of PARAMS_TIRA) {
    const v = raw[id];
    if (typeof v !== 'number' || !Number.isFinite(v)) continue;
    const info = paramInfo(id);
    if (v < info.min || v > info.max) continue;
    const f = 10 ** info.decimales;
    valores[id] = Math.round(v * f) / f;
  }
  return Object.keys(valores).length ? { legible: true, valores } : { legible: false, valores: {} };
}

/** Resultado de ejemplo para el modo demo (no analiza la foto). */
export const DEMO_TIRA: LecturaTira = { ph: 7.2, gh: 8, nitritos: 0, nitratos: 20 };

/** Valores confirmados → los que se guardan en el diario (solo los marcados y dentro de rango). */
export function valoresAGuardar(lectura: LecturaTira, confirmados: readonly ParamId[]): LecturaTira {
  const out: LecturaTira = {};
  for (const p of PARAMS) {
    const v = lectura[p.id];
    if (confirmados.includes(p.id) && typeof v === 'number') out[p.id] = Math.min(p.max, Math.max(p.min, v));
  }
  return out;
}
