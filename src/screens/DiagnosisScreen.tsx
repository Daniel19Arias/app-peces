import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { AVISO_ORIENTATIVO, SINTOMAS, avisosGraves, diagnosticar } from '../logic';
import type { SintomaId } from '../logic';
import { Button, Card, Chip, SectionTitle } from '../components/ui';
import { useStyles, useTheme } from '../theme';

const URG = { baja: { txt: 'Poco urgente', tone: 'ok' }, media: { txt: 'Vigílalo de cerca', tone: 'aviso' }, alta: { txt: 'Actúa pronto', tone: 'incompatible' } } as const;

export default function DiagnosisScreen() {
  const t = useTheme();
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
      <Card tone="accent">
        <SectionTitle>🩺 ¿Qué le pasa a mis peces?</SectionTitle>
        <Text style={s.sub}>Marca lo que ves y te digo qué puede ser y qué hacer. {AVISO_ORIENTATIVO}</Text>
      </Card>
      <Card>
        <Text style={s.h}>En los peces</Text>
        {grupo('pez')}
        <Text style={s.h}>En el agua</Text>
        {grupo('agua')}
        {sel.length > 0 && <View style={{ marginTop: 6 }}><Button label="Borrar selección" kind="ghost" small onPress={() => setSel([])} /></View>}
      </Card>

      {graves.map((g) => (
        <Card key={g}><Text style={{ color: t.incompatible.fg, fontWeight: '700', lineHeight: 20 }}>⛔ {g}</Text></Card>
      ))}

      {sel.length > 0 && res.length === 0 && <Card><Text style={s.sub}>No encuentro un problema claro con esos síntomas. Mide el agua (amoníaco, nitritos) y, si dudas, pregunta en una tienda especializada.</Text></Card>}

      {res.map((r, i) => {
        const p = r.problema;
        const u = URG[p.urgencia];
        return (
          <Card key={p.id}>
            <Text style={s.name}>{p.emoji} {p.nombre}</Text>
            <View style={s.row}>
              <Chip label={i === 0 ? 'Lo más probable' : 'Posible'} tone={i === 0 ? 'aviso' : 'muted'} />
              <Chip label={u.txt} tone={u.tone} />
            </View>
            <Text style={s.h}>Causas probables</Text>
            {p.causas.map((c) => <Text key={c} style={s.li}>• {c}</Text>)}
            <Text style={s.h}>Qué hacer</Text>
            {p.hacer.map((c, k) => <Text key={c} style={s.li}>{k + 1}. {c}</Text>)}
            {p.veterinario && (
              <View style={s.vet}><Text style={{ color: t.aviso.fg, fontSize: 13.5, lineHeight: 19 }}>🩺 <Text style={{ fontWeight: '800' }}>Ve al veterinario o a una tienda especializada: </Text>{p.veterinario}</Text></View>
            )}
          </Card>
        );
      })}
      {sel.length > 0 && <Text style={[s.sub, { textAlign: 'center', paddingHorizontal: 10 }]}>{AVISO_ORIENTATIVO}</Text>}
    </View>
  );
}
