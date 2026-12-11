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
import { useI18n } from '../i18n';
import type { TankState } from './tankState';

type Sub = 'avisos' | 'calendario' | 'calculadora' | 'diagnostico' | 'ciclado' | 'compra' | 'logros';
const SUBS: Sub[] = ['avisos', 'calendario', 'calculadora', 'diagnostico', 'ciclado', 'compra', 'logros'];

/** Pestaña «Cuidados»: agrupa recordatorios, calendario, calculadoras, compras, logros, diagnóstico y guía de ciclado. */
export default function CareScreen({ tank, goTo }: { tank: TankState; goTo: (t: 'diario') => void }) {
  const { t } = useI18n();
  const [sub, setSub] = useState<Sub>('avisos');
  const s = useStyles(() => ({
    container: { padding: 16, paddingBottom: 28, maxWidth: 720, width: '100%', alignSelf: 'center' },
    chips: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
  }));
  return (
    <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
      <View style={s.chips}>
        {SUBS.map((x) => <Chip key={x} label={t(`care.${x}`)} selected={sub === x} onPress={() => setSub(x)} />)}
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
