import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { calcularLogros } from '../logic';
import type { Logro } from '../logic';
import { Card, SectionTitle } from '../components/ui';
import { useStyles, useTheme } from '../theme';
import type { TankState } from './tankState';
import { useI18n } from '../i18n';

/** Logros y rachas: parámetros estables, cambios de agua seguidos y constancia. */
export default function AchievementsScreen({ tank }: { tank: TankState }) {
  const { tx, lang } = useI18n();
  const t = useTheme();
  const especies = useMemo(() => tank.peces.map((p) => p.speciesId), [tank.peces]);
  const r = useMemo(
    () => calcularLogros({ registros: tank.registros, hechos: tank.hechos, especiesIds: especies, tipo: tank.tipo }, Date.now()),
    [tank.registros, tank.hechos, especies, tank.tipo, lang],
  );
  const s = useStyles((p) => ({
    sub: { color: p.muted, fontSize: 13.5, lineHeight: 19 },
    row: { flexDirection: 'row', columnGap: 10 },
    box: { flex: 1, backgroundColor: p.surfaceAlt, borderRadius: 16, padding: 12 },
    num: { fontSize: 30, fontWeight: '900', color: p.text, letterSpacing: -0.5 },
    lab: { color: p.muted, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
    logro: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: p.border },
    emoji: { fontSize: 28, width: 44 },
    tit: { color: p.text, fontWeight: '800', fontSize: 15 },
    bar: { height: 8, borderRadius: 4, backgroundColor: p.surfaceAlt, overflow: 'hidden', marginTop: 6 },
  }));
  const fila = (l: Logro) => (
    <View key={l.id} style={[s.logro, !l.conseguido && { opacity: 0.85 }]}>
      <Text style={[s.emoji, !l.conseguido && { opacity: 0.35 }]}>{l.emoji}</Text>
      <View style={{ flex: 1 }}>
        <Text style={s.tit}>{l.titulo}{l.conseguido ? ' ✅' : ''}</Text>
        <Text style={s.sub}>{l.descripcion}</Text>
        {!l.conseguido && (
          <>
            <View style={s.bar}><View style={{ width: `${Math.round(l.progreso * 100)}%`, height: 8, backgroundColor: t.primary, borderRadius: 4 }} /></View>
            <Text style={s.sub}>{tx('{actual} de {meta}', { actual: l.actual, meta: l.meta })}</Text>
          </>
        )}
      </View>
    </View>
  );

  return (
    <View>
      <Card tone="accent">
        <SectionTitle>{tx('🏅 Rachas de «{nombre}»', { nombre: tank.nombre })}</SectionTitle>
        <View style={s.row}>
          <View style={s.box}>
            <Text style={s.lab}>{tx('Parámetros estables')}</Text>
            <Text style={s.num}>{r.estable.actual} {r.estable.actual === 1 ? 'día' : 'días'}</Text>
            <Text style={s.sub}>Mejor: {r.estable.mejor}</Text>
          </View>
          <View style={s.box}>
            <Text style={s.lab}>{tx('Cambios de agua')}</Text>
            <Text style={s.num}>{r.agua.actual} {r.agua.actual === 1 ? 'semana' : 'semanas'}</Text>
            <Text style={s.sub}>Mejor: {r.agua.mejor}</Text>
          </View>
        </View>
        <Text style={[s.sub, { marginTop: 10 }]}>{tx('La racha de parámetros cuenta mientras todas tus mediciones del diario estén en su rango ideal y midas al menos cada 14 días. Para el rango ideal necesitas peces en el acuario.')}</Text>
      </Card>
      <Card>
        <SectionTitle>Logros</SectionTitle>
        {r.logros.map(fila)}
      </Card>
    </View>
  );
}
