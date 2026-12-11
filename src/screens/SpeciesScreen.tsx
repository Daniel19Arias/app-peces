import { useMemo, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { SPECIES } from '..';
import type { Temperament } from '../types';
import { filtraEspecies, type BandaTemp, type FiltroAgua, type Tamano } from '../logic';
import { useI18n } from '../i18n';
import { Chip, SearchBar, Segmented } from '../components/ui';
import { useStyles } from '../theme';
import type { TankState } from './tankState';
import { SpeciesCard } from './SpeciesCard';
import IdentifyModal from './IdentifyModal';
import { Button } from '../components/ui';

export default function SpeciesScreen({ tank }: { tank: TankState }) {
  const [q, setQ] = useState('');
  const [agua, setAgua] = useState<FiltroAgua>(tank.tipo);
  const [temp, setTemp] = useState<Temperament | 'todos'>('todos');
  const [foto, setFoto] = useState(false);
  const [tamano, setTamano] = useState<Tamano | 'todos'>('todos');
  const [banda, setBanda] = useState<BandaTemp | 'todas'>('todas');
  const [soloCompat, setSoloCompat] = useState(false);
  const { t, tx, lang } = useI18n();
  const s = useStyles((p) => ({
    head: { paddingBottom: 4 },
    count: { color: p.muted, fontSize: 13, marginBottom: 8, marginTop: 2 },
    row: { flexDirection: 'row', flexWrap: 'wrap' },
    lbl: { color: p.muted, fontSize: 12.5, fontWeight: '800', marginTop: 10, marginBottom: 2 },
    hint: { color: p.muted, fontSize: 12.5, marginTop: 2 },
    empty: { color: p.muted, textAlign: 'center', marginTop: 30 },
  }));

  const acuario = useMemo(
    () => ({ tipo: tank.tipo, litros: tank.litros, agua: tank.tank.agua, peces: tank.peces, plantas: tank.plantas }),
    [tank.tipo, tank.litros, tank.tank.agua, tank.peces, tank.plantas],
  );
  const lista = useMemo(
    () => filtraEspecies(SPECIES, { q, agua, temperamento: temp, tamano, temperatura: banda, compatibleCon: soloCompat ? acuario : null }),
    [q, agua, temp, tamano, banda, soloCompat, acuario, lang],
  );
  const hayFiltros = temp !== 'todos' || tamano !== 'todos' || banda !== 'todas' || soloCompat;
  const limpia = () => { setTemp('todos'); setTamano('todos'); setBanda('todas'); setSoloCompat(false); };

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
          <View style={{ marginBottom: 10 }}><Button label={t('sp.identify')} onPress={() => setFoto(true)} /></View>
          <SearchBar value={q} onChangeText={setQ} placeholder={t('sp.search', { n: SPECIES.length })} />
          <Segmented<FiltroAgua>
            value={agua}
            onChange={setAgua}
            options={[{ value: 'dulce', label: t('sp.dulce') }, { value: 'marina', label: t('sp.marina') }, { value: 'todas', label: t('sp.todas') }]}
          />
          <Text style={s.lbl}>{t('sp.temperamento')}</Text>
          <View style={s.row}>
            {(['todos', 'pacifico', 'semiagresivo', 'agresivo'] as const).map((v) => (
              <Chip key={v} label={t(`sp.${v}`)} selected={temp === v} onPress={() => setTemp(v)} />
            ))}
          </View>
          <Text style={s.lbl}>{t('sp.tamano')}</Text>
          <View style={s.row}>
            <Chip label={t('sp.todos')} selected={tamano === 'todos'} onPress={() => setTamano('todos')} />
            {(['peque', 'medio', 'grande'] as const).map((v) => <Chip key={v} label={t(`sp.${v}`)} selected={tamano === v} onPress={() => setTamano(v)} />)}
          </View>
          <Text style={s.lbl}>{t('sp.temperatura')}</Text>
          <View style={s.row}>
            <Chip label={t('sp.todas')} selected={banda === 'todas'} onPress={() => setBanda('todas')} />
            {(['fria', 'templada', 'calida'] as const).map((v) => <Chip key={v} label={t(`sp.${v}`)} selected={banda === v} onPress={() => setBanda(v)} />)}
          </View>
          <View style={[s.row, { marginTop: 10 }]}>
            <Chip label={t('sp.compat')} selected={soloCompat} onPress={() => setSoloCompat((v) => !v)} />
            {hayFiltros && <Chip label={t('sp.limpiar')} tone="muted" onPress={limpia} />}
          </View>
          {soloCompat && <Text style={s.hint}>{t('sp.compatHint', { nombre: tank.nombre })}</Text>}
          <Text style={s.count}>{t('sp.results', { n: lista.length })}</Text>
        </View>
      }
      renderItem={({ item }) => <SpeciesCard sp={item} added={usados.has(item.id)} onAdd={() => tank.anadir(item)} tank={tank} />}
      ListEmptyComponent={<Text style={s.empty}>{t('sp.empty')}</Text>}
    />
    </>
  );
}
