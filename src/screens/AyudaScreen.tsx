import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, Chip, Segmented, SectionTitle } from '../components/ui';
import { useStyles } from '../theme';
import { useI18n } from '../i18n';
import { FAQ, GUIAS, ORDEN_AYUDA, type PantallaAyuda } from '../data/ayuda';
import type { AjustesAcc, ModoTema, TamanoTexto } from '../logic/accesibilidad';

const TEMAS: readonly { value: ModoTema; label: string }[] = [
  { value: 'auto', label: 'Automático' }, { value: 'claro', label: 'Claro' }, { value: 'oscuro', label: 'Oscuro' },
];
const TAMANOS: readonly { value: TamanoTexto; label: string }[] = [
  { value: 'normal', label: 'Normal' }, { value: 'grande', label: 'Grande' }, { value: 'muyGrande', label: 'Muy grande' },
];

/** Ajustes de apariencia y accesibilidad, guía rápida por pantalla y preguntas frecuentes. */
export default function AyudaScreen({ ajustes, onChange, actual, onClose, onVerBienvenida }: {
  ajustes: AjustesAcc; onChange: (a: AjustesAcc) => void; actual: PantallaAyuda; onClose: () => void; onVerBienvenida: () => void;
}) {
  const { tx } = useI18n();
  const [pantalla, setPantalla] = useState<PantallaAyuda>(actual);
  const [abierta, setAbierta] = useState<number | null>(null);
  const guia = GUIAS[pantalla];
  const s = useStyles((t) => ({
    root: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: t.bg, zIndex: 10 },
    top: { flexDirection: 'row', alignItems: 'center', backgroundColor: t.header, paddingHorizontal: 20, paddingVertical: 14 },
    title: { flex: 1, color: t.onHeader, fontSize: 22, fontWeight: '900' },
    close: { minWidth: 44, minHeight: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
    closeX: { color: t.onHeader, fontSize: 20, fontWeight: '900' },
    body: { padding: 16, paddingBottom: 32, maxWidth: 720, width: '100%', alignSelf: 'center' },
    label: { color: t.muted, fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6, marginTop: 6 },
    hint: { color: t.muted, fontSize: 13.5, lineHeight: 19, marginTop: 8 },
    preview: { color: t.text, fontSize: 16, lineHeight: 23, marginTop: 10 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
    step: { flexDirection: 'row', marginBottom: 10 },
    num: { width: 28, height: 28, borderRadius: 14, backgroundColor: t.primarySoft, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
    numText: { color: t.primary, fontWeight: '900', fontSize: 14 },
    stepText: { flex: 1, color: t.text, fontSize: 15, lineHeight: 22 },
    guideTitle: { color: t.text, fontSize: 17, fontWeight: '800', marginBottom: 10 },
    q: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingVertical: 10 },
    qText: { flex: 1, color: t.text, fontSize: 15.5, fontWeight: '700', lineHeight: 22 },
    arrow: { color: t.primary, fontSize: 16, fontWeight: '900', marginLeft: 10 },
    a: { color: t.muted, fontSize: 15, lineHeight: 22, paddingBottom: 12 },
    sep: { height: 1, backgroundColor: t.border },
  }));

  return (
    <View style={s.root} accessibilityViewIsModal>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={s.top}>
          <Text accessibilityRole="header" style={s.title}>{tx('Ajustes y ayuda')}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={tx('Cerrar ajustes y ayuda')} style={s.close} onPress={onClose}>
            <Text style={s.closeX}>✕</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={s.body}>
          <SectionTitle>Apariencia</SectionTitle>
          <Card>
            <Text style={s.label}>{tx('Tema')}</Text>
            <Segmented value={ajustes.tema} options={TEMAS} onChange={(tema) => onChange({ ...ajustes, tema })} />
            <Text style={s.hint}>{tx('Automático sigue el modo claro u oscuro de tu móvil.')}</Text>
            <Text style={[s.label, { marginTop: 16 }]}>{tx('Tamaño de letra')}</Text>
            <Segmented value={ajustes.texto} options={TAMANOS} onChange={(texto) => onChange({ ...ajustes, texto })} />
            <Text style={s.preview}>{tx('Así se verá el texto de la app. Los peces nadan mejor con letra cómoda de leer.')}</Text>
          </Card>

          <SectionTitle>Guía rápida</SectionTitle>
          <View style={s.chips}>
            {ORDEN_AYUDA.map((p) => <Chip key={p} label={`${GUIAS[p].icono} ${tx(GUIAS[p].titulo)}`} selected={pantalla === p} onPress={() => setPantalla(p)} />)}
          </View>
          <Card tone="accent">
            <Text accessibilityRole="header" style={s.guideTitle}>{guia.icono} {tx('Pantalla {pantalla}', { pantalla: tx(guia.titulo) })}</Text>
            {guia.pasos.map((p, i) => (
              <View key={p} style={s.step} accessible accessibilityLabel={tx('Paso {n}: {texto}', { n: i + 1, texto: tx(p) })}>
                <View style={s.num}><Text style={s.numText}>{i + 1}</Text></View>
                <Text style={s.stepText}>{tx(p)}</Text>
              </View>
            ))}
          </Card>
          <Button label={tx('Ver la bienvenida otra vez')} kind="ghost" onPress={onVerBienvenida} />

          <View style={{ height: 18 }} />
          <SectionTitle>Preguntas frecuentes</SectionTitle>
          <Card>
            {FAQ.map((f, i) => {
              const open = abierta === i;
              return (
                <View key={f.p}>
                  {i > 0 && <View style={s.sep} />}
                  <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} style={s.q} onPress={() => setAbierta(open ? null : i)}>
                    <Text style={s.qText}>{tx(f.p)}</Text>
                    <Text style={s.arrow} importantForAccessibility="no">{open ? '▲' : '▼'}</Text>
                  </Pressable>
                  {open && <Text style={s.a}>{tx(f.r)}</Text>}
                </View>
              );
            })}
          </Card>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
