import type { ReactNode } from 'react';
import { Platform, StatusBar, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { systemInsets } from '../logic/insets';

/** Márgenes de sistema fiables en Android edge-to-edge (también dentro de Modal y en Expo Go). */
export function useSystemInsets(gapBottom: number | null = null) {
  const i = useSafeAreaInsets();
  return systemInsets({
    android: Platform.OS === 'android', insetTop: i.top, insetBottom: i.bottom,
    statusBarHeight: StatusBar.currentHeight ?? 0, gapBottom,
  });
}

/** Sustituto de SafeAreaView para pantallas completas y modales: respeta arriba y abajo. */
export function SafeAreaView({ style, children }: { style?: StyleProp<ViewStyle>; children?: ReactNode; edges?: string[] }) {
  const { top, bottom } = useSystemInsets();
  return <View style={[style, { paddingTop: top, paddingBottom: bottom }]}>{children}</View>;
}
