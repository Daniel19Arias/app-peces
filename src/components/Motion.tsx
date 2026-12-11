import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable } from 'react-native';
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

/** Aparece suavemente subiendo desde abajo, como una burbuja que llega a la superficie. */
export function FadeIn({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 380, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [v, delay]);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

/** Se encoge un poco al pulsar y vuelve con un rebote suave. */
export function Squish({ children, onPress, style, ...rest }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; accessibilityRole?: 'button' | 'tab'; accessibilityLabel?: string; accessibilityState?: { selected: boolean } }) {
  const v = useRef(new Animated.Value(1)).current;
  const to = (n: number) => Animated.spring(v, { toValue: n, useNativeDriver: true, speed: 40, bounciness: 10 }).start();
  return (
    <Pressable onPress={onPress} onPressIn={() => to(0.93)} onPressOut={() => to(1)} {...rest}>
      <Animated.View style={[style, { transform: [{ scale: v }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Rebota al activarse (pestaña seleccionada). */
export function Pop({ active, children, style }: { active: boolean; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(active ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: active ? 1 : 0, useNativeDriver: true, bounciness: 14, speed: 14 }).start();
  }, [active, v]);
  return (
    <Animated.View style={[style, { transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] }) }, { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -3] }) }] }]}>
      {children}
    </Animated.View>
  );
}
