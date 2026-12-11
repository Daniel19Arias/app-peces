import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Chip } from '../components/ui';
import { useStyles } from '../theme';
import AchievementsScreen from './AchievementsScreen';
import CalculatorScreen from './CalculatorScreen';
import CalendarScreen from './CalendarScreen';
import EquipmentCalculators from './EquipmentCalculators';
import ShoppingScreen from './ShoppingScreen';
import CyclingScreen from './CyclingScreen';
import DiagnosisScreen from './DiagnosisScreen';
import RemindersScreen from './RemindersScreen';
import type { TankState } from './tankState';

type Sub = 'avisos' | 'calendario' | 'compra' | 'logros' | 'calculadora' | 'diagnostico' | 'ciclado';
const SUBS: { id: Sub; label: string }[] = [
  { id: 'avisos', label: '🔔 Avisos' },
  { id: 'calendario', label: '📅 Calendario' },
  { id: 'calculadora', label: '🧮 Calculadora' },
  { id: 'diagnostico', label: '🩺 Diagnóstico' },
  { id: 'ciclado', label: '🌱 Ciclado' },
  { id: 'compra', label: '🛒 Compra' },
  { id: 'logros', label: '🏅 Logros' },
];

/** Pestaña «Cuidados»: agrupa recordatorios, calendario, calculadoras, compras, logros, diagnóstico y guía de ciclado. */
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
      {sub === 'calendario' && <CalendarScreen tank={tank} />}
      {sub === 'calculadora' && <><CalculatorScreen tank={tank} /><EquipmentCalculators tank={tank} /></>}
      {sub === 'compra' && <ShoppingScreen tank={tank} />}
      {sub === 'logros' && <AchievementsScreen tank={tank} />}
      {sub === 'diagnostico' && <DiagnosisScreen />}
      {sub === 'ciclado' && <CyclingScreen tank={tank} goTo={goTo} />}
    </ScrollView>
  );
}
