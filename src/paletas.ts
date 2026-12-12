/** Paletas de color (sin React, para poder comprobar su contraste en los tests). */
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
  primary: '#0B7285', onPrimary: '#FFFFFF', primarySoft: '#D5F0F4',
  header: '#064B5E', onHeader: '#FFFFFF',
  text: '#0B2E3A', muted: '#4A6A76', accent: '#FF8A5B',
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
