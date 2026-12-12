import { createContext, useContext, useMemo } from 'react';
import { escalarEstilo } from './logic/accesibilidad';
import { StyleSheet } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import type { ReactNode } from 'react';

import { DARK, LIGHT } from './paletas';
import type { Palette } from './paletas';
export { DARK, LIGHT } from './paletas';
export type { Palette } from './paletas';

const ThemeContext = createContext<Palette>(LIGHT);
const FontScaleContext = createContext<number>(1);

/** `fontScale` agranda los textos de toda la app (ajuste de accesibilidad; 1 = normal). */
export function ThemeProvider({ dark, fontScale = 1, children }: { dark: boolean; fontScale?: number; children: ReactNode }) {
  return (
    <ThemeContext.Provider value={dark ? DARK : LIGHT}>
      <FontScaleContext.Provider value={fontScale}>{children}</FontScaleContext.Provider>
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
export const useFontScale = () => useContext(FontScaleContext);

/** Crea estilos que dependen del tema y los recalcula solo cuando cambia el tema o el tamaño de letra. */
export function useStyles<T extends Record<string, ViewStyle | TextStyle>>(factory: (t: Palette) => T): T {
  const t = useTheme();
  const k = useFontScale();
  return useMemo(() => {
    const base = factory(t);
    if (k === 1) return StyleSheet.create(base);
    const scaled: Record<string, ViewStyle | TextStyle> = {};
    for (const n of Object.keys(base)) scaled[n] = escalarEstilo(base[n], k);
    return StyleSheet.create(scaled) as T;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t, k]);
}
