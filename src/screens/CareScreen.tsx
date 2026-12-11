import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Chip } from '../components/ui';
import { useStyles } from '../theme';
import CalculatorScreen from './CalculatorScreen';
import CyclingScreen from './CyclingScreen';
import DiagnosisScreen from './DiagnosisScreen';
import RemindersScreen from './RemindersScreen';
import type { TankState } from './tankState';

type Sub = 'avisos' | 'calculadora' | 'diagnostico' | 'ciclado';
const SUBS: { id: Sub; label: string }[] = [
  { id: 'avisos', label: '🔔 Avisos' },
  { id: 'calculadora', label: '🧮 Calculadora' },
  { id: 'diagnostico', label: '🩺 Diagnóstico' },
  { id: 'ciclado', label: '🌱 Ciclado' },
];

/** Pestaña «Cuidados»: agrupa recordatorios, calculadora, diagnóstico y guía de ciclado. */
export default function CareScreen({ tank, goTo }: { tank: TankState; goTo: (t: 'diario') => void }) {
  const [sub, setSub] = useState<Sub>('avisos');
  const s = useStyles(() => ({
    container: { padding: 16, paddingBottom: 28, maxWidth: 720, width: '100%', alignSelf: 'center' },
    chips: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
  }));
  return (
    <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
      <View style={s.chips}>
        {SUBS.map((x) => <Chip key={x.id} label={x.label} selected={sub === x.id} onPress={() => setSub(x.id)} />)}
      </View>
      {sub === 'avisos' && <RemindersScreen tank={tank} />}
      {sub === 'calculadora' && <CalculatorScreen tank={tank} />}
      {sub === 'diagnostico' && <DiagnosisScreen />}
      {sub === 'ciclado' && <CyclingScreen tank={tank} goTo={goTo} />}
    </ScrollView>
  );
}
