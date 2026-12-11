import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

function loop(v: Animated.Value, duration: number, delay = 0) {
  v.setValue(0);
  const a = Animated.loop(Animated.sequence([
    Animated.delay(delay),
    Animated.timing(v, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true }),
  ]));
  a.start();
  return a;
}

function Bubble({ left, size, duration, delay, rise }: { left: number; size: number; duration: number; delay: number; rise: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { const a = loop(v, duration, delay); return () => a.stop(); }, [v, duration, delay]);
  return (
    <Animated.View
      style={{
        position: 'absolute', bottom: -size, left: `${left}%`, width: size, height: size, borderRadius: size / 2,
        borderWidth: 1.2, borderColor: 'rgba(255,255,255,0.55)', backgroundColor: 'rgba(255,255,255,0.12)',
        opacity: v.interpolate({ inputRange: [0, 0.1, 0.8, 1], outputRange: [0, 0.9, 0.7, 0] }),
        transform: [
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -rise] }) },
          { translateX: v.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, 6, 0, -6, 0] }) },
        ],
      }}
    />
  );
}

function SwimmingFish({ emoji, top, size, duration, delay, width, toRight }: { emoji: string; top: number; size: number; duration: number; delay: number; width: number; toRight: boolean }) {
  const x = useRef(new Animated.Value(0)).current;
  const bob = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = loop(x, duration, delay);
    const b = Animated.loop(Animated.sequence([
      Animated.timing(bob, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(bob, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    b.start();
    return () => { a.stop(); b.stop(); };
  }, [x, bob, duration, delay]);
  const from = toRight ? -size * 1.5 : width + size;
  const to = toRight ? width + size : -size * 1.5;
  return (
    <Animated.Text
      style={{
        position: 'absolute', top, fontSize: size, opacity: 0.9,
        transform: [
          { translateX: x.interpolate({ inputRange: [0, 1], outputRange: [from, to] }) },
          { translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [-4, 4] }) },
          { scaleX: toRight ? -1 : 1 }, // el emoji mira a la izquierda
        ],
      }}
    >
      {emoji}
    </Animated.Text>
  );
}

/** Capa decorativa para la cabecera: burbujas que suben y peces que nadan. No intercepta toques. */
export function AquariumBackdrop({ height = 110 }: { height?: number }) {
  const [width, setWidth] = useState(360);
  const bubbles = useMemo(
    () => Array.from({ length: 9 }, (_, i) => ({
      left: 4 + ((i * 37) % 92), size: 6 + ((i * 5) % 11), duration: 4200 + ((i * 713) % 3800), delay: (i * 530) % 3500, rise: height + 20,
    })),
    [height],
  );
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {bubbles.map((b, i) => <Bubble key={i} {...b} />)}
      <SwimmingFish emoji="🐟" top={10} size={22} duration={14000} delay={0} width={width} toRight />
      <SwimmingFish emoji="🐠" top={height - 46} size={26} duration={19000} delay={4000} width={width} toRight={false} />
      <SwimmingFish emoji="🐡" top={height / 2 - 10} size={18} duration={24000} delay={9000} width={width} toRight />
    </View>
  );
}
