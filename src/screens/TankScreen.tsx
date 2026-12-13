import { ScrollView, Text, View } from 'react-native';
import { PLANTS, getSpecies, plantFit } from '..';
import type { TankFish } from '../types';
import { FadeIn } from '../components/Motion';
import { ComunidadCard } from '../components/ComunidadCard';
import { MapaAcuario } from '../components/MapaAcuario';
import { AlertasCard } from '../components/AlertasCard';
import { nubeActiva } from '../config';
import { CuentaCard } from '../components/CuentaCard';
import { BackupCard } from '../components/BackupCard';
import { ConsejoCard } from '../components/ConsejoCard';
import { AquariumSwitcher } from '../components/AquariumSwitcher';
import { Button, Card, Chip, SectionTitle, Segmented, Stepper, useSeverityStyle } from '../components/ui';
import { useStyles } from '../theme';
import type { TankState } from './tankState';
import { DIETA, NIVEL, TEMPERAMENTO } from './SpeciesCard';
import { nom, useI18n } from '../i18n';

function FishRow({ fish, onQty, onRemove }: { fish: TankFish; onQty: (n: number) => void; onRemove: () => void }) {
  const { tx } = useI18n();
  const sp = getSpecies(fish.speciesId);
  const s = useStyles((t) => ({
    head: { flexDirection: 'row', alignItems: 'center' },
    icon: { width: 42, height: 42, borderRadius: 21, backgroundColor: t.primarySoft, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    name: { fontSize: 16, fontWeight: '800', color: t.text },
    sci: { fontStyle: 'italic', color: t.muted, fontSize: 12.5 },
    meta: { color: t.muted, fontSize: 13, marginTop: 8, lineHeight: 18 },
    bottom: { flexDirection: 'row', alignItems: 'flex-end', columnGap: 10, justifyContent: 'space-between', marginTop: 10 },
  }));
  if (!sp) return null;
  return (
    <Card>
      <View style={s.head}>
        <View style={s.icon}><Text style={{ fontSize: 22 }}>{sp.agua === 'marina' ? '🐠' : '🐟'}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={s.name}>{nom(sp)}</Text>
          <Text style={s.sci}>{sp.nombreCientifico}</Text>
        </View>
      </View>
      <Text style={s.meta}>
        {tx(TEMPERAMENTO[sp.temperamento])} · {sp.tallaAdultaCm} cm · {sp.temperatura[0]}–{sp.temperatura[1]} °C · pH {sp.ph[0]}–{sp.ph[1]}
        {sp.agua === 'marina' ? '' : ` · GH ${sp.gh[0]}–${sp.gh[1]}`}
        {sp.nivel ? ` · ${tx(NIVEL[sp.nivel])}` : ''}{sp.dieta ? ` · ${tx(DIETA[sp.dieta])}` : ''}
      </Text>
      <Text style={s.meta}>{tx('Mínimo recomendado: {grupoMinimo} ejemplares, {litrosMinimos} L', { grupoMinimo: sp.grupoMinimo, litrosMinimos: sp.litrosMinimos })}</Text>
      <View style={s.bottom}>
        <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 140, maxWidth: 220 }}><Stepper label={tx('Cantidad')} value={fish.cantidad} unit="" step={1} min={1} max={50} onChange={onQty} /></View>
        <Button label={tx('Quitar')} kind="ghost" small onPress={onRemove} />
      </View>
    </Card>
  );
}

/** Interruptor único de la nube: sin variables de Supabase no hay cuenta, sincronización ni comunidad. */
const NUBE = nubeActiva();

