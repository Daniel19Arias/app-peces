import { useEffect, useMemo } from 'react';
import { Modal, SafeAreaView, ScrollView, Text, View } from 'react-native';
import { NOMBRE_CATEGORIA, testAnadirPez } from '../logic';
import type { Species } from '../types';
import { FadeIn, Pop } from '../components/Motion';
import { aviso, exito } from '../haptics';
import { Button, Card, Chip, useSeverityStyle } from '../components/ui';
import { FishPhoto } from '../components/FishPhoto';
import { useStyles } from '../theme';
import type { TankState } from './tankState';

const SEMAFORO = { compatible: '🟢', aviso: '🟡', incompatible: '🔴' } as const;

/** Test de compatibilidad: compara el pez con el acuario seleccionado antes de añadirlo. */
export function CompatTestModal({
  visible, sp, tank, added, onClose, onConfirm,
}: { visible: boolean; sp: Species; tank: TankState; added: boolean; onClose: () => void; onConfirm: () => void }) {
  const sevStyle = useSeverityStyle();
  const r = useMemo(
    () => testAnadirPez({ tipo: tank.tipo, litros: tank.litros, agua: tank.tank.agua, peces: tank.peces, plantas: tank.plantas }, sp),
    [tank.tipo, tank.litros, tank.tank.agua, tank.peces, tank.plantas, sp],
  );
  const sev = sevStyle(r.severity);
  const s = useStyles((t) => ({
    safe: { flex: 1, backgroundColor: t.bg },
    top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
    title: { fontSize: 20, fontWeight: '900', color: t.text, flex: 1, paddingRight: 8 },
    banner: { borderRadius: 22, padding: 18, marginBottom: 14, alignItems: 'center' },
    light: { fontSize: 54 },
    bannerTitle: { fontSize: 22, fontWeight: '900', marginTop: 4, textAlign: 'center' },
    bannerTxt: { fontSize: 14.5, lineHeight: 20, marginTop: 6, textAlign: 'center' },
    motivo: { borderRadius: 16, padding: 12, marginBottom: 10 },
    motivoHead: { fontWeight: '800', fontSize: 14.5 },
    motivoTxt: { fontSize: 14, lineHeight: 20, marginTop: 4 },
    hacer: { fontSize: 13.5, lineHeight: 19, marginTop: 6, fontWeight: '700' },
    meta: { color: t.muted, fontSize: 13, lineHeight: 19, marginBottom: 10 },
    chips: { flexDirection: 'row', flexWrap: 'wrap' },
  }));
  // Háptica según el veredicto al abrir el resultado.
  useEffect(() => { if (visible) { if (r.severity === 'compatible') exito(); else aviso(); } }, [visible, r.severity]);
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={s.safe}>
        <View style={s.top}>
          <View style={{ marginRight: 10 }}><FishPhoto sp={sp} size={44} radius={12} /></View>
          <Text style={[s.title, { flex: 1 }]}>¿Cabe {sp.nombreComun} en «{tank.nombre}»?</Text>
          <Button label="Cerrar" kind="ghost" small onPress={onClose} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 0, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
          <FadeIn key={sp.id + r.severity}>
            <View style={[s.banner, { backgroundColor: sev.bg }]} accessibilityRole="summary" accessibilityLabel={`Resultado: ${r.titulo}`}>
              <Pop active><Text style={s.light}>{SEMAFORO[r.severity]}</Text></Pop>
              <Text style={[s.bannerTitle, { color: sev.fg }]}>{r.titulo}</Text>
              <Text style={[s.bannerTxt, { color: sev.fg }]}>{r.consejo}</Text>
            </View>
          </FadeIn>
          <Text style={s.meta}>
            Comparado con tu acuario: {tank.tipo === 'marina' ? 'marino' : 'agua dulce'}, {tank.litros} L, {tank.temperatura} °C, pH {tank.ph}
            {tank.tipo === 'dulce' ? `, GH ${tank.gh}` : ''}; {tank.peces.length} especie(s) de peces y {tank.plantas.length} planta(s).
          </Text>
          {r.motivos.length === 0 && (
            <Card><Chip label="✅ Sin problemas en temperatura, pH, carácter, tamaño, litros ni zona" tone="ok" /></Card>
          )}
          {r.motivos.map((m, i) => {
            const st = sevStyle(m.severity);
            return (
              <FadeIn key={i} delay={i * 60}>
                <View style={[s.motivo, { backgroundColor: st.bg }]}>
                  <Text style={[s.motivoHead, { color: st.fg }]}>{st.icon} {NOMBRE_CATEGORIA[m.categoria]}</Text>
                  <Text style={[s.motivoTxt, { color: st.fg }]}>{m.mensaje}</Text>
                  <Text style={[s.hacer, { color: st.fg }]}>👉 Qué hacer: {m.accion}</Text>
                </View>
              </FadeIn>
            );
          })}
          <View style={{ height: 6 }} />
          {added ? (
            <Chip label="✔ Ya está en tu acuario" tone="ok" />
          ) : (
            <Button
              label={r.severity === 'compatible' ? '+ Añadir a mi acuario' : r.severity === 'aviso' ? 'Añadir de todos modos' : 'Añadir igualmente (no recomendado)'}
              kind={r.severity === 'compatible' ? 'primary' : 'ghost'}
              onPress={() => { onConfirm(); onClose(); }}
            />
          )}
          <View style={{ height: 10 }} />
          <Button label={added ? 'Cerrar' : 'Ahora no'} kind="ghost" small onPress={onClose} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
