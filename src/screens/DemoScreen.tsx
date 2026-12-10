import { useMemo, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SPECIES, checkTank, getSpecies } from '..';
import type { Species, Tank, TankFish } from '../types';
import { Button, COLORS, Card, Stepper, severityStyle } from '../components/ui';

const TEMPERAMENTO = { pacifico: 'Pacífico', semiagresivo: 'Semiagresivo', agresivo: 'Agresivo' } as const;

function normaliza(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function FishCard({ fish, onQty, onRemove }: { fish: TankFish; onQty: (n: number) => void; onRemove: () => void }) {
  const sp = getSpecies(fish.speciesId);
  if (!sp) return null;
  return (
    <Card>
      <Text style={styles.fishName}>🐟 {sp.nombreComun}</Text>
      <Text style={styles.sci}>{sp.nombreCientifico}</Text>
      <Text style={styles.meta}>
        {TEMPERAMENTO[sp.temperamento]} · {sp.tallaAdultaCm} cm · {sp.temperatura[0]}–{sp.temperatura[1]} °C · pH {sp.ph[0]}–{sp.ph[1]} · GH {sp.gh[0]}–{sp.gh[1]}
      </Text>
      <Text style={styles.meta}>Mínimo recomendado: {sp.grupoMinimo} ejemplares, {sp.litrosMinimos} L</Text>
      <View style={styles.rowBetween}>
        <Stepper label="Cantidad" value={fish.cantidad} unit="" step={1} min={1} max={50} onChange={onQty} />
        <Button label="Quitar" kind="ghost" onPress={onRemove} />
      </View>
    </Card>
  );
}

export default function DemoScreen() {
  const [litros, setLitros] = useState(60);
  const [temperatura, setTemperatura] = useState(25);
  const [ph, setPh] = useState(7);
  const [gh, setGh] = useState(8);
  const [peces, setPeces] = useState<TankFish[]>([]);
  const [busqueda, setBusqueda] = useState('');

  const tank: Tank = { litros, agua: { temperatura, ph, gh }, peces };
  const informe = useMemo(() => checkTank(tank), [litros, temperatura, ph, gh, peces]);
  const sev = severityStyle(informe.severity);

  const resultados: Species[] = useMemo(() => {
    const q = normaliza(busqueda.trim());
    const usados = new Set(peces.map((p) => p.speciesId));
    return SPECIES.filter((s) => !usados.has(s.id) && (!q || normaliza(s.nombreComun + ' ' + s.nombreCientifico).includes(q))).slice(0, 12);
  }, [busqueda, peces]);

  const anadir = (s: Species) => setPeces((p) => [...p, { speciesId: s.id, cantidad: s.grupoMinimo }]);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Peces 🐠</Text>
        <Text style={styles.subtitle}>Comprueba si tus peces pueden vivir juntos</Text>

        <Card>
          <Text style={styles.h2}>Tu acuario</Text>
          <View style={styles.wrap}>
            <Stepper label="Volumen" value={litros} unit="L" step={10} min={10} max={2000} onChange={setLitros} />
            <Stepper label="Temperatura" value={temperatura} unit="°C" step={1} min={10} max={35} onChange={setTemperatura} />
            <Stepper label="pH" value={ph} unit="" step={0.1} min={4} max={9.5} decimals={1} onChange={setPh} />
            <Stepper label="Dureza (GH)" value={gh} unit="°dGH" step={1} min={0} max={30} onChange={setGh} />
          </View>
        </Card>

        <View style={[styles.banner, { backgroundColor: sev.bg }]}>
          <Text style={[styles.bannerTitle, { color: sev.fg }]}>
            {sev.icon} {peces.length === 0 ? 'Añade peces para comprobar el acuario' : informe.severity === 'compatible' ? 'Todo compatible' : informe.severity === 'aviso' ? 'Hay avisos' : 'Hay incompatibilidades'}
          </Text>
          {informe.issues.map((i, n) => {
            const st = severityStyle(i.severity);
            return (
              <View key={n} style={[styles.issue, { backgroundColor: st.bg }]}>
                <Text style={{ color: st.fg }}>{st.icon} {i.message}</Text>
              </View>
            );
          })}
        </View>

        {peces.length > 0 && <Text style={styles.h2}>En tu acuario</Text>}
        {peces.map((f) => (
          <FishCard
            key={f.speciesId}
            fish={f}
            onQty={(n) => setPeces((p) => p.map((x) => (x.speciesId === f.speciesId ? { ...x, cantidad: n } : x)))}
            onRemove={() => setPeces((p) => p.filter((x) => x.speciesId !== f.speciesId))}
          />
        ))}

        <Card>
          <Text style={styles.h2}>Añadir peces ({SPECIES.length} especies)</Text>
          <TextInput
            style={styles.input}
            placeholder="Buscar por nombre…"
            value={busqueda}
            onChangeText={setBusqueda}
            autoCapitalize="none"
          />
          {resultados.map((s) => (
            <Pressable key={s.id} style={styles.row} onPress={() => anadir(s)}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowName}>{s.nombreComun}</Text>
                <Text style={styles.sci}>{TEMPERAMENTO[s.temperamento]} · {s.tallaAdultaCm} cm</Text>
              </View>
              <Text style={styles.add}>+ Añadir</Text>
            </Pressable>
          ))}
          {resultados.length === 0 && <Text style={styles.meta}>Sin resultados.</Text>}
        </Card>

        <Text style={styles.footer}>Datos orientativos sin verificar por un experto.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: { padding: 16, paddingTop: 24, paddingBottom: 48, maxWidth: 720, width: '100%', alignSelf: 'center' },
  title: { fontSize: 30, fontWeight: '800', color: COLORS.text },
  subtitle: { color: COLORS.muted, marginBottom: 16 },
  h2: { fontSize: 18, fontWeight: '700', color: COLORS.text, marginBottom: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12 },
  banner: { borderRadius: 16, padding: 14, marginBottom: 16 },
  bannerTitle: { fontSize: 17, fontWeight: '700' },
  issue: { borderRadius: 10, padding: 10, marginTop: 8 },
  fishName: { fontSize: 17, fontWeight: '700', color: COLORS.text },
  sci: { fontStyle: 'italic', color: COLORS.muted, fontSize: 13 },
  meta: { color: COLORS.muted, fontSize: 13, marginTop: 4 },
  rowBetween: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 10 },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 10, fontSize: 16, marginBottom: 8, backgroundColor: '#fff' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: COLORS.border },
  rowName: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  add: { color: COLORS.primary, fontWeight: '700' },
  footer: { textAlign: 'center', color: COLORS.muted, fontSize: 12, marginTop: 8 },
});
