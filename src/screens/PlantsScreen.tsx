import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { PLANTS, plantFit } from '..';
import type { Luz } from '../types';
import IdentifyPlantModal from './IdentifyPlantModal';
import { PlantCard } from './PlantCard';
import { Button, Chip, SearchBar } from '../components/ui';
import { useStyles } from '../theme';
import type { TankState } from './tankState';
import { T, nombreEn, useI18n } from '../i18n';

const LUZ = { baja: T('Luz baja'), media: T('Luz media'), alta: T('Luz alta') } as const;
const normaliza = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export default function PlantsScreen({ tank }: { tank: TankState }) {
  const { tx } = useI18n();
  const [q, setQ] = useState('');
  const [luz, setLuz] = useState<Luz | 'todas'>('todas');
  const [foto, setFoto] = useState(false);
  const [soloAptas, setSoloAptas] = useState(true);
  const s = useStyles((t) => ({
    note: { color: t.muted, fontSize: 13, marginBottom: 10 },
    row: { flexDirection: 'row', flexWrap: 'wrap' },
    empty: { color: t.muted, textAlign: 'center', marginTop: 30 },
  }));

  const lista = useMemo(() => {
    const nq = normaliza(q.trim());
    return PLANTS.filter(
      (p) =>
        (luz === 'todas' || p.luz === luz) &&
        (!soloAptas || plantFit(tank.tank.agua, p) !== 'no-apta') &&
        (!nq || normaliza(`${p.nombreComun} ${nombreEn(p.id) ?? ''} ${p.nombreCientifico}`).includes(nq)),
    );
  }, [q, luz, soloAptas, tank.tank.agua]);

  if (tank.tipo === 'marina') {
    return (
      <View style={{ padding: 24 }}>
        <Text style={s.note}>{tx('🌊 Las plantas de esta lista son de agua dulce. Tu acuario es marino; las algas y corales aún no están en la app.')}</Text>
      </View>
    );
  }

  return (
    <>
    <IdentifyPlantModal visible={foto} onClose={() => setFoto(false)} tank={tank} />
    <FlatList
      data={lista}
      keyExtractor={(x) => x.id}
      contentContainerStyle={{ padding: 16, paddingBottom: 24, maxWidth: 720, width: '100%', alignSelf: 'center' }}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View>
          <View style={{ marginBottom: 10 }}><Button label={tx('📷 Identificar una planta por foto')} onPress={() => setFoto(true)} /></View>
          <SearchBar value={q} onChangeText={setQ} placeholder={tx('Buscar entre {n} plantas…', { n: PLANTS.length })} />
          <Text style={s.note}>{tx('Se comparan con el agua de tu acuario ({temperatura} °C, pH {ph}, GH {gh}).', { temperatura: tank.temperatura, ph: tank.ph.toFixed(1), gh: tank.gh })}</Text>
          <View style={s.row}>
            <Chip label={soloAptas ? tx('✔ Solo las que encajan') : tx('Mostrar todas')} selected={soloAptas} onPress={() => setSoloAptas((v) => !v)} />
            {(['todas', 'baja', 'media', 'alta'] as const).map((l) => (
              <Chip key={l} label={l === 'todas' ? tx('Cualquier luz') : tx(LUZ[l])} selected={luz === l} onPress={() => setLuz(l)} />
            ))}
          </View>
          <Text style={[s.note, { marginTop: 4 }]}>{lista.length} plantas</Text>
        </View>
      }
      renderItem={({ item }) => <PlantCard p={item} tank={tank} />}
      ListEmptyComponent={<Text style={s.empty}>{tx('Ninguna planta encaja con esa agua. Prueba «Mostrar todas».')}</Text>}
    />
    </>
  );
}
