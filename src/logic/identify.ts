import type { Plant, Species } from '../types';
import { T } from '../i18n/marca';
import { nombreEn } from '../i18n/datos';
import { tx as txIdioma, type Idioma } from '../i18n/strings';

/** Candidata devuelta por el servicio de visión (aún sin enlazar con la base de datos). */
export interface Candidata {
  nombreComun: string;
  nombreCientifico: string;
  /** Confianza entre 0 y 100. */
  confianza: number;
}

/** Candidata ya enlazada: `species` es `null` si la especie NO está en la base de datos. */
export interface Resultado extends Candidata {
  species: Species | null;
}

export const MAX_IMAGEN_BYTES = 3_500_000;
export const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type TipoImagen = (typeof TIPOS_IMAGEN)[number];

export const normaliza = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

/** Tamaño aproximado en bytes de un base64. */
export const bytesDeBase64 = (b64: string) => Math.floor((b64.length * 3) / 4) - (b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0);

/** Valida el cuerpo de la petición. Devuelve el error (en español) o `null` si es válido. */
export function validaPeticion(body: unknown, idioma: Idioma = 'es'): string | null {
  const tx = (es: string) => txIdioma(idioma, es);
  if (!body || typeof body !== 'object') return tx('Petición no válida.');
  const { imagen, tipo } = body as { imagen?: unknown; tipo?: unknown };
  if (typeof imagen !== 'string' || imagen.length < 100) return tx('Falta la imagen.');
  if (!(TIPOS_IMAGEN as readonly unknown[]).includes(tipo)) return tx('Formato de imagen no admitido (usa JPG, PNG o WebP).');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(imagen)) return tx('La imagen no es válida.');
  if (bytesDeBase64(imagen) > MAX_IMAGEN_BYTES) return tx('La imagen es demasiado grande.');
  return null;
}

/** Limpia y ordena las candidatas que devuelve el modelo (máx. 3, confianza 0–100). */
export function limpiaCandidatas(raw: unknown): Candidata[] {
  const arr = Array.isArray(raw) ? raw : [];
  const out: Candidata[] = [];
  for (const x of arr) {
    if (!x || typeof x !== 'object') continue;
    const { nombreComun, nombreCientifico, confianza } = x as Record<string, unknown>;
    if (typeof nombreComun !== 'string' || typeof nombreCientifico !== 'string' || typeof confianza !== 'number' || !isFinite(confianza)) continue;
    out.push({ nombreComun: nombreComun.slice(0, 80), nombreCientifico: nombreCientifico.slice(0, 80), confianza: Math.max(0, Math.min(100, Math.round(confianza))) });
  }
  return out.sort((a, b) => b.confianza - a.confianza).slice(0, 3);
}

/** Busca la especie en la base de datos por nombre científico (o, si no, por nombre común). Nunca inventa. */
export function enlaza(c: Candidata, especies: readonly Species[]): Species | null {
  const sci = normaliza(c.nombreCientifico);
  const com = normaliza(c.nombreComun);
  return (
    (sci && especies.find((s) => normaliza(s.nombreCientifico) === sci)) ||
    (com && especies.find((s) => normaliza(s.nombreComun) === com)) ||
    null
  );
}

export const enlazaTodas = (cs: readonly Candidata[], especies: readonly Species[]): Resultado[] =>
  cs.map((c) => ({ ...c, species: enlaza(c, especies) }));

/** Candidata de planta ya enlazada: `planta` es `null` si NO está en la base de datos. */
export interface ResultadoPlanta extends Candidata {
  planta: Plant | null;
}

/** Igual que `enlaza`, pero con la base de datos de plantas. Nunca inventa. */
export function enlazaPlanta(c: Candidata, plantas: readonly Plant[]): Plant | null {
  const sci = normaliza(c.nombreCientifico);
  const com = normaliza(c.nombreComun);
  return (
    (sci && plantas.find((p) => normaliza(p.nombreCientifico) === sci)) ||
    (com && plantas.find((p) => normaliza(p.nombreComun) === com)) ||
    null
  );
}

export const enlazaTodasPlantas = (cs: readonly Candidata[], plantas: readonly Plant[]): ResultadoPlanta[] =>
  cs.map((c) => ({ ...c, planta: enlazaPlanta(c, plantas) }));

export const DEMO_PLANTAS: readonly Candidata[] = [
  { nombreComun: 'Anubias nana', nombreCientifico: 'Anubias barteri var. nana', confianza: 70 },
  { nombreComun: 'Helecho de Java', nombreCientifico: 'Microsorum pteropus', confianza: 22 },
  { nombreComun: T('Planta de ejemplo inexistente'), nombreCientifico: 'Planta demonstrativa', confianza: 8 },
];

