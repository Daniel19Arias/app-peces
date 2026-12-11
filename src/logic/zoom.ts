/** Matemática pura del zoom con pellizco del visor de imágenes. */
export const ZOOM_MIN = 1;
export const ZOOM_MAX = 4;

export const limitaZoom = (z: number): number => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Number.isFinite(z) ? z : ZOOM_MIN));

/** Distancia entre dos dedos. */
export const distancia = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y);

/** Zoom nuevo = zoom al empezar el gesto × (distancia actual / distancia inicial), limitado. */
export function zoomPellizco(zoomInicial: number, distInicial: number, distActual: number): number {
  if (!(distInicial > 0)) return limitaZoom(zoomInicial);
  return limitaZoom(zoomInicial * (distActual / distInicial));
}

/** Desplazamiento máximo (en px) para que la imagen ampliada no deje huecos: la mitad del exceso. */
export const maxDesplazamiento = (tamano: number, zoom: number): number => Math.max(0, (tamano * zoom - tamano) / 2);

export const limitaDesplazamiento = (v: number, tamano: number, zoom: number): number => {
  const m = maxDesplazamiento(tamano, zoom);
  return Math.min(m, Math.max(-m, v));
};