export default function TankScreen({ tank, goTo }: { tank: TankState; goTo: (tab: 'peces' | 'plantas') => void }) {
  const { tx } = useI18n();
  const sevStyle = useSeverityStyle();
  const sev = sevStyle(tank.informe.severity);
  const s = useStyles((t) => ({
    container: { padding: 16, paddingBottom: 24, maxWidth: 720, width: '100%', alignSelf: 'center' },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, marginTop: 14 },
    banner: { borderRadius: 22, padding: 16, marginBottom: 16 },
    bannerTitle: { fontSize: 17, fontWeight: '800' },
    issue: { borderRadius: 12, padding: 10, marginTop: 8 },
    empty: { alignItems: 'center', paddingVertical: 22 },
    emptyText: { color: t.muted, textAlign: 'center', marginVertical: 10, fontSize: 14 },
    row: { flexDirection: 'row', flexWrap: 'wrap' },
    hint: { color: t.muted, fontSize: 13, marginBottom: 8 },
  }));
  const plantasBuenas = tank.tipo === 'dulce' ? PLANTS.filter((p) => plantFit(tank.tank.agua, p) === 'ideal').slice(0, 6) : [];
  const vacio = tank.peces.length === 0;

  return (
    <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
      <Card>
        <AquariumSwitcher tank={tank} />
      </Card>
      <ConsejoCard tank={tank} />
      <Card>
        <SectionTitle>{tx('Tu acuario')}</SectionTitle>
        <Segmented
          value={tank.tipo}
          onChange={tank.setTipo}
          options={[{ value: 'dulce', label: '💧 Agua dulce' }, { value: 'marina', label: '🌊 Marino' }]}
        />
        <View style={s.wrap}>
          <Stepper label={tx('Volumen')} value={tank.litros} unit="L" step={tank.tipo === 'marina' ? 50 : 10} min={10} max={5000} onChange={tank.setLitros} />
          <Stepper label={tx('Temperatura')} value={tank.temperatura} unit="°C" step={1} min={10} max={35} onChange={tank.setTemperatura} />
          <Stepper label={tx('pH')} value={tank.ph} unit="" step={0.1} min={4} max={9.5} decimals={1} onChange={tank.setPh} />
          {tank.tipo === 'dulce' && <Stepper label={tx('Dureza (GH)')} value={tank.gh} unit="°dGH" step={1} min={0} max={30} onChange={tank.setGh} />}
        </View>
      </Card>

      <FadeIn key={tank.informe.severity + vacio}>
      <View style={[s.banner, { backgroundColor: sev.bg }]}>
        <Text style={[s.bannerTitle, { color: sev.fg }]}>
          {sev.icon} {vacio ? tx('Añade peces para comprobar el acuario') : tank.informe.severity === 'compatible' ? 'Todo compatible' : tank.informe.severity === 'aviso' ? tx('Hay avisos') : tx('Hay incompatibilidades')}
        </Text>
        {tank.informe.issues.map((i, n) => {
          const st = sevStyle(i.severity);
          return (
            <View key={n} style={[s.issue, { backgroundColor: st.bg }]}>
              <Text style={{ color: st.fg, lineHeight: 19 }}>{st.icon} {i.message}</Text>
            </View>
          );
        })}
      </View>
      </FadeIn>

      <MapaAcuario tank={tank} />

      {vacio ? (
        <Card>
          <View style={s.empty}>
            <Text style={{ fontSize: 44 }}>{tank.tipo === 'marina' ? '🐠' : '🐟'}</Text>
            <Text style={s.emptyText}>{tx('Aún no hay peces. Busca entre las especies y añade los que quieras comparar.')}</Text>
            <Button label={tx('Buscar especies')} onPress={() => goTo('peces')} />
          </View>
        </Card>
      ) : (
        <>
          <SectionTitle>{tx('En tu acuario')}</SectionTitle>
          {tank.peces.map((f) => (
            <FishRow
              key={f.speciesId}
              fish={f}
              onQty={(n) => tank.setPeces((p) => p.map((x) => (x.speciesId === f.speciesId ? { ...x, cantidad: n } : x)))}
              onRemove={() => tank.setPeces((p) => p.filter((x) => x.speciesId !== f.speciesId))}
            />
          ))}
          <Button label={tx('+ Añadir más peces')} kind="ghost" onPress={() => goTo('peces')} />
        </>
      )}

      {tank.plantas.length > 0 && (
        <View style={{ marginTop: 18 }}>
          <SectionTitle>{tx('🌱 Plantas en tu acuario')}</SectionTitle>
          <Text style={s.hint}>{tx('Toca una para quitarla.')}</Text>
          <View style={s.row}>
            {tank.plantas.map((id) => <Chip key={id} label={`${((p) => (p ? nom(p) : id))(PLANTS.find((x) => x.id === id))} ✕`} tone="ok" onPress={() => tank.alternarPlanta(id)} />)}
          </View>
        </View>
      )}

      {plantasBuenas.length > 0 && (
        <View style={{ marginTop: 18 }}>
          <SectionTitle>{tx('🌿 Plantas ideales para tu agua')}</SectionTitle>
          <Text style={s.hint}>{tx('Encajan con tu temperatura, pH y dureza actuales.')}</Text>
          <View style={s.row}>
            {plantasBuenas.map((p) => <Chip key={p.id} label={nom(p)} tone="ok" />)}
            <Chip label={tx('Ver todas →')} onPress={() => goTo('plantas')} />
          </View>
        </View>
      )}
      {NUBE && <ComunidadCard tank={tank} />}
      <View style={{ marginTop: 18 }}>
        <AlertasCard tank={tank} />
        {NUBE && <CuentaCard tank={tank} />}
        <BackupCard tank={tank} />
      </View>
    </ScrollView>
  );
}
