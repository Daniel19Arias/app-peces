import { useRef, useState } from 'react';
import { Animated, Easing, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { TipoAgua } from '../types';
import { useStyles } from '../theme';
import { Button, Chip } from './ui';
import { FadeIn, Pop } from './Motion';
import { toque } from '../haptics';
import { T, useI18n } from '../i18n';

const PASOS = [
  { icono: '🐠', titulo: T('¿Pueden vivir juntos?'), texto: T('Elige tus peces y te digo con un semáforo si son compatibles, y qué hacer si no lo son.') },
  { icono: '🧰', titulo: T('Cuida tu acuario'), texto: T('Apunta el agua en el diario, mira las gráficas y recibe avisos para el cambio de agua, el filtro y la comida.') },
  { icono: '📷', titulo: T('Identifica con una foto'), texto: T('Haz una foto a un pez o una planta y te ayudo a saber cuál es.') },
] as const;

/** Bienvenida de primer uso: 3 pasos y elección del tipo de agua. Se puede saltar. */
export function Onboarding({ tipo, setTipo, onDone }: { tipo: TipoAgua; setTipo: (t: TipoAgua) => void; onDone: () => void }) {
  const { tx } = useI18n();
  const [paso, setPaso] = useState(0);
  const out = useRef(new Animated.Value(1)).current;
  const ultimo = paso === PASOS.length;
  const s = useStyles((t) => ({
    root: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: t.bg, zIndex: 9 },
    top: { alignItems: 'flex-end', padding: 16 },
    skip: { color: t.muted, fontWeight: '700', fontSize: 15 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
    icon: { fontSize: 88 },
    title: { color: t.text, fontSize: 26, fontWeight: '900', textAlign: 'center', marginTop: 16 },
    text: { color: t.muted, fontSize: 16, lineHeight: 23, textAlign: 'center', marginTop: 10, maxWidth: 420 },
    chips: { flexDirection: 'row', marginTop: 18 },
    foot: { padding: 24, maxWidth: 420, width: '100%', alignSelf: 'center' },
    dots: { flexDirection: 'row', justifyContent: 'center', marginBottom: 16 },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: t.border, marginHorizontal: 4 },
    dotOn: { backgroundColor: t.primary, width: 22 },
  }));

  const terminar = () => {
    Animated.timing(out, { toValue: 0, duration: 250, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(onDone);
  };
  const siguiente = () => { toque(); if (ultimo) terminar(); else setPaso(paso + 1); };
  const p = PASOS[paso];

  return (
    <Animated.View style={[s.root, { opacity: out }]}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={s.top}>
          {!ultimo && <Pressable accessibilityRole="button" onPress={terminar}><Text style={s.skip}>{tx('Saltar')}</Text></Pressable>}
        </View>
        <FadeIn key={paso} style={s.center}>
          {p ? (
            <>
              <Pop active><Text style={s.icon}>{p.icono}</Text></Pop>
              <Text style={s.title}>{tx(p.titulo)}</Text>
              <Text style={s.text}>{tx(p.texto)}</Text>
            </>
          ) : (
            <>
              <Pop active><Text style={s.icon}>🫧</Text></Pop>
              <Text style={s.title}>{tx('¿Qué acuario tienes?')}</Text>
              <Text style={s.text}>{tx('Podrás cambiarlo cuando quieras desde «Mi acuario».')}</Text>
              <View style={s.chips}>
                <Chip label={tx('🌿 Agua dulce')} selected={tipo === 'dulce'} onPress={() => setTipo('dulce')} />
                <Chip label={tx('🌊 Marino')} selected={tipo === 'marina'} onPress={() => setTipo('marina')} />
              </View>
            </>
          )}
        </FadeIn>
        <View style={s.foot}>
          <View style={s.dots}>
            {[...PASOS, 0].map((_, i) => <View key={i} style={[s.dot, i === paso && s.dotOn]} />)}
          </View>
          <Button label={ultimo ? tx('¡Empezar!') : tx('Siguiente')} onPress={siguiente} />
        </View>
      </SafeAreaView>
    </Animated.View>
  );
}
