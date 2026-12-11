import { useCallback, useEffect, useState } from 'react';
import { Pressable, SafeAreaView, Text, View, useColorScheme } from 'react-native';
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

type Tab = 'acuario' | 'peces' | 'plantas' | 'cuidados' | 'diario';
const TABS = [
  { id: 'acuario', icon: '🫧' },
  { id: 'peces', icon: '🐠' },
  { id: 'plantas', icon: '🌿' },
  { id: 'cuidados', icon: '🧰' },
  { id: 'diario', icon: '📈' },
] as const;

function Shell({ dark, toggleDark }: { dark: boolean; toggleDark: () => void }) {
  const [tab, setTab] = useState<Tab>('acuario');
  const { t: tr, lang, setLang } = useI18n();
  const tank = useTankState();
  const [bienvenida, setBienvenida] = useState(false);
  useEffect(() => { onboardingVisto().then((v) => { if (!v) setBienvenida(true); }); }, []);
  const cerrarBienvenida = useCallback(() => { setBienvenida(false); marcarOnboardingVisto(); }, []);
  const s = useStyles((t) => ({
    safe: { flex: 1, backgroundColor: t.header },
    body: { flex: 1, backgroundColor: t.bg },
    header: { backgroundColor: t.header, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 18, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: 'hidden', flexDirection: 'row', alignItems: 'center' },
    title: { color: t.onHeader, fontSize: 28, fontWeight: '900', letterSpacing: -0.5 },
    sub: { color: t.onHeader, opacity: 0.75, fontSize: 13.5, marginTop: 2 },
    mode: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
    bar: { flexDirection: 'row', backgroundColor: t.surface, borderTopWidth: 1, borderTopColor: t.border, paddingTop: 8, paddingBottom: 10 },
    tab: { alignItems: 'center', paddingVertical: 4 },
    pill: { paddingHorizontal: 18, paddingVertical: 4, borderRadius: 14 },
    pillOn: { backgroundColor: t.primarySoft },
    tabLabel: { fontSize: 12, fontWeight: '700', color: t.muted, marginTop: 2 },
    tabLabelOn: { color: t.primary },
  }));

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar style="light" />
      <View style={s.header}>
        <AquariumBackdrop />
        <View style={{ flex: 1 }}>
          <Text style={s.title}>Peces 🐠</Text>
          <Text style={s.sub}>{tr('header.sub')}</Text>
        </View>
        <Pressable accessibilityLabel={tr('lang.toggle')} style={[s.mode, { marginRight: 8 }]} onPress={() => setLang(lang === 'es' ? 'en' : 'es')}>
          <Text style={{ fontSize: 13, fontWeight: '900', color: '#fff' }}>{lang === 'es' ? 'EN' : 'ES'}</Text>
        </Pressable>
        <Pressable accessibilityLabel={tr('theme.toggle')} style={s.mode} onPress={toggleDark}>
          <Text style={{ fontSize: 19 }}>{dark ? '☀️' : '🌙'}</Text>
        </Pressable>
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
            <Squish style={s.tab} onPress={() => { if (tab !== x.id) toque(); setTab(x.id); }} accessibilityRole="tab" accessibilityState={{ selected: tab === x.id }}>
              <Pop active={tab === x.id} style={[s.pill, tab === x.id && s.pillOn]}><Text style={{ fontSize: 22 }}>{x.icon}</Text></Pop>
              <Text style={[s.tabLabel, tab === x.id && s.tabLabelOn]}>{tr(`tab.${x.id}`)}</Text>
            </Squish>
          </View>
        ))}
      </View>
      {bienvenida && <Onboarding tipo={tank.tipo} setTipo={tank.setTipo} onDone={cerrarBienvenida} />}
    </SafeAreaView>
  );
}

export default function App() {
  const system = useColorScheme() === 'dark';
  const [override, setOverride] = useState<boolean | null>(null);
  const dark = override ?? system;
  const [intro, setIntro] = useState(true);
  const fin = useCallback(() => setIntro(false), []);
  // Al abrir: busca una actualización y, si la hay, la aplica sola (en silencio si falla).
  useEffect(() => { autoActualizar(cargarUpdates()); }, []);
  return (
    <I18nProvider>
      <ThemeProvider dark={dark}>
        <Shell dark={dark} toggleDark={() => setOverride(!dark)} />
        {intro && <Splash onDone={fin} />}
      </ThemeProvider>
    </I18nProvider>
  );
}
