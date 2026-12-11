import { createContext, useContext, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import type { ReactNode } from 'react';

export interface Palette {
  dark: boolean;
  bg: string; surface: string; surfaceAlt: string; border: string;
  primary: string; onPrimary: string; primarySoft: string;
  header: string; onHeader: string;
  text: string; muted: string; accent: string;
  ok: { bg: string; fg: string; icon: string };
  aviso: { bg: string; fg: string; icon: string };
  incompatible: { bg: string; fg: string; icon: string };
  shadow: string;
}

export const LIGHT: Palette = {
  dark: false,
  bg: '#E9F5F7', surface: '#FFFFFF', surfaceAlt: '#F0F8FA', border: '#D2E6EB',
  primary: '#0E8FA3', onPrimary: '#FFFFFF', primarySoft: '#D5F0F4',
  header: '#064B5E', onHeader: '#FFFFFF',
  text: '#0B2E3A', muted: '#5A7A86', accent: '#FF8A5B',
  ok: { bg: '#DDF5E7', fg: '#14683A', icon: '✅' },
  aviso: { bg: '#FFF1CF', fg: '#85570A', icon: '⚠️' },
  incompatible: { bg: '#FDE0E0', fg: '#9B1C1C', icon: '⛔' },
  shadow: '#0A4A5C',
};

export const DARK: Palette = {
  dark: true,
  bg: '#061A22', surface: '#0E2B36', surfaceAlt: '#133846', border: '#1E4756',
  primary: '#3CC6D8', onPrimary: '#04222A', primarySoft: '#14424F',
  header: '#0A3646', onHeader: '#E8F8FA',
  text: '#E4F4F7', muted: '#93B3BE', accent: '#FF9E75',
  ok: { bg: '#123C28', fg: '#7BE0A4', icon: '✅' },
  aviso: { bg: '#43350E', fg: '#F5CE6B', icon: '⚠️' },
  incompatible: { bg: '#4A1B1B', fg: '#FF9C9C', icon: '⛔' },
  shadow: '#000000',
};

const ThemeContext = createContext<Palette>(LIGHT);

export function ThemeProvider({ dark, children }: { dark: boolean; children: ReactNode }) {
  return <ThemeContext.Provider value={dark ? DARK : LIGHT}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

/** Crea estilos que dependen del tema y los recalcula solo cuando cambia. */
export function useStyles<T extends Record<string, ViewStyle | TextStyle>>(factory: (t: Palette) => T): T {
  const t = useTheme();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => StyleSheet.create(factory(t)), [t]);
}
