import { useMemo, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { SPECIES } from '..';
import type { Species, Temperament } from '../types';
import { Chip, SearchBar, Segmented } from '../components/ui';
import { useStyles } from '../theme';
import type { TankState } from './tankState';
import { SpeciesCard } from './SpeciesCard';
import IdentifyModal from './IdentifyModal';
import { Button } from '../components/ui';

type FiltroAgua = 'dulce' | 'marina' | 'todas';

const normaliza = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export default function SpeciesScreen({ tank }: { tank: TankState }) {
  const [q, setQ] = useState('');
  const [agua, setAgua] = useState<FiltroAgua>(tank.tipo);
  const [temp, setTemp] = useState<Temperament | 'todos'>('todos');
  const [foto, setFoto] = useState(false);
  const s = useStyles((t) => ({
    head: { paddingBottom: 4 },
    count: { color: t.muted, fontSize: 13, marginBottom: 8, marginTop: 2 },
    row: { flexDirection: 'row', flexWrap: 'wrap' },
    empty: { color: t.muted, textAlign: 'center', marginTop: 30 },
  }));

  const lista: Species[] = useMemo(() => {
    const nq = normaliza(q.trim());
    return SPECIES.filter(
      (sp) =>
        (agua === 'todas' || (sp.agua ?? 'dulce') === agua) &&
        (temp === 'todos' || sp.temperamento === temp) &&
        (!nq || normaliza(`${sp.nombreComun} ${sp.nombreCientifico}`).includes(nq)),
    ).sort((a, b) => a.nombreComun.localeCompare(b.nombreComun, 'es'));
  }, [q, agua, temp]);

  const usados = new Set(tank.peces.map((p) => p.speciesId));

  return (
    <>
    <IdentifyModal visible={foto} onClose={() => setFoto(false)} tank={tank} />
    <FlatList
      data={lista}
      keyExtractor={(x) => x.id}
      contentContainerStyle={{ padding: 16, paddingBottom: 24, maxWidth: 720, width: '100%', alignSelf: 'center' }}
      keyboardShouldPersistTaps="handled"
      initialNumToRender={12}
      ListHeaderComponent={
        <View style={s.head}>
          <View style={{ marginBottom: 10 }}><Button label="📷 Identificar un pez por foto" onPress={() => setFoto(true)} /></View>
          <SearchBar value={q} onChangeText={setQ} placeholder={`Buscar entre ${SPECIES.length} especies…`} />
          <Segmented<FiltroAgua>
            value={agua}
            onChange={setAgua}
            options={[{ value: 'dulce', label: '💧 Dulce' }, { value: 'marina', label: '🌊 Marino' }, { value: 'todas', label: 'Todas' }]}
          />
          <View style={[s.row, { marginTop: 10 }]}>
            {([['todos', 'Todos'], ['pacifico', 'Pacíficos'], ['semiagresivo', 'Semiagresivos'], ['agresivo', 'Agresivos']] as const).map(([v, l]) => (
              <Chip key={v} label={l} selected={temp === v} onPress={() => setTemp(v)} />
            ))}
          </View>
          <Text style={s.count}>{lista.length} resultados</Text>
        </View>
      }
      renderItem={({ item }) => <SpeciesCard sp={item} added={usados.has(item.id)} onAdd={() => tank.anadir(item)} tank={tank} />}
      ListEmptyComponent={<Text style={s.empty}>Sin resultados. Prueba con otro nombre.</Text>}
    />
    </>
  );
}
