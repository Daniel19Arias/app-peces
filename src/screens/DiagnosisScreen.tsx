import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { SINTOMAS, avisosGraves, diagnosticar } from '../logic';
import type { SintomaId } from '../logic';
import { Button, Card, Chip, SectionTitle } from '../components/ui';
import { useStyles, useTheme } from '../theme';
import { PROBLEMAS_EN, useI18n } from '../i18n';
import PhotoDiagnosis from './PhotoDiagnosis';

const URG = { baja: 'ok', media: 'aviso', alta: 'incompatible' } as const;

export default function DiagnosisScreen() {
  const t = useTheme();
  const { t: tr, lang } = useI18n();
  const [manual, setManual] = useState(false);
  const [sel, setSel] = useState<SintomaId[]>([]);
  const res = useMemo(() => diagnosticar(sel), [sel]);
  const graves = useMemo(() => avisosGraves(sel), [sel]);
  const alternar = (id: SintomaId) => setSel((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  const s = useStyles((p) => ({
    row: { flexDirection: 'row', flexWrap: 'wrap' },
    sub: { color: p.muted, fontSize: 13.5, lineHeight: 19 },
    h: { color: p.text, fontWeight: '800', fontSize: 14, marginTop: 10, marginBottom: 4 },
    li: { color: p.text, fontSize: 14, lineHeight: 20, marginBottom: 3 },
    name: { color: p.text, fontSize: 17, fontWeight: '800', marginBottom: 6 },
    vet: { backgroundColor: p.aviso.bg, borderRadius: 12, padding: 10, marginTop: 10 },
  }));
  const grupo = (g: 'pez' | 'agua') => (
    <View style={s.row}>
      {SINTOMAS.filter((x) => x.grupo === g).map((x) => <Chip key={x.id} label={`${x.emoji} ${x.texto}`} selected={sel.includes(x.id)} onPress={() => alternar(x.id)} />)}
    </View>
  );

  return (
    <View>
      <PhotoDiagnosis />
      <Card tone="accent">
        <SectionTitle>{tr('dg.title')}</SectionTitle>
        <Text style={s.sub}>{tr('dg.intro')} {tr('dg.aviso')}</Text>
        <View style={{ marginTop: 8 }}><Button label={`${manual ? '▾' : '▸'} ${tr('dg.manual')}`} kind="ghost" small onPress={() => setManual((v) => !v)} /></View>
      </Card>
      {manual && <Card>
        <Text style={s.h}>{tr('dg.pez')}</Text>
        {grupo('pez')}
        <Text style={s.h}>{tr('dg.agua')}</Text>
        {grupo('agua')}
        {sel.length > 0 && <View style={{ marginTop: 6 }}><Button label={tr('dg.borrar')} kind="ghost" small onPress={() => setSel([])} /></View>}
      </Card>}

      {graves.map((g) => (
        <Card key={g}><Text style={{ color: t.incompatible.fg, fontWeight: '700', lineHeight: 20 }}>⛔ {g}</Text></Card>
      ))}

      {sel.length > 0 && res.length === 0 && <Card><Text style={s.sub}>{tr('dg.ninguno')}</Text></Card>}

      {res.map((r, i) => {
        const p = r.problema;
        const en = lang === 'en' ? PROBLEMAS_EN[p.id] : undefined;
        return (
          <Card key={p.id}>
            <Text style={s.name}>{p.emoji} {en?.nombre ?? p.nombre}</Text>
            <View style={s.row}>
              <Chip label={i === 0 ? tr('dg.probable') : tr('dg.posible')} tone={i === 0 ? 'aviso' : 'muted'} />
              <Chip label={tr(`dg.urg.${p.urgencia}`)} tone={URG[p.urgencia]} />
            </View>
            <Text style={s.h}>{tr('dg.causas')}</Text>
            {(en?.causas ?? p.causas).map((c) => <Text key={c} style={s.li}>• {c}</Text>)}
            <Text style={s.h}>{tr('dg.hacer')}</Text>
            {(en?.hacer ?? p.hacer).map((c, k) => <Text key={c} style={s.li}>{k + 1}. {c}</Text>)}
            {p.veterinario && (
              <View style={s.vet}><Text style={{ color: t.aviso.fg, fontSize: 13.5, lineHeight: 19 }}>🩺 <Text style={{ fontWeight: '800' }}>{tr('dg.vet')}</Text>{en?.veterinario ?? p.veterinario}</Text></View>
            )}
          </Card>
        );
      })}
      {sel.length > 0 && <Text style={[s.sub, { textAlign: 'center', paddingHorizontal: 10 }]}>{tr('dg.aviso')}</Text>}
    </View>
  );
}
