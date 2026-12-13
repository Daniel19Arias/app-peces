import type { ComponentRef } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, Text, View, useColorScheme, useWindowDimensions } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useSystemInsets } from './src/components/SafeView';
import { StatusBar } from 'expo-status-bar';
import { ThemeProvider, useStyles } from './src/theme';
import { AquariumBackdrop } from './src/components/Aquarium';
import { FadeIn, Pop, Squish } from './src/components/Motion';
import PlantsScreen from './src/screens/PlantsScreen';
import SpeciesScreen from './src/screens/SpeciesScreen';
import DiaryScreen from './src/screens/DiaryScreen';
import CareScreen from './src/screens/CareScreen';
import TankScreen from './src/screens/TankScreen';
import { useTankState } from './src/screens/tankState';
import { Splash } from './src/components/Splash';
import { Onboarding } from './src/components/Onboarding';
import { marcarOnboardingVisto, onboardingVisto } from './src/storage';
import { autoActualizar, cargarUpdates } from './src/updates';
import { toque } from './src/haptics';
import { I18nProvider, useI18n } from './src/i18n';
import AyudaScreen from './src/screens/AyudaScreen';
import { cargarAjustesAcc, guardarAjustesAcc } from './src/storage';
import { AJUSTES_POR_DEFECTO, esOscuro, factorTexto, type AjustesAcc } from './src/logic/accesibilidad';

type Tab = 'acuario' | 'peces' | 'plantas' | 'cuidados' | 'diario';
const TABS = [
  { id: 'acuario', icon: '🫧' },
  { id: 'peces', icon: '🐠' },
  { id: 'plantas', icon: '🌿' },
  { id: 'cuidados', icon: '🧰' },
  { id: 'diario', icon: '📈' },
] as const;

