import type { Plant, Species } from '../types';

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
export function validaPeticion(body: unknown): string | null {
  if (!body || typeof body !== 'object') return 'Petición no válida.';
  const { imagen, tipo } = body as { imagen?: unknown; tipo?: unknown };
  if (typeof imagen !== 'string' || imagen.length < 100) return 'Falta la imagen.';
  if (!(TIPOS_IMAGEN as readonly unknown[]).includes(tipo)) return 'Formato de imagen no admitido (usa JPG, PNG o WebP).';
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(imagen)) return 'La imagen no es válida.';
  if (bytesDeBase64(imagen) > MAX_IMAGEN_BYTES) return 'La imagen es demasiado grande.';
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
  { nombreComun: 'Planta de ejemplo inexistente', nombreCientifico: 'Planta demonstrativa', confianza: 8 },
];

/** Resultado de ejemplo para el modo demo (no analiza la foto). */
export const DEMO: readonly Candidata[] = [
  { nombreComun: 'Tetra neón', nombreCientifico: 'Paracheirodon innesi', confianza: 72 },
  { nombreComun: 'Tetra cardenal', nombreCientifico: 'Paracheirodon axelrodi', confianza: 21 },
  { nombreComun: 'Pez de ejemplo inexistente', nombreCientifico: 'Piscis demonstrativus', confianza: 7 },
];
