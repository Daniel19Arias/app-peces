import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text } from 'react-native';
import { AquariumBackdrop } from './Aquarium';

export const SPLASH_MS = 1800;

/** Intro: el pez aparece con un rebote entre burbujas, el nombre sube y todo se desvanece. Dura < 2 s. */
export function Splash({ onDone }: { onDone: () => void }) {
  const fish = useRef(new Animated.Value(0)).current;
  const title = useRef(new Animated.Value(0)).current;
  const out = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const a = Animated.sequence([
      Animated.parallel([
        Animated.spring(fish, { toValue: 1, bounciness: 14, speed: 9, useNativeDriver: true }),
        Animated.timing(title, { toValue: 1, duration: 600, delay: 250, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]),
      Animated.delay(450),
      Animated.timing(out, { toValue: 0, duration: 350, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]);
    a.start(({ finished }) => { if (finished) onDone(); });
    const seguro = setTimeout(onDone, SPLASH_MS + 600);
    return () => { a.stop(); clearTimeout(seguro); };
  }, [fish, title, out, onDone]);

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, s.root, { opacity: out }]}>
      <AquariumBackdrop />
      <Animated.Text style={[s.fish, { opacity: fish, transform: [{ scale: fish.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }, { translateX: fish.interpolate({ inputRange: [0, 1], outputRange: [-60, 0] }) }] }]}>🐠</Animated.Text>
      <Animated.View style={{ opacity: title, transform: [{ translateY: title.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
        <Text style={s.title}>Peces</Text>
      </Animated.View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  root: { backgroundColor: '#064B5E', alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  fish: { fontSize: 84 },
  title: { color: '#FFFFFF', fontSize: 34, fontWeight: '900', letterSpacing: -0.5, marginTop: 8 },
});
