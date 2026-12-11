import { PROBLEMAS, type Problema } from './diagnosis';
import { INSTRUCCION_IDIOMA, limpiaObservacion, nivelConfianza } from './identify';
import type { Idioma } from '../i18n/strings';

/** Problemas que se reconocen a simple vista en una foto. El modelo SOLO puede elegir entre estos. */
export const IDS_FOTO = ['punto-blanco', 'terciopelo', 'hongos', 'podredumbre-aletas', 'ojos-saltones', 'hidropesia'] as const;
export type IdFoto = (typeof IDS_FOTO)[number];

const DESCRIPCION: Record<IdFoto, string> = {
  'punto-blanco': 'puntitos blancos del tamaño de un grano de sal repartidos por cuerpo y aletas (Ich)',
  terciopelo: 'polvo fino dorado u oxidado, como terciopelo, sobre la piel (Oodinium)',
  hongos: 'pelusa o masas blancas como algodón sobre el cuerpo, la boca o las aletas',
  'podredumbre-aletas': 'aletas deshilachadas, rotas, con bordes blancos u oscuros que se van comiendo',
  'ojos-saltones': 'uno o los dos ojos hinchados, saliéndose de la cabeza o turbios',
  hidropesia: 'cuerpo hinchado con escamas erizadas como una piña',
};

/** Por debajo de esta confianza (0–100) se responde «no seguro». Más exigente que identificar especies: aquí hay salud en juego. */
export const CONFIANZA_MIN_DIAG = 45;
const CONFIANZA_RUIDO_DIAG = 15;

export function construyePromptDiagnostico(idioma: Idioma = 'es'): string {
  const lista = IDS_FOTO.map((id) => `- "${id}": ${DESCRIPCION[id]}`).join('\n');
  return `Eres un acuarista experto en enfermedades de peces. Mira la foto de un pez y detecta SOLO señales visibles de enfermedad.
SOLO puedes elegir entre estos problemas (usa el id EXACTO):
${lista}

Reglas estrictas:
1. Si la foto no muestra un pez claro, está borrosa, lejos, con mala luz, es un dibujo/pantalla, o no estás seguro de lo que ves, responde estado="no_seguro" y candidatas=[]. Es mejor decir "no seguro" que acertar por suerte.
2. Si el pez se ve claramente sano (sin ninguna señal de la lista), responde estado="sano" y candidatas=[].
3. Si ves señales de la lista, responde estado="enfermo" con máximo 3 candidatas, de más a menos probable.
4. "confianza" es tu certeza real de 0 a 100 (80+ solo si las señales se ven claramente). No inventes ids.
5. No diagnostiques problemas del agua ni internos que no se vean en la foto.
6. "observacion": una frase corta (máx. 200 caracteres) con lo que ves en la foto, o por qué no estás seguro.
${INSTRUCCION_IDIOMA[idioma]}
Responde SOLO con JSON: {"estado": "enfermo"|"sano"|"no_seguro", "observacion": "...", "candidatas": [{"id": "...", "confianza": 0-100}]}`;
}

export interface CandidataDiag { id: IdFoto; confianza: number }
export interface RespuestaDiag { estado: 'enfermo' | 'sano' | 'no_seguro'; candidatas: CandidataDiag[]; observacion?: string }

/** Valida la respuesta del modelo: descarta ids inventados y, si la mejor no llega al mínimo, responde «no seguro». */
export function validaDiagnostico(parsed: unknown): RespuestaDiag {
  const NO: RespuestaDiag = { estado: 'no_seguro', candidatas: [] };
  const p = (parsed && typeof parsed === 'object' ? parsed : {}) as { estado?: unknown; candidatas?: unknown; observacion?: unknown };
  const observacion = limpiaObservacion(p.observacion);
  const con = <R extends RespuestaDiag>(r: R): R => (observacion ? { ...r, observacion } : r);
  if (p.estado === 'sano') return con({ estado: 'sano', candidatas: [] });
  if (p.estado !== 'enfermo' || !Array.isArray(p.candidatas)) return con(NO);
  const vistos = new Set<string>();
  const out: CandidataDiag[] = [];
  for (const c of p.candidatas) {
    const { id, confianza } = (c && typeof c === 'object' ? c : {}) as { id?: unknown; confianza?: unknown };
    if (typeof id !== 'string' || !(IDS_FOTO as readonly string[]).includes(id) || vistos.has(id)) continue;
    if (typeof confianza !== 'number' || !Number.isFinite(confianza)) continue;
    const conf = Math.round(Math.min(100, Math.max(0, confianza)));
    if (conf < CONFIANZA_RUIDO_DIAG) continue;
    vistos.add(id);
    out.push({ id: id as IdFoto, confianza: conf });
  }
  out.sort((a, b) => b.confianza - a.confianza);
  if (!out.length || out[0].confianza < CONFIANZA_MIN_DIAG) return con(NO);
  return con({ estado: 'enfermo', candidatas: out.slice(0, 3) });
}

export interface ResultadoFoto extends CandidataDiag { problema: Problema; nivel: ReturnType<typeof nivelConfianza> }

/** Enlaza cada candidata con su ficha de tratamiento. Si el id no existe en la base de datos, se descarta. */
export function enlazaDiagnostico(c: readonly CandidataDiag[]): ResultadoFoto[] {
  return c.flatMap((x) => {
    const problema = PROBLEMAS.find((p) => p.id === x.id);
    return problema ? [{ ...x, problema, nivel: nivelConfianza(x.confianza) }] : [];
  });
}

/** Ejemplo para el modo demo (no analiza la foto). */
export const DEMO_DIAG: RespuestaDiag = { estado: 'enfermo', candidatas: [{ id: 'punto-blanco', confianza: 78 }, { id: 'terciopelo', confianza: 17 }] };
