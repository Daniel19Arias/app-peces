import { useEffect, useMemo } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NOMBRE_CATEGORIA, testAnadirPez } from '../logic';
import type { Species } from '../types';
import { FadeIn, Pop } from '../components/Motion';
import { aviso, exito } from '../haptics';
import { Button, Card, Chip, useSeverityStyle } from '../components/ui';
import { FishPhoto } from '../components/FishPhoto';
import { useStyles } from '../theme';
import type { TankState } from './tankState';
import { nom, useI18n } from '../i18n';

const SEMAFORO = { compatible: '🟢', aviso: '🟡', incompatible: '🔴' } as const;

/** Test de compatibilidad: compara el pez con el acuario seleccionado antes de añadirlo. */
export function CompatTestModal({
  visible, sp, tank, added, onClose, onConfirm,
}: { visible: boolean; sp: Species; tank: TankState; added: boolean; onClose: () => void; onConfirm: () => void }) {
  const { tx, lang } = useI18n();
  const sevStyle = useSeverityStyle();
  const r = useMemo(
    () => testAnadirPez({ tipo: tank.tipo, litros: tank.litros, agua: tank.tank.agua, peces: tank.peces, plantas: tank.plantas }, sp),
    [tank.tipo, tank.litros, tank.tank.agua, tank.peces, tank.plantas, sp, lang],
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
          <Text style={[s.title, { flex: 1 }]}>{tx('¿Cabe {nombreComun} en «{nombre}»?', { nombreComun: nom(sp), nombre: tank.nombre })}</Text>
          <Button label={tx('Cerrar')} kind="ghost" small onPress={onClose} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 0, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
          <FadeIn key={sp.id + r.severity}>
            <View style={[s.banner, { backgroundColor: sev.bg }]} accessibilityRole="summary" accessibilityLabel={tx('Resultado: {titulo}', { titulo: r.titulo })}>
              <Pop active><Text style={s.light}>{SEMAFORO[r.severity]}</Text></Pop>
              <Text style={[s.bannerTitle, { color: sev.fg }]}>{r.titulo}</Text>
              <Text style={[s.bannerTxt, { color: sev.fg }]}>{r.consejo}</Text>
            </View>
          </FadeIn>
          <Text style={s.meta}>
            {tx('Comparado con tu acuario: {tipo}, {litros} L, {temp} °C, pH {ph}{gh}; {peces} especie(s) de peces y {plantas} planta(s).', { tipo: tx(tank.tipo === 'marina' ? 'marino' : 'agua dulce'), litros: tank.litros, temp: tank.temperatura, ph: tank.ph, gh: tank.tipo === 'dulce' ? `, GH ${tank.gh}` : '', peces: tank.peces.length, plantas: tank.plantas.length })}
          </Text>
          {r.motivos.length === 0 && (
            <Card><Chip label={tx('✅ Sin problemas en temperatura, pH, carácter, tamaño, litros ni zona')} tone="ok" /></Card>
          )}
          {r.motivos.map((m, i) => {
            const st = sevStyle(m.severity);
            return (
              <FadeIn key={i} delay={i * 60}>
                <View style={[s.motivo, { backgroundColor: st.bg }]}>
                  <Text style={[s.motivoHead, { color: st.fg }]}>{st.icon} {tx(NOMBRE_CATEGORIA[m.categoria])}</Text>
                  <Text style={[s.motivoTxt, { color: st.fg }]}>{m.mensaje}</Text>
                  <Text style={[s.hacer, { color: st.fg }]}>{tx('👉 Qué hacer: {accion}', { accion: m.accion })}</Text>
                </View>
              </FadeIn>
            );
          })}
          <View style={{ height: 6 }} />
          {added ? (
            <Chip label={tx('✔ Ya está en tu acuario')} tone="ok" />
          ) : (
            <Button
              label={r.severity === 'compatible' ? tx('+ Añadir a mi acuario') : r.severity === 'aviso' ? tx('Añadir de todos modos') : tx('Añadir igualmente (no recomendado)')}
              kind={r.severity === 'compatible' ? 'primary' : 'ghost'}
              onPress={() => { onConfirm(); onClose(); }}
            />
          )}
          <View style={{ height: 10 }} />
          <Button label={added ? 'Cerrar' : tx('Ahora no')} kind="ghost" small onPress={onClose} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