function Shell({ dark, toggleDark, ajustes, setAjustes }: { dark: boolean; toggleDark: () => void; ajustes: AjustesAcc; setAjustes: (a: AjustesAcc) => void }) {
  const [tab, setTab] = useState<Tab>('acuario');
  const { t: tr, tx, lang, setLang } = useI18n();
  // Android edge-to-edge: la app se dibuja bajo las barras del sistema y en Expo Go los insets pueden llegar a 0.
  // Medimos el hueco real bajo el contenido y combinamos con insets + StatusBar.currentHeight (ver logic/insets).
  const { height: screenH } = useWindowDimensions();
  const [gap, setGap] = useState<number | null>(null);
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const medir = useCallback(() => {
    rootRef.current?.measureInWindow((_x, y, _w, h) => setGap(Math.max(0, Math.round(screenH - (y + h)))));
  }, [screenH]);
  const { top: topInset, bottom: bottomInset } = useSystemInsets(gap);
  const tank = useTankState();
  const [bienvenida, setBienvenida] = useState(false);
  const [ayuda, setAyuda] = useState(false);
  useEffect(() => { onboardingVisto().then((v) => { if (!v) setBienvenida(true); }); }, []);
  const cerrarBienvenida = useCallback(() => { setBienvenida(false); marcarOnboardingVisto(); }, []);
  const s = useStyles((t) => ({
    safe: { flex: 1, backgroundColor: t.header, paddingTop: topInset },
    root: { flex: 1, backgroundColor: t.bg },
    body: { flex: 1, backgroundColor: t.bg },
    header: { backgroundColor: t.header, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 18, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', columnGap: 8 },
    actions: { flexDirection: 'row', alignItems: 'center', columnGap: 8, flexShrink: 0, zIndex: 2, elevation: 2 },
    title: { color: t.onHeader, fontSize: 28, fontWeight: '900', letterSpacing: -0.5 },
    sub: { color: t.onHeader, opacity: 0.75, fontSize: 13.5, marginTop: 2 },
    mode: { width: 40, height: 40, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
    bar: { flexDirection: 'row', backgroundColor: t.surface, borderTopWidth: 1, borderTopColor: t.border, paddingTop: 8, paddingBottom: 10 + bottomInset },
    tab: { alignItems: 'center', paddingVertical: 4 },
    pill: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 14 },
    pillOn: { backgroundColor: t.primarySoft },
    tabLabel: { fontSize: 12, fontWeight: '700', color: t.muted, marginTop: 2 },
    tabLabelOn: { color: t.primary },
  }));

  return (
    <View ref={rootRef} onLayout={medir} style={s.safe}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'android' ? 'padding' : undefined}>
      <View style={s.header}>
        <AquariumBackdrop />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text accessibilityRole="header" style={s.title}>Peces 🐠</Text>
          <Text style={s.sub}>{tr('header.sub')}</Text>
        </View>
        <View style={s.actions}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('lang.toggle')} style={s.mode} onPress={() => setLang(lang === 'es' ? 'en' : 'es')}>
          <Text style={{ fontSize: 13, fontWeight: '900', color: '#fff' }}>{lang === 'es' ? 'EN' : 'ES'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={tx('Abrir ajustes y ayuda')} style={s.mode} onPress={() => setAyuda(true)}>
          <Text style={{ fontSize: 17, fontWeight: '900', color: '#fff' }}>?</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('theme.toggle')} style={s.mode} onPress={toggleDark}>
          <Text style={{ fontSize: 19 }}>{dark ? '☀️' : '🌙'}</Text>
        </Pressable>
        </View>
      </View>
      <View style={s.body}>
        <FadeIn key={tab} style={{ flex: 1 }}>
          {tab === 'acuario' && <TankScreen tank={tank} goTo={setTab} />}
          {tab === 'peces' && <SpeciesScreen tank={tank} />}
          {tab === 'plantas' && <PlantsScreen tank={tank} />}
          {tab === 'cuidados' && <CareScreen tank={tank} goTo={setTab} />}
          {tab === 'diario' && <DiaryScreen tank={tank} />}
        </FadeIn>
      </View>
      <View style={s.bar}>
        {TABS.map((x) => (
          <View key={x.id} style={{ flex: 1 }}>
            <Squish style={s.tab} onPress={() => { if (tab !== x.id) toque(); setTab(x.id); }} accessibilityRole="tab" accessibilityLabel={tr(`tab.${x.id}`)} accessibilityState={{ selected: tab === x.id }}>
              <Pop active={tab === x.id} style={[s.pill, tab === x.id && s.pillOn]}><Text style={{ fontSize: 22 }}>{x.icon}</Text></Pop>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[s.tabLabel, tab === x.id && s.tabLabelOn]}>{tr(`tab.${x.id}`)}</Text>
            </Squish>
          </View>
        ))}
      </View>
      </KeyboardAvoidingView>
      {ayuda && <AyudaScreen ajustes={ajustes} onChange={setAjustes} actual={tab} onClose={() => setAyuda(false)} onVerBienvenida={() => { setAyuda(false); setBienvenida(true); }} />}
      {bienvenida && <Onboarding tipo={tank.tipo} setTipo={tank.setTipo} onDone={cerrarBienvenida} />}
    </View>
  );
}

export default function App() {
  const sistema = useColorScheme() === 'dark';
  const [ajustes, setAjustesState] = useState<AjustesAcc>(AJUSTES_POR_DEFECTO);
  const dark = esOscuro(ajustes.tema, sistema);
  const [intro, setIntro] = useState(true);
  const fin = useCallback(() => setIntro(false), []);
  useEffect(() => { cargarAjustesAcc().then(setAjustesState); }, []);
  const setAjustes = useCallback((a: AjustesAcc) => { setAjustesState(a); guardarAjustesAcc(a); }, []);
  // Al abrir: busca una actualización y, si la hay, la aplica sola (en silencio si falla).
  useEffect(() => { autoActualizar(cargarUpdates()); }, []);
  return (
    <SafeAreaProvider>
    <I18nProvider>
      <ThemeProvider dark={dark} fontScale={factorTexto(ajustes.texto)}>
        <Shell dark={dark} toggleDark={() => setAjustes({ ...ajustes, tema: dark ? 'claro' : 'oscuro' })} ajustes={ajustes} setAjustes={setAjustes} />
        {intro && <Splash onDone={fin} />}
      </ThemeProvider>
    </I18nProvider>
    </SafeAreaProvider>
  );
}
