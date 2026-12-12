/** Ajustes de accesibilidad y apariencia. Lógica pura (sin React) para poder probarla. */

export type ModoTema = 'auto' | 'claro' | 'oscuro';
export const MODOS_TEMA: readonly ModoTema[] = ['auto', 'claro', 'oscuro'];

export type TamanoTexto = 'normal' | 'grande' | 'muyGrande';
export const TAMANOS_TEXTO: readonly TamanoTexto[] = ['normal', 'grande', 'muyGrande'];
const FACTORES: Record<TamanoTexto, number> = { normal: 1, grande: 1.15, muyGrande: 1.3 };

export interface AjustesAcc { tema: ModoTema; texto: TamanoTexto }
export const AJUSTES_POR_DEFECTO: AjustesAcc = { tema: 'auto', texto: 'normal' };

export const factorTexto = (t: TamanoTexto): number => FACTORES[t] ?? 1;

/** Decide si se pinta en oscuro: «auto» sigue al sistema. */
export function esOscuro(modo: ModoTema, sistemaOscuro: boolean): boolean {
  return modo === 'auto' ? sistemaOscuro : modo === 'oscuro';
}

/** Lee ajustes guardados; cualquier valor raro vuelve al de por defecto. */
export function leerAjustes(raw: unknown): AjustesAcc {
  let o: unknown = raw;
  if (typeof raw === 'string') { try { o = JSON.parse(raw); } catch { o = null; } }
  const r = (o && typeof o === 'object' ? o : {}) as Record<string, unknown>;
  return {
    tema: (MODOS_TEMA as readonly unknown[]).includes(r.tema) ? (r.tema as ModoTema) : AJUSTES_POR_DEFECTO.tema,
    texto: (TAMANOS_TEXTO as readonly unknown[]).includes(r.texto) ? (r.texto as TamanoTexto) : AJUSTES_POR_DEFECTO.texto,
  };
}

/** Escala un tamaño de letra (y su interlineado) y lo redondea a medio punto. */
export const escalar = (n: number, factor: number): number => Math.round(n * factor * 2) / 2;

/** Escala fontSize y lineHeight de un estilo; el resto queda igual. Si el factor es 1 devuelve el mismo objeto. */
export function escalarEstilo<T extends object>(estilo: T, factor: number): T {
  if (factor === 1) return estilo;
  const e = estilo as Record<string, unknown>;
  const out: Record<string, unknown> = { ...e };
  if (typeof e.fontSize === 'number') out.fontSize = escalar(e.fontSize, factor);
  if (typeof e.lineHeight === 'number') out.lineHeight = escalar(e.lineHeight, factor);
  return out as T;
}

/** Luminancia relativa WCAG de un color «#RRGGBB». */
export function luminancia(hex: string): number {
  const n = parseInt(hex.replace('#', ''), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

/** Ratio de contraste WCAG entre dos colores (de 1 a 21). AA pide 4.5 para texto normal. */
export function contraste(a: string, b: string): number {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}
