/** Cálculo puro de los márgenes de sistema (barra de estado / navegación) en Android edge-to-edge. */
export const NAV_BAR_FALLBACK = 48; // dp: altura estándar de la navegación por 3 botones

export interface InsetsIn {
  android: boolean;
  insetTop: number;
  insetBottom: number;
  statusBarHeight: number; // StatusBar.currentHeight (0 fuera de Android)
  /** Hueco medido entre el borde inferior del contenido y el de la pantalla; null si aún no se ha medido. */
  gapBottom: number | null;
}

export function systemInsets(i: InsetsIn): { top: number; bottom: number } {
  if (!i.android) return { top: i.insetTop, bottom: i.insetBottom };
  // Expo Go / algunos Samsung devuelven insets 0 aunque la app se dibuje bajo las barras.
  const top = Math.max(i.insetTop, i.statusBarHeight);
  let bottom = i.insetBottom;
  if (bottom <= 0) {
    // Si ya queda un hueco real bajo el contenido, el sistema ya reserva la barra; si no, reservamos.
    bottom = i.gapBottom !== null && i.gapBottom >= 24 ? 0 : NAV_BAR_FALLBACK;
  }
  return { top, bottom };
}