/** Resultado de ejemplo para el modo demo (no analiza la foto). */
export const DEMO: readonly Candidata[] = [
  { nombreComun: 'Tetra neón', nombreCientifico: 'Paracheirodon innesi', confianza: 72 },
  { nombreComun: 'Tetra cardenal', nombreCientifico: 'Paracheirodon axelrodi', confianza: 21 },
  { nombreComun: T('Pez de ejemplo inexistente'), nombreCientifico: 'Piscis demonstrativus', confianza: 7 },
];

/** Por debajo de esta confianza (0–100) la mejor candidata se descarta y se responde «no identificado». */
export const CONFIANZA_MIN = 35;
/** Candidatas con menos confianza que esto ni se muestran. */
export const CONFIANZA_RUIDO = 10;
export type NivelConfianza = 'alta' | 'media' | 'baja';

/** Nivel de confianza para mostrar en la UI: alta ≥ 75, media 50–74, baja < 50. */
export const nivelConfianza = (c: number): NivelConfianza => (c >= 75 ? 'alta' : c >= 50 ? 'media' : 'baja');

/** Idioma en el que el modelo debe escribir los textos libres de su respuesta. */
export const INSTRUCCION_IDIOMA: Record<Idioma, string> = {
  es: 'Escribe todos los textos libres de la respuesta (observacion) en español.',
  en: 'Write every free-text field of the answer (observacion) in English, not in Spanish.',
};

/** Limpia la observación libre del modelo (una frase corta). */
export function limpiaObservacion(x: unknown): string | undefined {
  if (typeof x !== 'string') return undefined;
  const t = x.replace(/\s+/g, ' ').trim().slice(0, 240);
  return t || undefined;
}

/** Prompt (en español) que lista las especies permitidas y pide «no identificado» si hay duda. */
export function construyePrompt(categoria: 'pez' | 'planta', permitidas: readonly { nombreComun: string; nombreCientifico: string }[], idioma: Idioma = 'es'): string {
  const pez = categoria === 'pez';
  const lista = permitidas.map((e) => `- ${e.nombreCientifico} (${e.nombreComun})`).join('\n');
  return `Eres un experto ${pez ? 'ictiólogo' : 'botánico'} y acuarista. Mira la foto e identifica ${pez ? 'el pez' : 'la planta'}.
SOLO puedes elegir entre estas especies de nuestra base de datos (usa el nombre científico EXACTO de la lista):
${lista}

Reglas estrictas:
1. Si ${pez ? 'el pez' : 'la planta'} de la foto no es claramente ninguna de la lista, o la foto es borrosa, está lejos, es de un dibujo/pantalla, o hay dudas entre especies muy parecidas, responde identificado=false y candidatas=[]. Es mejor decir "no identificado" que acertar por suerte.
2. No inventes especies ni nombres que no estén en la lista.
3. "confianza" es tu certeza real de 0 a 100 (90+ solo si los rasgos distintivos se ven claramente). La suma de confianzas no debe pasar de 100.
4. Máximo 3 candidatas, de más a menos probable.
5. Si no hay ${pez ? 'un pez' : 'una planta'} claro en la foto, identificado=false.
6. "observacion": una frase corta (máx. 200 caracteres) con los rasgos que has visto y que apoyan tu elección, o por qué dudas.
${INSTRUCCION_IDIOMA[idioma]}
Responde SOLO con JSON: {"identificado": true|false, "observacion": "...", "candidatas": [{"nombreComun": "...", "nombreCientifico": "...", "confianza": 0-100}]}`;
}

/**
 * Valida la respuesta del modelo: descarta lo que no esté en la base de datos (alucinaciones),
 * quita ruido y, si la mejor candidata no llega al mínimo, responde «no identificado».
 */
export function validaRespuesta(
  parsed: unknown,
  permitidas: readonly { nombreComun: string; nombreCientifico: string }[],
  idioma: Idioma = 'es',
): { identificado: boolean; candidatas: Candidata[]; observacion?: string } {
  const p = (parsed && typeof parsed === 'object' ? parsed : {}) as { identificado?: unknown; candidatas?: unknown; observacion?: unknown };
  const observacion = limpiaObservacion(p.observacion);
  if (p.identificado === false) return { identificado: false, candidatas: [], ...(observacion && { observacion }) };
  const vistas = new Set<string>();
  const ok = limpiaCandidatas(p.candidatas)
    .map((c) => {
      const e = enlaza(c, permitidas as readonly Species[]);
      return e ? { nombreComun: idioma === 'en' ? nombreEn((e as Species).id) ?? e.nombreComun : e.nombreComun, nombreCientifico: e.nombreCientifico, confianza: c.confianza } : null;
    })
    .filter((c): c is Candidata => c !== null && c.confianza >= CONFIANZA_RUIDO)
    .filter((c) => (vistas.has(c.nombreCientifico) ? false : (vistas.add(c.nombreCientifico), true)));
  if (ok.length === 0 || ok[0].confianza < CONFIANZA_MIN) return { identificado: false, candidatas: [], ...(observacion && { observacion }) };
  return { identificado: true, candidatas: ok, ...(observacion && { observacion }) };
}
